import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import express from "express";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { errorHandler } from "../../middleware/error-handler.js";
import {
  createSpecification,
  lockSpecification,
} from "../specifications/specification.service.js";
import { createRunsRouter } from "./run.routes.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createTestSetup() {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-run-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  const specification = createSpecification(database, {
    name: "Synthetic demo",
    part: "1A",
    patterns: [
      "HC-004",
      "HC-009",
      "HC-015",
      "HC-025",
      "HC-046",
      "HC-049",
      "HC-058",
      "HC-059",
    ],
    demoVolumes: {
      "HC-004": 10,
      "HC-009": 10,
      "HC-015": 5,
      "HC-025": 10,
      "HC-046": 5,
      "HC-049": 10,
      "HC-058": 10,
      "HC-059": 5,
    },
    seed: 42,
  });
  const app = express();
  app.use(express.json());
  app.use("/api", createRunsRouter(database, false, { repositoryRoot: directory }));
  app.use(errorHandler);
  return { app, database, directory, specification };
}

const approvals = [
  { role: "domain_sme", reviewerId: "SME reviewer", decision: "approved" },
  {
    role: "privacy_reviewer",
    reviewerId: "Privacy reviewer",
    decision: "approved",
  },
  {
    role: "governance_approver",
    reviewerId: "Governance reviewer",
    decision: "approved",
  },
] as const;

describe("generation run routes", () => {
  it("accepts a locked specification and completes the 65-record run", async () => {
    const { app, database, directory, specification } = createTestSetup();
    try {
      lockSpecification(database, specification.id, { approvals });
      const created = await request(app)
        .post("/api/runs")
        .send({ specId: specification.id });

      expect(created.status).toBe(202);
      expect(created.body).toMatchObject({
        status: "queued",
        requestedCount: 65,
        generatedCount: 0,
      });

      let completed = false;
      let runResponse = created;
      for (let attempt = 0; attempt < 50; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
        runResponse = await request(app).get(`/api/runs/${created.body.id}`);
        if (runResponse.body.status === "completed") {
          completed = true;
          break;
        }
      }

      expect(completed).toBe(true);
      expect(runResponse.body).toMatchObject({
        status: "completed",
        requestedCount: 65,
        generatedCount: 65,
        stateCounts: {
          generated: 0,
          validated: 0,
          quarantined: 0,
          releasable: 65,
        },
        manifest: {
          recordCount: 65,
        },
      });
      const jsonlPath = join(directory, "data", "runs", `${created.body.id}.jsonl`);
      const content = readFileSync(jsonlPath);
      expect(content.toString("utf8").trimEnd().split(/\r?\n/)).toHaveLength(65);
      expect(
        content
          .toString("utf8")
          .trimEnd()
          .split(/\r?\n/)
          .every((line) => line.includes('"lifecycleState":"releasable"')),
      ).toBe(true);
      expect(createHash("sha256").update(content).digest("hex")).toBe(
        runResponse.body.manifest.sha256,
      );
      expect(
        database
          .prepare("SELECT COUNT(*) AS count FROM synthetic_records WHERE run_id = ?")
          .get(created.body.id),
      ).toMatchObject({ count: 65 });
      expect(
        database
          .prepare(
            "SELECT lifecycle_state, COUNT(*) AS count FROM synthetic_records WHERE run_id = ? GROUP BY lifecycle_state",
          )
          .all(created.body.id),
      ).toEqual([{ lifecycle_state: "releasable", count: 65 }]);
    } finally {
      database.close();
    }
  });

  it("rejects draft and missing specifications", async () => {
    const { app, database, specification } = createTestSetup();
    try {
      const draft = await request(app)
        .post("/api/runs")
        .send({ specId: specification.id });
      const missing = await request(app)
        .post("/api/runs")
        .send({ specId: "00000000-0000-4000-8000-000000000099" });

      expect(draft.status).toBe(409);
      expect(missing.status).toBe(404);
    } finally {
      database.close();
    }
  });
});
