import type Database from "better-sqlite3";

export function runMigrations(
  database: Database.Database,
  migrationsDirectory?: string,
): number;
