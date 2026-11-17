import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defaultMigrationsDirectory } from "./paths.mjs";

export function runMigrations(
  database,
  migrationsDirectory = defaultMigrationsDirectory,
) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const applied = new Set(
    database
      .prepare("SELECT migration_id FROM schema_migrations")
      .all()
      .map((row) => row.migration_id),
  );
  const migrationFiles = readdirSync(migrationsDirectory)
    .filter((name) => /^\d{3}-.*\.sql$/.test(name))
    .sort();

  for (const migrationFile of migrationFiles) {
    if (applied.has(migrationFile)) {
      continue;
    }
    const sql = readFileSync(resolve(migrationsDirectory, migrationFile), "utf8");
    const apply = database.transaction(() => {
      database.exec(sql);
      database
        .prepare("INSERT INTO schema_migrations (migration_id) VALUES (?)")
        .run(migrationFile);
    });
    apply();
  }
  return migrationFiles.length;
}
