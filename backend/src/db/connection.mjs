import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { defaultDatabasePath, repositoryRoot } from "./paths.mjs";

export function openDatabase(databasePath = defaultDatabasePath) {
  const resolvedPath =
    databasePath === ":memory:" ? databasePath : resolve(repositoryRoot, databasePath);
  mkdirSync(dirname(resolvedPath), { recursive: true });
  const database = new Database(resolvedPath);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  return database;
}
