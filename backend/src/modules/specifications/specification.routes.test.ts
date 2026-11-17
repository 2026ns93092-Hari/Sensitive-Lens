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
import { createSpecificationRouter } from "./specification.routes.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createTestApp(aiEnabled = false, allowLocalQwen = false) {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-spec-api-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  const app = express();
  app.use(express.json());
  app.use("/api", createSpecificationRouter(database, aiEnabled, allowLocalQwen));
  app.use(errorHandler);
  return { app, database };
}

describe("specification routes", () => {
  it("allows the local HC-025 draft only with both explicit Part 1B switches", async () => {
    const disabled = createTestApp(true, false);
    const aiDisabled = createTestApp(false, true);
    const enabled = createTestApp(true, true);
    const input = {
      name: "Synthetic HC-025",
      part: "1B",
      patterns: ["HC-025"],
      demoVolumes: { "HC-025": 0 },
      toolAssignments: { "HC-025": ["T09"] },
    };
    try {
      expect(
        (await request(disabled.app).post("/api/specifications").send(input)).status,
      ).toBe(503);
      expect(
        (await request(aiDisabled.app).post("/api/specifications").send(input)).status,
      ).toBe(503);
      const response = await request(enabled.app)
        .post("/api/specifications")
        .send(input);
      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        status: "draft",
        toolAssignments: { "HC-025": ["T09"] },
        patternPolicies: { "HC-025": { actionPolicy: "Review" } },
      });
    } finally {
      disabled.database.close();
      aiDisabled.database.close();
      enabled.database.close();
    }
  });

  it("creates and returns a draft with the approved policy snapshot", async () => {
    const { app, database } = createTestApp();
    try {
      const response = await request(app)
        .post("/api/specifications")
        .send({
          name: "Synthetic demo",
          part: "1A",
          patterns: ["HC-004"],
          demoVolumes: { "HC-004": 10 },
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        status: "draft",
        patterns: ["HC-004"],
        patternPolicies: {
          "HC-004": {
            linkageRequirement: "requires_quasi_combo",
            actionPolicy: "Mask (generalize)",
          },
        },
      });
    } finally {
      database.close();
    }
  });

  it("rejects invalid draft input with a safe 400 response", async () => {
    const { app, database } = createTestApp();
    try {
      const response = await request(app)
        .post("/api/specifications")
        .send({
          name: "",
          part: "1A",
          patterns: ["HC-004"],
          demoVolumes: { "HC-004": -1 },
        });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("VALIDATION_ERROR");
      expect(JSON.stringify(response.body)).not.toContain("HC-004");
    } finally {
      database.close();
    }
  });

  it("locks a draft after all three approval roles approve", async () => {
    const { app, database } = createTestApp();
    try {
      const created = await request(app)
        .post("/api/specifications")
        .send({
          name: "Synthetic demo",
          part: "1A",
          patterns: ["HC-004"],
          demoVolumes: { "HC-004": 10 },
        });
      const response = await request(app)
        .post(`/api/specifications/${created.body.id}/lock`)
        .send({
          approvals: [
            {
              role: "domain_sme",
              reviewerId: "reviewer-sme",
              decision: "approved",
            },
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
          ],
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("locked");
    } finally {
      database.close();
    }
  });
});
