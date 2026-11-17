import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../../db/connection.mjs";
import { runMigrations } from "../../db/migrate.mjs";
import { seedPatternReference } from "../../db/seed/index.js";
import { createSpecification } from "./specification.service.js";
import { specificationInputSchema } from "./specification.schema.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("specification service", () => {
  it("creates a draft with immutable pattern policy and route snapshots", () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-spec-"));
    temporaryDirectories.push(directory);
    const database = openDatabase(join(directory, "test.db"));
    try {
      runMigrations(database);
      seedPatternReference(database);

      const specification = createSpecification(database, {
        name: "Synthetic demo",
        part: "1A",
        patterns: ["HC-004", "HC-009"],
        demoVolumes: { "HC-004": 10, "HC-009": 10 },
        seed: 42,
      });

      expect(specification).toMatchObject({
        name: "Synthetic demo",
        part: "1A",
        status: "draft",
        patterns: ["HC-004", "HC-009"],
        demoVolumes: { "HC-004": 10, "HC-009": 10 },
        seed: 42,
        patternPolicies: {
          "HC-004": {
            linkageRequirement: "requires_quasi_combo",
            actionPolicy: "Mask (generalize)",
          },
          "HC-009": {
            linkageRequirement: "requires_identifier",
            actionPolicy: "Review",
          },
        },
        toolAssignments: {
          "HC-004": ["T01", "T02", "T03", "T04"],
          "HC-009": ["T01", "T02", "T03", "T04"],
        },
      });
    } finally {
      database.close();
    }
  });

  it("rejects duplicated pattern selections", () => {
    expect(
      specificationInputSchema.safeParse({
        name: "Synthetic demo",
        part: "1A",
        patterns: ["HC-004", "HC-004"],
        demoVolumes: { "HC-004": 10 },
      }).success,
    ).toBe(false);
  });
});
