import { describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { createSpecification } from "../specifications/specification.service.js";
import { FindingRepository } from "./finding.repository.js";
import { createFindingSchema } from "./finding.schema.js";

describe("finding repository", () => {
  it("persists safe synthetic findings and prevents updates or deletion", () => {
    const database = openDatabase(":memory:");
    try {
      runMigrations(database);
      seedPatternReference(database);
      const specification = createSpecification(database, {
        name: "Synthetic finding test",
        part: "1A",
        patterns: ["HC-004"],
        demoVolumes: { "HC-004": 10 },
        seed: 1,
      });
      const runId = "00000000-0000-4000-8000-000000000001";
      database
        .prepare(
          `INSERT INTO generation_runs (
            id, specification_id, status, requested_count, generated_count,
            requested_volumes_json, state_counts_json
          ) VALUES (?, ?, 'completed', 1, 1, ?, ?)`,
        )
        .run(
          runId,
          specification.id,
          JSON.stringify({ "HC-004": 1 }),
          JSON.stringify({ generated: 0, validated: 0, quarantined: 1, releasable: 0 }),
        );
      database
        .prepare(
          `INSERT INTO synthetic_records (
            record_id, run_id, pattern_id, lifecycle_state, jsonl_line,
            template_version, validation_summary_json
          ) VALUES (?, ?, ?, 'quarantined', 1, ?, ?)`,
        )
        .run(
          "record-synthetic-1",
          runId,
          "HC-004",
          "seeded-templates-v1",
          JSON.stringify({ checks: [{ checkId: "synthetic-content", passed: false }] }),
        );

      const repository = new FindingRepository(database);
      const finding = repository.create({
        runId,
        recordId: "record-synthetic-1",
        checkId: "synthetic-content",
        resultDetails: "Validation failed; human review is required.",
      });

      expect(repository.listByRun(runId)).toEqual([finding]);
      expect(() =>
        database
          .prepare("UPDATE findings SET result_details = 'changed' WHERE id = ?")
          .run(finding.id),
      ).toThrow(/append-only/);
      expect(() =>
        database.prepare("DELETE FROM findings WHERE id = ?").run(finding.id),
      ).toThrow(/append-only/);
    } finally {
      database.close();
    }
  });

  it("rejects finding details that could include record content", () => {
    expect(() =>
      createFindingSchema.parse({
        runId: "00000000-0000-4000-8000-000000000001",
        recordId: "record-synthetic-1",
        checkId: "synthetic-content",
        resultDetails: "Person name: someone",
      }),
    ).toThrow();
  });
});
