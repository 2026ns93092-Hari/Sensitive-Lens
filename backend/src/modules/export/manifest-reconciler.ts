import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type Database from "better-sqlite3";
import { repositoryRoot as defaultRepositoryRoot } from "../../db/paths.mjs";
import { HttpError } from "../../middleware/error-handler.js";

type ManifestRow = {
  id: string;
  run_id: string;
  record_count: number;
  sha256: string;
  jsonl_path: string;
  status: "finalized" | "reconciliation_failed";
};

export type ReconciliationIssue = {
  runId: string;
  manifestId: string;
  errorCode: "MANIFEST_RECONCILIATION_FAILED";
};

export async function reconcileRunManifests(
  database: Database.Database,
  runId: string,
  rootDirectory = defaultRepositoryRoot,
): Promise<number> {
  const manifests = database
    .prepare(
      `SELECT id, run_id, record_count, sha256, jsonl_path, status
       FROM export_manifests
       WHERE run_id = ? AND status IN ('finalized', 'reconciliation_failed')
       ORDER BY created_at, id`,
    )
    .all(runId) as ManifestRow[];
  let reconciledCount = 0;
  for (const manifest of manifests) {
    if (manifest.status === "reconciliation_failed") {
      throw reconciliationError(manifest.id);
    }
    let path: string;
    try {
      path = resolveManifestPath(rootDirectory, manifest.jsonl_path);
    } catch (error) {
      if (error instanceof HttpError && error.code === "INVALID_MANIFEST_PATH") {
        markReconciliationFailed(database, manifest.id);
        throw reconciliationError(manifest.id);
      }
      throw error;
    }
    let actual: { recordCount: number; sha256: string };
    try {
      actual = await hashJsonlFile(path);
    } catch (error) {
      if (isMissingFile(error)) {
        markReconciliationFailed(database, manifest.id);
        throw reconciliationError(manifest.id);
      }
      throw error;
    }
    if (
      actual.recordCount !== manifest.record_count ||
      actual.sha256 !== manifest.sha256
    ) {
      markReconciliationFailed(database, manifest.id);
      throw reconciliationError(manifest.id);
    }
    reconciledCount += 1;
  }
  return reconciledCount;
}

export async function reconcileAllFinalizedManifests(
  database: Database.Database,
  rootDirectory = defaultRepositoryRoot,
): Promise<ReconciliationIssue[]> {
  const runs = database
    .prepare(
      `SELECT DISTINCT run_id FROM export_manifests
       WHERE status IN ('finalized', 'reconciliation_failed') ORDER BY run_id`,
    )
    .all() as Array<{ run_id: string }>;
  const issues: ReconciliationIssue[] = [];
  for (const run of runs) {
    try {
      await reconcileRunManifests(database, run.run_id, rootDirectory);
    } catch (error) {
      if (
        error instanceof HttpError &&
        error.code === "MANIFEST_RECONCILIATION_FAILED"
      ) {
        const failedManifest = database
          .prepare(
            `SELECT id FROM export_manifests WHERE run_id = ?
             AND status = 'reconciliation_failed' ORDER BY created_at, id LIMIT 1`,
          )
          .get(run.run_id) as { id: string } | undefined;
        if (failedManifest) {
          issues.push({
            runId: run.run_id,
            manifestId: failedManifest.id,
            errorCode: error.code,
          });
        }
        continue;
      }
      throw error;
    }
  }
  return issues;
}

async function hashJsonlFile(
  path: string,
): Promise<{ recordCount: number; sha256: string }> {
  const hash = createHash("sha256");
  let recordCount = 0;
  let lastByte: number | undefined;
  for await (const chunk of createReadStream(path)) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    hash.update(buffer);
    for (const byte of buffer) {
      if (byte === 10) {
        recordCount += 1;
      }
      lastByte = byte;
    }
  }
  if (lastByte !== undefined && lastByte !== 10) {
    recordCount += 1;
  }
  return { recordCount, sha256: hash.digest("hex") };
}

function resolveManifestPath(rootDirectory: string, manifestPath: string): string {
  const root = resolve(rootDirectory);
  const dataRoot = resolve(root, "data");
  const path = resolve(root, manifestPath);
  const relativePath = relative(dataRoot, path);
  if (
    isAbsolute(manifestPath) ||
    relativePath === ".." ||
    relativePath.startsWith(`..${sep}`) ||
    isAbsolute(relativePath)
  ) {
    throw new HttpError(
      409,
      "INVALID_MANIFEST_PATH",
      "The run manifest path is invalid.",
    );
  }
  return path;
}

function markReconciliationFailed(
  database: Database.Database,
  manifestId: string,
): void {
  database
    .prepare(
      "UPDATE export_manifests SET status = 'reconciliation_failed' WHERE id = ? AND status = 'finalized'",
    )
    .run(manifestId);
}

function reconciliationError(manifestId: string): HttpError {
  return new HttpError(
    409,
    "MANIFEST_RECONCILIATION_FAILED",
    `Manifest ${manifestId} failed path, availability, count, or hash reconciliation.`,
  );
}

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}
