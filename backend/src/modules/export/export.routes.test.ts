import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { errorHandler } from "../../middleware/error-handler.js";
import { createSpecification } from "../specifications/specification.service.js";
import { createExportRouter } from "./export.routes.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createTestSetup() {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-export-route-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  const specification = createSpecification(database, {
    name: "Synthetic export route test",
    part: "1A",
    patterns: ["HC-004"],
    demoVolumes: { "HC-004": 10 },
    seed: 1,
  });
  const runId = randomUUID();
  const records = ["releasable", "quarantined"].map((lifecycleState, index) => ({
    recordId: `record-synthetic-${index + 1}`,
    runId,
    patternId: "HC-004",
    seed: 1,
    templateVersion: "seeded-templates-v1",
    scenario: "positive",
    expectedStatus: "positive",
    lifecycleState,
    payload: "Synthetic DOB linked to fictional ZIP.",
    validationSummary: { checks: [{ checkId: "record-schema", passed: true }] },
  }));
  const content = `${records.map((record) => JSON.stringify(record)).join("\n")}\n`;
  const sourcePath = join(directory, "data", "runs", `${runId}.jsonl`);
  mkdirSync(join(directory, "data", "runs"), { recursive: true });
  writeFileSync(sourcePath, content);
  database
    .prepare(
      `INSERT INTO generation_runs (
        id, specification_id, status, requested_count, generated_count,
        requested_volumes_json, state_counts_json
      ) VALUES (?, ?, 'completed', 2, 2, ?, ?)`,
    )
    .run(
      runId,
      specification.id,
      JSON.stringify({ "HC-004": 2 }),
      JSON.stringify({ generated: 0, validated: 0, quarantined: 1, releasable: 1 }),
    );
  records.forEach((record, index) => {
    database
      .prepare(
        `INSERT INTO synthetic_records (
          record_id, run_id, pattern_id, lifecycle_state, jsonl_line,
          template_version, validation_summary_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        record.recordId,
        runId,
        record.patternId,
        record.lifecycleState,
        index + 1,
        record.templateVersion,
        JSON.stringify(record.validationSummary),
      );
  });
  database
    .prepare(
      `INSERT INTO export_manifests
       (id, run_id, record_count, sha256, jsonl_path, status, manifest_type)
       VALUES (?, ?, 2, ?, ?, 'finalized', 'generation')`,
    )
    .run(
      randomUUID(),
      runId,
      createHash("sha256").update(content).digest("hex"),
      `data/runs/${runId}.jsonl`,
    );
  const app = express();
  app.use(express.json());
  app.use("/api", createExportRouter(database, directory));
  app.use(errorHandler);
  return { app, database, runId, sourcePath };
}

describe("export route", () => {
  it("streams only releasable records and reports manifest metadata", async () => {
    const { app, database, runId } = createTestSetup();
    try {
      const response = await request(app).get(`/api/runs/${runId}/export`);

      expect(response.status).toBe(200);
      expect(response.headers["x-export-status"]).toBe("exported");
      expect(response.headers["x-record-count"]).toBe("1");
      expect(response.text).toContain("record-synthetic-1");
      expect(response.text).not.toContain("record-synthetic-2");
    } finally {
      database.close();
    }
  });

  it("refuses to export when startup reconciliation finds a hash mismatch", async () => {
    const { app, database, runId, sourcePath } = createTestSetup();
    try {
      writeFileSync(sourcePath, '{"tampered":true}\n');
      const response = await request(app).get(`/api/runs/${runId}/export`);

      expect(response.status).toBe(409);
      expect(response.body).toMatchObject({
        code: "MANIFEST_RECONCILIATION_FAILED",
      });
      expect(
        database
          .prepare(
            "SELECT COUNT(*) AS count FROM export_manifests WHERE manifest_type = 'export'",
          )
          .get(),
      ).toEqual({ count: 0 });
    } finally {
      database.close();
    }
  });
});
