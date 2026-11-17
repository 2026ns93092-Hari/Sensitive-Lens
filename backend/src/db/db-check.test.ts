import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "./connection.mjs";
import { checkDatabase } from "./check.mjs";
import { runMigrations } from "./migrate.mjs";
import { seedPatternReference } from "./seed/index.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("database integrity check", () => {
  it("accepts a migrated and internally consistent database", () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-check-"));
    temporaryDirectories.push(directory);
    const database = openDatabase(join(directory, "test.db"));
    try {
      runMigrations(database);
      seedPatternReference(database);
      expect(checkDatabase(database)).toEqual([]);
    } finally {
      database.close();
    }
  });
});
