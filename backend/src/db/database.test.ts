import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "./connection.mjs";
import {
  defaultDatabasePath,
  defaultMigrationsDirectory,
  repositoryRoot,
} from "./paths.mjs";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("SQLite database connection", () => {
  it("uses WAL mode and enables foreign keys", () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-test-"));
    temporaryDirectories.push(directory);
    const database = openDatabase(join(directory, "test.db"));

    expect(database.pragma("journal_mode", { simple: true })).toBe("wal");
    expect(database.pragma("foreign_keys", { simple: true })).toBe(1);
    database.close();
  });

  it("resolves database and migration paths from the repository root", () => {
    expect(defaultDatabasePath).toBe(resolve(repositoryRoot, "data/sensitive-lens.db"));
    expect(defaultMigrationsDirectory).toBe(
      resolve(repositoryRoot, "backend/src/db/migrations"),
    );
  });
});
