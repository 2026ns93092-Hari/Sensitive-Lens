import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../backend/src/db/connection.mjs";
import { runMigrations } from "../../backend/src/db/migrate.mjs";
import { seedPatternReference } from "../../backend/src/db/seed/index.js";
import {
  createSpecification,
  lockSpecification,
} from "../../backend/src/modules/specifications/specification.service.js";
import { loadLockedExecution } from "./control-plane.js";

const directories: string[] = [];
const approvals = [
  { role: "domain_sme", reviewerId: "test-sme", decision: "approved" },
  { role: "privacy_reviewer", reviewerId: "test-privacy", decision: "approved" },
  { role: "governance_approver", reviewerId: "test-governance", decision: "approved" },
] as const;

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "qwen-control-"));
  directories.push(directory);
  const path = join(directory, "test.db");
  const database = openDatabase(path);
  runMigrations(database);
  seedPatternReference(database);
  const draft = createSpecification(
    database,
    {
      name: "Synthetic HC-025",
      part: "1B",
      patterns: ["HC-025"],
      demoVolumes: { "HC-025": 0 },
      toolAssignments: { "HC-025": ["T09"] },
    },
    { allowLocalQwen: true },
  );
  return { database, path, draft };
}

describe("local model execution authorization", () => {
  it("requires a real locked Part 1B HC-025 T09 specification", () => {
    const { database, path, draft } = fixture();
    try {
      expect(() => loadLockedExecution(path, draft.id)).toThrow();
      expect(() => loadLockedExecution(path, "missing")).toThrow();
      lockSpecification(database, draft.id, { approvals });
      expect(loadLockedExecution(path, draft.id)).toMatchObject({
        specificationId: draft.id,
        patternId: "HC-025",
        toolId: "T09",
        applicationPolicy: "Review",
      });
    } finally {
      database.close();
    }
  });

  it("rejects a locked Part 1A specification", () => {
    const { database, path } = fixture();
    try {
      const part1a = createSpecification(database, {
        name: "Synthetic Part 1A",
        part: "1A",
        patterns: ["HC-004"],
        demoVolumes: { "HC-004": 0 },
      });
      lockSpecification(database, part1a.id, { approvals });
      expect(() => loadLockedExecution(path, part1a.id)).toThrow();
    } finally {
      database.close();
    }
  });
});
