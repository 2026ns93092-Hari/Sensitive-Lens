import type Database from "better-sqlite3";

export function checkDatabase(
  database: Database.Database,
  repositoryRoot?: string,
): string[];
