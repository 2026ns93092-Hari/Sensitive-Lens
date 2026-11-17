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
import { createIdentificationRouter } from "./identify.routes.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function createTestDatabase() {
  const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-identify-"));
  temporaryDirectories.push(directory);
  const database = openDatabase(join(directory, "test.db"));
  runMigrations(database);
  seedPatternReference(database);
  return database;
}

function createLockedSpecification(database: ReturnType<typeof openDatabase>) {
  const specification = createSpecification(database, {
    name: "Synthetic held-out test",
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
  });
  return lockSpecification(database, specification.id, {
    approvals: [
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
    ],
  });
}

function createTestApp(database: ReturnType<typeof openDatabase>, aiEnabled = false) {
  const app = express();
  app.use(express.json());
  app.use("/api", createIdentificationRouter(database, aiEnabled));
  app.use(errorHandler);
  return app;
}

describe("identification route", () => {
  it("uses supported Part 1A linkage and explicitly reports unsupported patterns", async () => {
    const database = createTestDatabase();
    try {
      const specification = createLockedSpecification(database);
      const response = await request(createTestApp(database))
        .post("/api/identify")
        .send({
          specId: specification.id,
          texts: [
            {
              id: "synthetic-case-1",
              text: "DOB 04/12/1980, ZIP 90210; Patient Alex Example had CPT 59840.",
            },
          ],
        });

      expect(response.status).toBe(200);
      expect(response.body.results).toHaveLength(8);
      expect(response.body.results).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            patternId: "HC-004",
            status: "positive",
            route: "T01+T02+T03",
          }),
          expect.objectContaining({
            patternId: "HC-009",
            status: "positive",
            route: "T01+T02+T03",
          }),
        ]),
      );
      for (const patternId of [
        "HC-015",
        "HC-025",
        "HC-046",
        "HC-049",
        "HC-058",
        "HC-059",
      ]) {
        expect(response.body.results).toContainEqual(
          expect.objectContaining({
            patternId,
            status: "unsupported",
          }),
        );
      }
    } finally {
      database.close();
    }
  });

  it("rejects unlocked, missing, and AI-enabled Part 1A execution", async () => {
    const database = createTestDatabase();
    try {
      const draft = createSpecification(database, {
        name: "Synthetic draft",
        part: "1A",
        patterns: ["HC-004"],
        demoVolumes: { "HC-004": 10 },
      });
      const body = {
        specId: draft.id,
        texts: [{ id: "synthetic-case-1", text: "DOB 04/12/1980, ZIP 90210" }],
      };

      const unlocked = await request(createTestApp(database))
        .post("/api/identify")
        .send(body);
      const missing = await request(createTestApp(database))
        .post("/api/identify")
        .send({ ...body, specId: "00000000-0000-4000-8000-000000000099" });
      const aiEnabled = await request(createTestApp(database, true))
        .post("/api/identify")
        .send(body);

      expect(unlocked.status).toBe(409);
      expect(missing.status).toBe(404);
      expect(aiEnabled.status).toBe(409);
    } finally {
      database.close();
    }
  });

  it("rejects malformed identification input before processing", async () => {
    const database = createTestDatabase();
    try {
      const response = await request(createTestApp(database))
        .post("/api/identify")
        .send({ specId: "not-a-uuid", texts: [] });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("VALIDATION_ERROR");
    } finally {
      database.close();
    }
  });
});
