import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import type { PatternId } from "../specifications/specification.schema.js";
import type {
  LifecycleDecision,
  RecordLifecycleState,
} from "../generation/lifecycle-manager.js";
import type { ValidationCheck } from "../generation/validation/record-validator.js";
import { FindingRepository } from "../findings/finding.repository.js";
import { ReviewRepository } from "../findings/review.repository.js";
import { templateCatalogue } from "../generation/template-catalogue.js";

export type RunStatus = "queued" | "running" | "completed" | "failed";
export type RunStateCounts = {
  generated: number;
  validated: number;
  quarantined: number;
  releasable: number;
};
export type RunManifest = {
  recordCount: number;
  sha256: string;
  path: string;
};
export type GenerationRun = {
  id: string;
  specId: string;
  status: RunStatus;
  requestedCount: number;
  generatedCount: number;
  stateCounts: RunStateCounts;
  errorCode?: string;
  manifest?: RunManifest;
  findings: RunFinding[];
};

export type RunFinding = {
  id: string;
  recordId: string;
  patternId: PatternId;
  correctionOptions: string[];
  checkId: string;
  resultDetails: string;
  createdAt: string;
  recordState: RecordLifecycleState;
  reviewHistory: Array<{
    reviewerId: string;
    disposition: "accepted" | "rejected" | "corrected";
    createdAt: string;
  }>;
};

type RunRow = {
  id: string;
  specification_id: string;
  status: RunStatus;
  requested_count: number;
  generated_count: number;
  state_counts_json: string;
  error_code: string | null;
};

type ManifestRow = {
  record_count: number;
  sha256: string;
  jsonl_path: string;
};

export class RunRepository {
  constructor(private readonly database: Database.Database) {}

  create(
    specificationId: string,
    volumes: Record<string, number>,
    seed: number,
  ): GenerationRun {
    const id = randomUUID();
    const requestedCount = Object.values(volumes).reduce(
      (total, volume) => total + volume,
      0,
    );
    this.database
      .prepare(
        `INSERT INTO generation_runs (
          id, specification_id, status, requested_count, generated_count,
          requested_volumes_json, state_counts_json, seed
        ) VALUES (?, ?, 'queued', ?, 0, ?, ?, ?)`,
      )
      .run(
        id,
        specificationId,
        requestedCount,
        JSON.stringify(volumes),
        JSON.stringify({
          generated: 0,
          validated: 0,
          quarantined: 0,
          releasable: 0,
        }),
        seed,
      );
    const run = this.getById(id);
    if (!run) {
      throw new Error("Created generation run could not be reloaded.");
    }
    return run;
  }

  getById(id: string): GenerationRun | null {
    const row = this.database
      .prepare(
        `SELECT id, specification_id, status, requested_count, generated_count,
                state_counts_json, error_code
         FROM generation_runs WHERE id = ?`,
      )
      .get(id) as RunRow | undefined;
    if (!row) {
      return null;
    }
    const manifest = this.database
      .prepare(
        `SELECT record_count, sha256, jsonl_path
         FROM export_manifests
         WHERE run_id = ? AND manifest_type = 'generation' AND status = 'finalized'
         ORDER BY created_at DESC LIMIT 1`,
      )
      .get(id) as ManifestRow | undefined;
    const findings = new FindingRepository(this.database)
      .listByRun(id)
      .map((finding): RunFinding => {
        const record = this.database
          .prepare(
            "SELECT lifecycle_state, pattern_id FROM synthetic_records WHERE record_id = ?",
          )
          .get(finding.recordId) as
          { lifecycle_state: RecordLifecycleState; pattern_id: PatternId } | undefined;
        if (!record) {
          throw new Error("Finding references a missing synthetic record.");
        }
        return {
          id: finding.id,
          recordId: finding.recordId,
          patternId: record.pattern_id,
          correctionOptions: templateCatalogue[record.pattern_id].map(
            ({ payload }) => payload,
          ),
          checkId: finding.checkId,
          resultDetails: finding.resultDetails,
          createdAt: finding.createdAt,
          recordState: record.lifecycle_state,
          reviewHistory: new ReviewRepository(this.database)
            .listByFinding(finding.id)
            .map(({ reviewerId, disposition, createdAt }) => ({
              reviewerId,
              disposition,
              createdAt,
            })),
        };
      });
    return {
      id: row.id,
      specId: row.specification_id,
      status: row.status,
      requestedCount: row.requested_count,
      generatedCount: row.generated_count,
      stateCounts: JSON.parse(row.state_counts_json) as RunStateCounts,
      ...(row.error_code ? { errorCode: row.error_code } : {}),
      ...(manifest
        ? {
            manifest: {
              recordCount: manifest.record_count,
              sha256: manifest.sha256,
              path: manifest.jsonl_path,
            },
          }
        : {}),
      findings,
    };
  }

  markRunning(id: string): void {
    const result = this.database
      .prepare(
        "UPDATE generation_runs SET status = 'running' WHERE id = ? AND status = 'queued'",
      )
      .run(id);
    if (result.changes !== 1) {
      throw new Error("Generation run could not enter the running state.");
    }
  }

  complete(
    id: string,
    recordCount: number,
    manifest: RunManifest,
    records: Array<{
      recordId: string;
      patternId: PatternId;
      line: number;
      templateVersion: string;
      lifecycleState: RecordLifecycleState;
      validationSummary: ValidationCheck[];
      findings: LifecycleDecision["findings"];
    }>,
  ): void {
    if (records.length !== recordCount || manifest.recordCount !== recordCount) {
      throw new Error("Run record count does not match the finalized manifest.");
    }
    const manifestId = randomUUID();
    const complete = this.database.transaction(() => {
      const insertRecord = this.database.prepare(
        `INSERT INTO synthetic_records
          (record_id, run_id, pattern_id, lifecycle_state, jsonl_line,
           template_version, validation_summary_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      );
      const stateCounts: RunStateCounts = {
        generated: 0,
        validated: 0,
        quarantined: 0,
        releasable: 0,
      };
      const findingRepository = new FindingRepository(this.database);
      for (const record of records) {
        insertRecord.run(
          record.recordId,
          id,
          record.patternId,
          record.lifecycleState,
          record.line,
          record.templateVersion,
          JSON.stringify({ checks: record.validationSummary }),
        );
        stateCounts[record.lifecycleState] += 1;
        for (const finding of record.findings) {
          if (finding.recordId !== record.recordId) {
            throw new Error("Finding record ID does not match its synthetic record.");
          }
          findingRepository.create({
            runId: id,
            recordId: record.recordId,
            checkId: finding.checkId,
            resultDetails: finding.resultDetails,
          });
        }
      }
      this.database
        .prepare(
          `INSERT INTO export_manifests
            (id, run_id, record_count, sha256, jsonl_path, status)
           VALUES (?, ?, ?, ?, ?, 'finalized')`,
        )
        .run(manifestId, id, manifest.recordCount, manifest.sha256, manifest.path);
      const result = this.database
        .prepare(
          `UPDATE generation_runs
           SET status = 'completed', generated_count = ?, state_counts_json = ?,
               completed_at = CURRENT_TIMESTAMP
           WHERE id = ? AND status = 'running'`,
        )
        .run(recordCount, JSON.stringify(stateCounts), id);
      if (result.changes !== 1) {
        throw new Error("Generation run is not in the running state.");
      }
    });
    complete();
  }

  markFailed(id: string, errorCode: string): void {
    this.database
      .prepare(
        `UPDATE generation_runs
         SET status = 'failed', error_code = ?, completed_at = CURRENT_TIMESTAMP
         WHERE id = ? AND status IN ('queued', 'running')`,
      )
      .run(errorCode, id);
  }
}
