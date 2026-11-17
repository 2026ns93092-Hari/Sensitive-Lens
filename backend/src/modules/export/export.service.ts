import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { rm } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type Database from "better-sqlite3";
import { repositoryRoot as defaultRepositoryRoot } from "../../db/paths.mjs";
import { HttpError } from "../../middleware/error-handler.js";
import { storedGeneratedRecordSchema } from "../generation/validation/record-validator.js";
import { RunRepository } from "../runs/run.repository.js";
import { writeExportJsonl } from "./jsonl-writer.js";
import { createExportManifest } from "./manifest.js";
import type { ExportResult } from "./export.schema.js";

type GenerationManifestRow = {
  record_count: number;
  jsonl_path: string;
};

type RecordIndexRow = {
  record_id: string;
  pattern_id: string;
  lifecycle_state: "generated" | "validated" | "quarantined" | "releasable";
  template_version: string;
};

export async function exportReleasableRecords(
  database: Database.Database,
  runId: string,
  repositoryRoot = defaultRepositoryRoot,
): Promise<ExportResult> {
  const run = new RunRepository(database).getById(runId);
  if (!run) {
    throw new HttpError(404, "NOT_FOUND", "The generation run was not found.");
  }
  if (run.status !== "completed") {
    throw new HttpError(
      409,
      "RUN_NOT_COMPLETED",
      "Only completed generation runs can be exported.",
    );
  }
  const sourceManifest = database
    .prepare(
      `SELECT record_count, jsonl_path FROM export_manifests
       WHERE run_id = ? AND manifest_type = 'generation' AND status = 'finalized'
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(runId) as GenerationManifestRow | undefined;
  if (!sourceManifest) {
    throw new HttpError(
      409,
      "MANIFEST_UNAVAILABLE",
      "The run manifest is unavailable.",
    );
  }

  const sourcePath = resolveDataPath(repositoryRoot, sourceManifest.jsonl_path);
  const exportId = randomUUID();
  const outputPath = resolve(
    repositoryRoot,
    "data",
    "exports",
    `${runId}-${exportId}.jsonl`,
  );
  const relativePath = relative(repositoryRoot, outputPath).split(sep).join("/");
  let sourceLineCount = 0;
  async function* releasableRecords() {
    const lines = createInterface({
      input: createReadStream(sourcePath, { encoding: "utf8" }),
      crlfDelay: Infinity,
    });
    for await (const line of lines) {
      sourceLineCount += 1;
      const parsed = storedGeneratedRecordSchema.safeParse(parseJson(line));
      if (!parsed.success) {
        throw new HttpError(
          409,
          "INVALID_RECORD_STREAM",
          "The run output contains an invalid synthetic record.",
        );
      }
      const record = parsed.data;
      const index = database
        .prepare(
          `SELECT record_id, pattern_id, lifecycle_state, template_version
           FROM synthetic_records WHERE run_id = ? AND jsonl_line = ?`,
        )
        .get(runId, sourceLineCount) as RecordIndexRow | undefined;
      if (
        !index ||
        index.record_id !== record.recordId ||
        index.pattern_id !== record.patternId ||
        index.template_version !== record.templateVersion ||
        index.lifecycle_state !== record.lifecycleState
      ) {
        throw new HttpError(
          409,
          "RECORD_INDEX_MISMATCH",
          "A run record does not match its stored lifecycle index.",
        );
      }
      if (index.lifecycle_state === "releasable") {
        yield record;
      }
    }
  }

  let written: { recordCount: number; sha256: string };
  try {
    written = await writeExportJsonl(releasableRecords(), outputPath);
    if (sourceLineCount !== sourceManifest.record_count) {
      throw new HttpError(
        409,
        "MANIFEST_COUNT_MISMATCH",
        "The run output count does not match its manifest.",
      );
    }
    return createExportManifest(database, {
      manifestId: exportId,
      runId,
      recordCount: written.recordCount,
      sha256: written.sha256,
      path: relativePath,
    });
  } catch (error) {
    await rm(outputPath, { force: true });
    throw error;
  }
}

function parseJson(line: string): unknown {
  try {
    return JSON.parse(line) as unknown;
  } catch {
    throw new HttpError(
      409,
      "INVALID_RECORD_STREAM",
      "The run output contains invalid JSONL.",
    );
  }
}

function resolveDataPath(rootDirectory: string, manifestPath: string): string {
  const root = resolve(rootDirectory);
  const dataRoot = resolve(root, "data");
  const path = resolve(root, manifestPath);
  const pathFromData = relative(dataRoot, path);
  if (
    isAbsolute(manifestPath) ||
    pathFromData === ".." ||
    pathFromData.startsWith(`..${sep}`) ||
    isAbsolute(pathFromData)
  ) {
    throw new HttpError(
      409,
      "INVALID_MANIFEST_PATH",
      "The run manifest path is invalid.",
    );
  }
  return path;
}
