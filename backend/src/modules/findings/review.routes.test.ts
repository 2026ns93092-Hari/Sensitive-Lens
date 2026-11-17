import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { errorHandler } from "../../middleware/error-handler.js";
import { createSpecification } from "../specifications/specification.service.js";
import { FindingRepository } from "./finding.repository.js";
import { createReviewRouter } from "./review.routes.js";

function createTestApp() {
  const database = openDatabase(":memory:");
  runMigrations(database);
  seedPatternReference(database);
  const specification = createSpecification(database, {
    name: "Synthetic review route test",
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
  const finding = new FindingRepository(database).create({
    runId,
    recordId: "record-synthetic-1",
    checkId: "synthetic-content",
    resultDetails: "Validation failed; human review is required.",
  });
  const app = express();
  app.use(express.json());
  app.use("/api", createReviewRouter(database));
  app.use(errorHandler);
  return { app, database, finding };
}

describe("finding disposition route", () => {
  it("records reviewer attribution and leaves the record quarantined", async () => {
    const { app, database, finding } = createTestApp();
    try {
      const response = await request(app)
        .post(`/api/findings/${finding.id}/disposition`)
        .send({ reviewerId: "Reviewer 1", disposition: "accepted" });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        findingId: finding.id,
        reviewerId: "Reviewer 1",
        disposition: "accepted",
        recordState: "quarantined",
        revalidationStatus: "not_requested",
        findingsCreated: 0,
      });
    } finally {
      database.close();
    }
  });

  it("returns explicit validation and missing-finding errors", async () => {
    const { app, database, finding } = createTestApp();
    try {
      const invalid = await request(app)
        .post(`/api/findings/${finding.id}/disposition`)
        .send({ disposition: "accepted" });
      const missing = await request(app)
        .post("/api/findings/00000000-0000-4000-8000-000000000099/disposition")
        .send({ reviewerId: "Reviewer 1", disposition: "accepted" });
      const invalidId = await request(app)
        .post("/api/findings/not-a-uuid/disposition")
        .send({ reviewerId: "Reviewer 1", disposition: "accepted" });

      expect(invalid.status).toBe(400);
      expect(missing.status).toBe(404);
      expect(invalidId.status).toBe(400);
    } finally {
      database.close();
    }
  });
});
