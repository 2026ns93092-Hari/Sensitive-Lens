import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { createSpecification } from "../specifications/specification.service.js";
import { exportReleasableRecords } from "./export.service.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createExportSetup(lifecycleStates: Array<"releasable" | "quarantined">) {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-export-service-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  const specification = createSpecification(database, {
    name: "Synthetic export test",
    part: "1A",
    patterns: ["HC-004"],
    demoVolumes: { "HC-004": 10 },
    seed: 1,
  });
  const runId = randomUUID();
  const records = lifecycleStates.map((lifecycleState, index) => ({
    recordId: `record-synthetic-${index + 1}`,
    runId,
    patternId: "HC-004",
    seed: 1,
    templateVersion: "seeded-templates-v1",
    scenario: "positive",
    expectedStatus: "positive",
    lifecycleState,
    payload: "Synthetic DOB linked to fictional ZIP.",
    validationSummary: {
      checks: [{ checkId: "record-schema", passed: true }],
    },
  }));
  const stateCounts = {
    generated: 0,
    validated: 0,
    quarantined: lifecycleStates.filter((state) => state === "quarantined").length,
    releasable: lifecycleStates.filter((state) => state === "releasable").length,
  };
  database
    .prepare(
      `INSERT INTO generation_runs (
        id, specification_id, status, requested_count, generated_count,
        requested_volumes_json, state_counts_json
      ) VALUES (?, ?, 'completed', ?, ?, ?, ?)`,
    )
    .run(
      runId,
      specification.id,
      records.length,
      records.length,
      JSON.stringify({ "HC-004": records.length }),
      JSON.stringify(stateCounts),
    );
  const sourcePath = join(directory, "data", "runs", `${runId}.jsonl`);
  mkdirSync(join(directory, "data", "runs"), { recursive: true });
  const content = `${records.map((record) => JSON.stringify(record)).join("\n")}\n`;
  writeFileSync(sourcePath, content);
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
       VALUES (?, ?, ?, ?, ?, 'finalized', 'generation')`,
    )
    .run(
      randomUUID(),
      runId,
      records.length,
      createHash("sha256").update(content).digest("hex"),
      `data/runs/${runId}.jsonl`,
    );
  return { database, directory, runId };
}

describe("export service", () => {
  it("exports only indexed releasable records and persists a matching manifest", async () => {
    const { database, directory, runId } = createExportSetup([
      "releasable",
      "quarantined",
      "releasable",
    ]);
    try {
      const result = await exportReleasableRecords(database, runId, directory);
      const content = readFileSync(join(directory, result.path));
      const records = content
        .toString("utf8")
        .trimEnd()
        .split(/\r?\n/)
        .map((line) => JSON.parse(line) as { recordId: string });

      expect(result).toMatchObject({
        status: "exported",
        runId,
        recordCount: 2,
      });
      expect(records.map((record) => record.recordId)).toEqual([
        "record-synthetic-1",
        "record-synthetic-3",
      ]);
      expect(createHash("sha256").update(content).digest("hex")).toBe(result.sha256);
      expect(
        database
          .prepare("SELECT manifest_type FROM export_manifests WHERE id = ?")
          .get(result.manifestId),
      ).toEqual({ manifest_type: "export" });
    } finally {
      database.close();
    }
  });

  it("records an explicit empty export when no records are releasable", async () => {
    const { database, directory, runId } = createExportSetup([
      "quarantined",
      "quarantined",
    ]);
    try {
      const result = await exportReleasableRecords(database, runId, directory);
      const content = readFileSync(join(directory, result.path));

      expect(result.status).toBe("empty");
      expect(result.recordCount).toBe(0);
      expect(content).toHaveLength(0);
      expect(result.sha256).toBe(createHash("sha256").update("").digest("hex"));
    } finally {
      database.close();
    }
  });
});
