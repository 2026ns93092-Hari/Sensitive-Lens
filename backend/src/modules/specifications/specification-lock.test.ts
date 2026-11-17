import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { HttpError } from "../../middleware/error-handler.js";
import { SpecificationRepository } from "./specification.repository.js";
import { createSpecification, lockSpecification } from "./specification.service.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createSpecificationDatabase() {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-lock-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  const specification = createSpecification(database, {
    name: "Synthetic demo",
    part: "1A",
    patterns: ["HC-004"],
    demoVolumes: { "HC-004": 10 },
  });
  return { database, specification };
}

const approvals = [
  { role: "domain_sme", reviewerId: "reviewer-sme", decision: "approved" },
  {
    role: "privacy_reviewer",
    reviewerId: "reviewer-privacy",
    decision: "approved",
  },
  {
    role: "governance_approver",
    reviewerId: "reviewer-governance",
    decision: "approved",
  },
] as const;

describe("specification lock", () => {
  it("enables only the explicitly opted-in HC-025 T09 route and preserves three-role locking", () => {
    const { database } = createSpecificationDatabase();
    try {
      const input = {
        name: "Synthetic HC-025 local demo",
        part: "1B",
        patterns: ["HC-025"],
        demoVolumes: { "HC-025": 0 },
        toolAssignments: { "HC-025": ["T09"] },
      };
      expect(() => createSpecification(database, input)).toThrow(HttpError);
      const draft = createSpecification(database, input, { allowLocalQwen: true });
      expect(draft.toolAssignments["HC-025"]).toEqual(["T09"]);
      expect(draft.patternPolicies["HC-025"]?.actionPolicy).toBe("Review");
      expect(() =>
        lockSpecification(database, draft.id, {
          approvals: approvals.map((approval) => ({ ...approval, reviewerId: "same" })),
        }),
      ).toThrow();
      expect(lockSpecification(database, draft.id, { approvals }).status).toBe(
        "locked",
      );
      expect(() =>
        createSpecification(
          database,
          {
            ...input,
            patterns: ["HC-015"],
            demoVolumes: { "HC-015": 0 },
            toolAssignments: { "HC-015": ["T09"] },
          },
          { allowLocalQwen: true },
        ),
      ).toThrow(HttpError);
    } finally {
      database.close();
    }
  });

  it("locks only after all distinct required reviewers approve", () => {
    const { database, specification } = createSpecificationDatabase();
    try {
      const locked = lockSpecification(database, specification.id, {
        approvals,
      });

      expect(locked.status).toBe("locked");
      expect(locked.lockedAt).not.toBeNull();
      expect(
        database
          .prepare(
            "SELECT COUNT(*) AS count FROM specification_reviews WHERE specification_id = ?",
          )
          .get(specification.id),
      ).toMatchObject({ count: 3 });
      expect(() =>
        database
          .prepare("UPDATE execution_specifications SET name = 'Changed' WHERE id = ?")
          .run(specification.id),
      ).toThrow(/locked specifications are immutable/);
    } finally {
      database.close();
    }
  });

  it("records rejected review outcomes without locking the specification", () => {
    const { database, specification } = createSpecificationDatabase();
    try {
      expect(() =>
        lockSpecification(database, specification.id, {
          approvals: approvals.map((approval) =>
            approval.role === "privacy_reviewer"
              ? { ...approval, decision: "rejected" }
              : approval,
          ),
        }),
      ).toThrow(HttpError);
      expect(
        new SpecificationRepository(database).getById(specification.id)?.status,
      ).toBe("draft");
      expect(
        database
          .prepare(
            "SELECT COUNT(*) AS count FROM specification_reviews WHERE specification_id = ?",
          )
          .get(specification.id),
      ).toMatchObject({ count: 3 });
    } finally {
      database.close();
    }
  });

  it("rejects Part 1A locking when AI is enabled", () => {
    const { database, specification } = createSpecificationDatabase();
    try {
      try {
        lockSpecification(database, specification.id, { approvals }, true);
      } catch (error) {
        if (error instanceof HttpError) return;
        throw error;
      }
      throw new Error("SYNTHETIC: Part 1A locking accepted AI-enabled configuration");
    } finally {
      database.close();
    }
  });
});
