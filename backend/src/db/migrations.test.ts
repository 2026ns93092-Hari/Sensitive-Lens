import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { openDatabase } from "./connection.mjs";
import { runMigrations } from "./migrate.mjs";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("database migrations", () => {
  it("applies every migration once and creates required domain tables", () => {
    const directory = mkdtempSync(join(tmpdir(), "sensitive-lens-migrate-"));
    temporaryDirectories.push(directory);
    const database = openDatabase(join(directory, "test.db"));

    try {
      runMigrations(database);
      runMigrations(database);

      const tables = database
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all()
        .map((row) => (row as { name: string }).name);
      expect(tables).toContain("execution_specifications");
      expect(tables).toContain("specification_reviews");
      expect(tables).toContain("pattern_reference");
      expect(tables).toContain("export_manifests");
      expect(
        database.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get(),
      ).toMatchObject({ count: 6 });
      expect(
        database
          .prepare(
            "SELECT name FROM sqlite_master WHERE type = 'trigger' AND name IN ('findings_prevent_update', 'findings_prevent_delete', 'review_dispositions_prevent_update', 'review_dispositions_prevent_delete') ORDER BY name",
          )
          .all(),
      ).toEqual([
        { name: "findings_prevent_delete" },
        { name: "findings_prevent_update" },
        { name: "review_dispositions_prevent_delete" },
        { name: "review_dispositions_prevent_update" },
      ]);
    } finally {
      database.close();
    }
  });
});
