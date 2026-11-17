import type Database from "better-sqlite3";
import type { ExportResult } from "./export.schema.js";

export function createExportManifest(
  database: Database.Database,
  input: Omit<ExportResult, "status">,
): ExportResult {
  const manifestId = input.manifestId;
  database
    .prepare(
      `INSERT INTO export_manifests
        (id, run_id, record_count, sha256, jsonl_path, status, manifest_type)
       VALUES (?, ?, ?, ?, ?, 'finalized', 'export')`,
    )
    .run(manifestId, input.runId, input.recordCount, input.sha256, input.path);
  return {
    status: input.recordCount === 0 ? "empty" : "exported",
    manifestId,
    runId: input.runId,
    recordCount: input.recordCount,
    sha256: input.sha256,
    path: input.path,
  };
}
