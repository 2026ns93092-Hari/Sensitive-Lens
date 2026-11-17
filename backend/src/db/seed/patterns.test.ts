import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "../connection.mjs";
import { runMigrations } from "../migrate.mjs";
import { patterns } from "./patterns.js";
import { seedPatternReference } from "./index.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("pattern reference seed", () => {
  it("contains all eight workbook patterns with routing and policy data", () => {
    expect(patterns).toHaveLength(8);
    for (const pattern of patterns) {
      expect(pattern.patternId).toMatch(/^HC-\d{3}$/);
      expect(pattern.definition.length).toBeGreaterThan(0);
      expect(pattern.linkageRequirement.length).toBeGreaterThan(0);
      expect(pattern.actionPolicy.length).toBeGreaterThan(0);
      expect(pattern.detectionApproach.length).toBeGreaterThan(0);
      expect(pattern.positiveExample.length).toBeGreaterThan(0);
      expect(pattern.negativeExample.length).toBeGreaterThan(0);
    }
  });

  it("seeds all patterns idempotently with stable reference versioning", () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-seed-"));
    temporaryDirectories.push(directory);
    const database = openDatabase(join(directory, "test.db"));
    try {
      runMigrations(database);
      expect(seedPatternReference(database)).toBe(8);
      expect(seedPatternReference(database)).toBe(8);
      expect(
        database
          .prepare(
            "SELECT COUNT(*) AS count FROM pattern_reference WHERE reference_version = ?",
          )
          .get("pattern-library-v1"),
      ).toMatchObject({ count: 8 });
    } finally {
      database.close();
    }
  });
});
