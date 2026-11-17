import { rm } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import type Database from "better-sqlite3";
import { repositoryRoot as defaultRepositoryRoot } from "../../db/paths.mjs";
import { HttpError } from "../../middleware/error-handler.js";
import {
  generateRecords,
  validateGenerationSpecification,
} from "../generation/seeded-template-generator.js";
import { transitionRecordLifecycle } from "../generation/lifecycle-manager.js";
import { writeJsonlStream } from "../generation/record-stream.js";
import { validateGeneratedRecord } from "../generation/validation/record-validator.js";
import type { PatternId } from "../specifications/specification.schema.js";
import { SpecificationRepository } from "../specifications/specification.repository.js";
import { RunRepository, type GenerationRun } from "./run.repository.js";

export type RunOptions = {
  repositoryRoot?: string;
  schedule?: (work: () => Promise<void>) => void;
};

function defaultSchedule(work: () => Promise<void>): void {
  setImmediate(() => {
    void work().catch(() => {
      process.stderr.write(
        `${JSON.stringify({
          event: "generation_run_worker_unhandled",
          errorCode: "GENERATION_WORKER_FAILED",
        })}\n`,
      );
    });
  });
}

export function createGenerationRun(
  database: Database.Database,
  specificationId: string,
  aiEnabled = false,
  options: RunOptions = {},
): GenerationRun {
  const specification = new SpecificationRepository(database).getById(specificationId);
  if (!specification) {
    throw new HttpError(404, "NOT_FOUND", "The specification was not found.");
  }
  if (specification.status !== "locked") {
    throw new HttpError(
      409,
      "SPECIFICATION_NOT_LOCKED",
      "Generation requires a locked specification.",
    );
  }
  if (aiEnabled) {
    throw new HttpError(
      409,
      "AI_MUST_BE_DISABLED",
      "Part 1A generation requires AI to be disabled.",
    );
  }
  validateGenerationSpecification(specification);

  const repository = new RunRepository(database);
  const run = repository.create(
    specification.id,
    specification.demoVolumes,
    specification.seed ?? 0,
  );
  const repositoryRoot = options.repositoryRoot ?? defaultRepositoryRoot;
  const schedule = options.schedule ?? defaultSchedule;
  schedule(() => executeGenerationRun(database, specification, run.id, repositoryRoot));
  return run;
}

export async function executeGenerationRun(
  database: Database.Database,
  specification: NonNullable<ReturnType<SpecificationRepository["getById"]>>,
  runId: string,
  repositoryRoot: string,
): Promise<void> {
  const repository = new RunRepository(database);
  const outputPath = resolve(repositoryRoot, "data", "runs", `${runId}.jsonl`);
  const indexRecords: Array<{
    recordId: string;
    patternId: PatternId;
    line: number;
    templateVersion: string;
    lifecycleState: "generated" | "validated" | "quarantined" | "releasable";
    validationSummary: ReturnType<typeof validateGeneratedRecord>["checks"];
    findings: ReturnType<typeof transitionRecordLifecycle>["findings"];
  }> = [];
  let finalFileExists = false;
  try {
    repository.markRunning(runId);
    function* recordsWithIndexes() {
      let line = 0;
      for (const record of generateRecords(specification, runId)) {
        line += 1;
        const report = validateGeneratedRecord(record);
        const withRecordId = { ...report, recordId: record.recordId };
        const initialDecision = transitionRecordLifecycle("generated", withRecordId);
        const decision =
          initialDecision.state === "validated"
            ? transitionRecordLifecycle("validated", withRecordId)
            : initialDecision;
        indexRecords.push({
          recordId: record.recordId,
          patternId: record.patternId,
          line,
          templateVersion: record.templateVersion,
          lifecycleState: decision.state,
          validationSummary: decision.checks,
          findings: decision.findings,
        });
        yield {
          ...record,
          lifecycleState: decision.state,
          validationSummary: { checks: decision.checks },
        };
      }
    }

    const written = await writeJsonlStream(recordsWithIndexes(), outputPath);
    finalFileExists = true;
    const manifestPath = relative(repositoryRoot, outputPath).split(sep).join("/");
    repository.complete(
      runId,
      written.recordCount,
      {
        recordCount: written.recordCount,
        sha256: written.sha256,
        path: manifestPath,
      },
      indexRecords,
    );
  } catch (error) {
    const errorCode = error instanceof HttpError ? error.code : "GENERATION_FAILED";
    try {
      repository.markFailed(runId, errorCode);
    } catch (markError) {
      process.stderr.write(
        `${JSON.stringify({
          event: "generation_run_failure_recording_failed",
          runId,
          errorCode: "RUN_FAILURE_STATE_UPDATE_FAILED",
        })}\n`,
      );
      throw markError;
    }
    if (finalFileExists) {
      await rm(outputPath, { force: true });
    }
    process.stderr.write(
      `${JSON.stringify({
        event: "generation_run_failed",
        runId,
        errorCode,
      })}\n`,
    );
  }
}
