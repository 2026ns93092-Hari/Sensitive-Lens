import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { rename, rm } from "node:fs/promises";
import { createInterface } from "node:readline";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type Database from "better-sqlite3";
import { repositoryRoot as defaultRepositoryRoot } from "../../db/paths.mjs";
import { HttpError } from "../../middleware/error-handler.js";
import { transitionRecordLifecycle } from "../generation/lifecycle-manager.js";
import { writeJsonlStream } from "../generation/record-stream.js";
import { templateCatalogue } from "../generation/template-catalogue.js";
import {
  storedGeneratedRecordSchema,
  validateGeneratedRecord,
} from "../generation/validation/record-validator.js";
import { FindingRepository } from "./finding.repository.js";
import { ReviewRepository } from "./review.repository.js";
import { patternIdSchema } from "../specifications/specification.schema.js";
import {
  correctedPayloadSchema,
  reviewActionSchema,
  reviewDispositionInputSchema,
  type ReviewActionInput,
  type ReviewActionResponse,
  type ReviewDisposition,
  type ReviewDispositionInput,
} from "./review.schema.js";

type ReviewTargetRow = {
  run_id: string;
  lifecycle_state: "generated" | "validated" | "quarantined" | "releasable";
  jsonl_line: number;
  pattern_id: string;
};

type ManifestRow = {
  id: string;
  record_count: number;
  jsonl_path: string;
};

type LifecycleCountRow = {
  lifecycle_state: ReviewTargetRow["lifecycle_state"];
  count: number;
};

export function recordDisposition(
  database: Database.Database,
  findingId: string,
  input: ReviewDispositionInput,
): ReviewDisposition {
  const parsedInput = reviewDispositionInputSchema.parse(input);
  const finding = new FindingRepository(database).getById(findingId);
  if (!finding) {
    throw new HttpError(404, "NOT_FOUND", "The finding was not found.");
  }
  const target = getReviewTarget(database, finding.recordId);
  if (!target) {
    throw new HttpError(404, "NOT_FOUND", "The synthetic record was not found.");
  }
  if (
    parsedInput.disposition === "corrected" &&
    target.lifecycle_state !== "quarantined"
  ) {
    throw new HttpError(
      409,
      "RECORD_NOT_QUARANTINED",
      "Only a quarantined record can be marked corrected.",
    );
  }
  return new ReviewRepository(database).create(findingId, parsedInput);
}

export async function applyReviewAction(
  database: Database.Database,
  findingId: string,
  input: ReviewActionInput,
  repositoryRoot = defaultRepositoryRoot,
): Promise<ReviewActionResponse> {
  const action = reviewActionSchema.parse(input);
  const disposition = recordDisposition(database, findingId, {
    reviewerId: action.reviewerId,
    disposition: action.disposition,
  });
  const finding = new FindingRepository(database).getById(findingId);
  if (!finding) {
    throw new HttpError(404, "NOT_FOUND", "The finding was not found.");
  }
  let revalidationStatus: ReviewActionResponse["revalidationStatus"] = "not_requested";
  let findingsCreated = 0;
  if (action.correctedPayload) {
    const reviews = new ReviewRepository(database);
    if (!reviews.allFindingsMarkedCorrected(finding.recordId)) {
      revalidationStatus = "awaiting_review";
    } else {
      const result = await revalidateCorrectedRecord(
        database,
        findingId,
        action.correctedPayload,
        repositoryRoot,
      );
      revalidationStatus = result.state === "releasable" ? "passed" : "failed";
      findingsCreated = result.findingCount;
    }
  }
  const target = getReviewTarget(database, finding.recordId);
  if (!target) {
    throw new HttpError(404, "NOT_FOUND", "The synthetic record was not found.");
  }
  return {
    ...disposition,
    recordState: target.lifecycle_state,
    revalidationStatus,
    findingsCreated,
  };
}

export async function revalidateCorrectedRecord(
  database: Database.Database,
  findingId: string,
  correctedPayload: string,
  repositoryRoot = defaultRepositoryRoot,
): Promise<{ state: "quarantined" | "releasable"; findingCount: number }> {
  const payload = correctedPayloadSchema.parse(correctedPayload);
  const findingRepository = new FindingRepository(database);
  const finding = findingRepository.getById(findingId);
  if (!finding) {
    throw new HttpError(404, "NOT_FOUND", "The finding was not found.");
  }
  const target = getReviewTarget(database, finding.recordId);
  if (!target) {
    throw new HttpError(404, "NOT_FOUND", "The synthetic record was not found.");
  }
  if (target.lifecycle_state !== "quarantined") {
    throw new HttpError(
      409,
      "RECORD_NOT_QUARANTINED",
      "Only a quarantined record can be corrected and revalidated.",
    );
  }
  if (!new ReviewRepository(database).allFindingsMarkedCorrected(finding.recordId)) {
    throw new HttpError(
      409,
      "CORRECTION_NOT_RECORDED",
      "Record a corrected disposition for every finding before revalidation.",
    );
  }
  const patternId = patternIdSchema.parse(target.pattern_id);
  if (!templateCatalogue[patternId].some((template) => template.payload === payload)) {
    throw new HttpError(
      400,
      "UNAPPROVED_CORRECTION",
      "Choose an approved synthetic correction template.",
    );
  }

  const verifiedFinding = finding;
  const verifiedTarget = target;
  const manifest = getFinalizedManifest(database, verifiedTarget.run_id);
  if (!manifest) {
    throw new HttpError(
      409,
      "MANIFEST_UNAVAILABLE",
      "The run manifest is unavailable.",
    );
  }
  const outputPath = resolveManifestPath(repositoryRoot, manifest.jsonl_path);
  const stagedPath = `${outputPath}.${randomUUID()}.rewrite`;
  let matchedRecord = false;
  let decision: ReturnType<typeof transitionRecordLifecycle> | undefined;

  async function* replaceRecord() {
    const lines = createInterface({
      input: createReadStream(outputPath, { encoding: "utf8" }),
      crlfDelay: Infinity,
    });
    let lineNumber = 0;
    for await (const line of lines) {
      lineNumber += 1;
      if (lineNumber !== verifiedTarget.jsonl_line) {
        yield parseJsonLine(line);
        continue;
      }
      const storedRecord = storedGeneratedRecordSchema.safeParse(parseJsonLine(line));
      if (
        !storedRecord.success ||
        storedRecord.data.recordId !== verifiedFinding.recordId ||
        storedRecord.data.runId !== verifiedTarget.run_id ||
        storedRecord.data.patternId !== verifiedTarget.pattern_id
      ) {
        throw new HttpError(
          409,
          "RECORD_STREAM_MISMATCH",
          "The indexed record does not match the run output.",
        );
      }
      matchedRecord = true;
      const candidate = {
        recordId: storedRecord.data.recordId,
        runId: storedRecord.data.runId,
        patternId: storedRecord.data.patternId,
        seed: storedRecord.data.seed,
        templateVersion: storedRecord.data.templateVersion,
        scenario: storedRecord.data.scenario,
        expectedStatus: storedRecord.data.expectedStatus,
        lifecycleState: "generated" as const,
        payload,
      };
      if (candidate.payload === storedRecord.data.payload) {
        throw new HttpError(
          409,
          "CORRECTION_UNCHANGED",
          "A correction must change the synthetic record before revalidation.",
        );
      }
      const report = validateGeneratedRecord(candidate);
      decision = transitionRecordLifecycle(
        "quarantined",
        { ...report, recordId: verifiedFinding.recordId },
        true,
      );
      yield {
        ...storedRecord.data,
        lifecycleState: decision.state,
        payload: decision.state === "releasable" ? payload : storedRecord.data.payload,
        validationSummary: { checks: decision.checks },
      };
    }
    if (!matchedRecord) {
      throw new HttpError(
        409,
        "RECORD_STREAM_MISMATCH",
        "The indexed record is missing from the run output.",
      );
    }
  }

  const written = await writeJsonlStream(replaceRecord(), stagedPath);
  const completedDecision = decision;
  if (written.recordCount !== manifest.record_count || !completedDecision) {
    await rm(stagedPath, { force: true });
    throw new HttpError(
      409,
      "MANIFEST_COUNT_MISMATCH",
      "The run output count does not match its manifest.",
    );
  }
  if (
    completedDecision.state !== "quarantined" &&
    completedDecision.state !== "releasable"
  ) {
    await rm(stagedPath, { force: true });
    throw new Error("Corrected record produced an invalid lifecycle state.");
  }

  const backupPath = `${outputPath}.${randomUUID()}.backup`;
  let backedUp = false;
  try {
    await rename(outputPath, backupPath);
    backedUp = true;
    await rename(stagedPath, outputPath);
  } catch (error) {
    if (backedUp) {
      await rename(backupPath, outputPath);
    }
    await rm(stagedPath, { force: true });
    throw error;
  }

  try {
    persistRevalidation(
      database,
      verifiedTarget,
      verifiedFinding.recordId,
      manifest.id,
      written.sha256,
      completedDecision,
    );
  } catch (error) {
    await rm(outputPath, { force: true });
    await rename(backupPath, outputPath);
    throw error;
  }
  try {
    await rm(backupPath, { force: true });
  } catch {
    process.stderr.write(
      `${JSON.stringify({
        event: "review_backup_cleanup_failed",
        errorCode: "REVIEW_BACKUP_CLEANUP_FAILED",
      })}\n`,
    );
  }
  return {
    state: completedDecision.state,
    findingCount: completedDecision.findings.length,
  };
}

function getReviewTarget(
  database: Database.Database,
  recordId: string,
): ReviewTargetRow | undefined {
  return database
    .prepare(
      `SELECT run_id, lifecycle_state, jsonl_line, pattern_id
       FROM synthetic_records WHERE record_id = ?`,
    )
    .get(recordId) as ReviewTargetRow | undefined;
}

function getFinalizedManifest(
  database: Database.Database,
  runId: string,
): ManifestRow | undefined {
  return database
    .prepare(
      `SELECT id, record_count, jsonl_path FROM export_manifests
       WHERE run_id = ? AND manifest_type = 'generation' AND status = 'finalized'
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(runId) as ManifestRow | undefined;
}

function resolveManifestPath(repositoryRoot: string, manifestPath: string): string {
  const root = resolve(repositoryRoot);
  const outputPath = resolve(root, manifestPath);
  const relativePath = relative(root, outputPath);
  if (
    isAbsolute(relativePath) ||
    relativePath === ".." ||
    relativePath.startsWith(`..${sep}`)
  ) {
    throw new HttpError(
      409,
      "INVALID_MANIFEST_PATH",
      "The run manifest path is invalid.",
    );
  }
  return outputPath;
}

function parseJsonLine(line: string): unknown {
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

function persistRevalidation(
  database: Database.Database,
  target: ReviewTargetRow,
  recordId: string,
  manifestId: string,
  sha256: string,
  decision: ReturnType<typeof transitionRecordLifecycle>,
): void {
  const save = database.transaction(() => {
    const updated = database
      .prepare(
        `UPDATE synthetic_records
         SET lifecycle_state = ?, validation_summary_json = ?
         WHERE record_id = ? AND lifecycle_state = 'quarantined'`,
      )
      .run(decision.state, JSON.stringify({ checks: decision.checks }), recordId);
    if (updated.changes !== 1) {
      throw new HttpError(
        409,
        "RECORD_STATE_CHANGED",
        "The record changed before revalidation was saved.",
      );
    }
    const findings = new FindingRepository(database);
    for (const pendingFinding of decision.findings) {
      findings.create({
        runId: target.run_id,
        recordId,
        checkId: pendingFinding.checkId,
        resultDetails: pendingFinding.resultDetails,
      });
    }
    const rows = database
      .prepare(
        `SELECT lifecycle_state, COUNT(*) AS count
         FROM synthetic_records WHERE run_id = ? GROUP BY lifecycle_state`,
      )
      .all(target.run_id) as LifecycleCountRow[];
    const stateCounts = {
      generated: 0,
      validated: 0,
      quarantined: 0,
      releasable: 0,
    };
    for (const row of rows) {
      stateCounts[row.lifecycle_state] = row.count;
    }
    database
      .prepare("UPDATE generation_runs SET state_counts_json = ? WHERE id = ?")
      .run(JSON.stringify(stateCounts), target.run_id);
    const manifestUpdate = database
      .prepare(
        `UPDATE export_manifests SET sha256 = ?
         WHERE id = ? AND status = 'finalized'`,
      )
      .run(sha256, manifestId);
    if (manifestUpdate.changes !== 1) {
      throw new HttpError(
        409,
        "MANIFEST_UNAVAILABLE",
        "The run manifest changed during revalidation.",
      );
    }
  });
  save();
}
