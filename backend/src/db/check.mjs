import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { repositoryRoot } from "./paths.mjs";

const requiredTables = [
  "execution_specifications",
  "specification_reviews",
  "pattern_reference",
  "tool_assignments",
  "generation_runs",
  "synthetic_records",
  "findings",
  "review_dispositions",
  "evaluation_sets",
  "evaluation_labels",
  "evaluation_results",
  "export_manifests",
];

export function checkDatabase(database, rootDirectory = repositoryRoot) {
  const issues = [];
  const integrity = database.pragma("integrity_check");
  if (integrity.length !== 1 || integrity[0].integrity_check !== "ok") {
    issues.push("SQLite integrity check failed.");
  }
  if (database.pragma("journal_mode", { simple: true }) !== "wal") {
    issues.push("SQLite WAL mode is not enabled.");
  }
  if (database.pragma("foreign_key_check").length > 0) {
    issues.push("SQLite foreign key check failed.");
  }

  const presentTables = new Set(
    database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((row) => row.name),
  );
  for (const table of requiredTables) {
    if (!presentTables.has(table)) {
      issues.push(`Required table is missing: ${table}.`);
    }
  }

  if (presentTables.has("schema_migrations")) {
    const migrationsDirectory = resolve(rootDirectory, "backend/src/db/migrations");
    const requiredMigrations = readdirSync(migrationsDirectory).filter((name) =>
      /^\d{3}-.*\.sql$/.test(name),
    );
    const appliedMigrations = new Set(
      database
        .prepare("SELECT migration_id FROM schema_migrations")
        .all()
        .map((row) => row.migration_id),
    );
    if (appliedMigrations.size === 0) {
      issues.push("No database migrations have been applied.");
    }
    for (const migration of requiredMigrations) {
      if (!appliedMigrations.has(migration)) {
        issues.push(`Database migration is not applied: ${migration}.`);
      }
    }
  } else {
    issues.push("Database migration tracking table is missing.");
  }
  if (presentTables.has("pattern_reference")) {
    const patternCount = database
      .prepare("SELECT COUNT(*) AS count FROM pattern_reference")
      .get().count;
    if (patternCount !== 8) {
      issues.push("Pattern reference must contain all eight patterns.");
    }
  }
  if (presentTables.has("export_manifests")) {
    const manifests = database
      .prepare(
        "SELECT jsonl_path, record_count, sha256 FROM export_manifests WHERE status = 'finalized'",
      )
      .all();
    for (const manifest of manifests) {
      const path = resolve(rootDirectory, manifest.jsonl_path);
      const dataDirectory = resolve(rootDirectory, "data");
      const pathFromData = relative(dataDirectory, path);
      if (
        isAbsolute(manifest.jsonl_path) ||
        pathFromData === ".." ||
        pathFromData.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`)
      ) {
        issues.push("An export manifest points outside the data directory.");
        continue;
      }
      if (!existsSync(path)) {
        issues.push("A finalized export manifest points to a missing JSONL file.");
        continue;
      }
      const content = readFileSync(path);
      const count =
        content.length === 0
          ? 0
          : content.toString("utf8").trimEnd().split(/\r?\n/).length;
      const digest = createHash("sha256").update(content).digest("hex");
      if (count !== manifest.record_count || digest !== manifest.sha256) {
        issues.push("An export manifest count or hash does not match its JSONL file.");
      }
    }
  }
  return issues;
}
