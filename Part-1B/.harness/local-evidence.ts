import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { findBenchmarkCase, type LocalBenchmark } from "../src/local-benchmark.js";
import { validateLocalResult } from "../src/local-result.js";
import {
  GENERATION_OPTIONS,
  MODEL_NAME,
  REQUEST_TIMEOUT_MS,
} from "../src/ollama-adapter.js";
import type { loadLockedExecution } from "../src/control-plane.js";
import { scoreResults, type TimedCaseResult } from "./local-evaluation.js";

const safeDetails = new Set([
  "Invalid output structure.",
  "Not evaluated after output rejection.",
  "Positive confidence is below 0.85.",
  "Positive finding lacks subject linkage.",
  "Unsupported or unresolved outcomes do not pass.",
  "Status differs from the reviewed expectation.",
  "Linkage differs from the reviewed expectation.",
  "The reasoning did not satisfy the reviewed concept groups.",
  "The reasoning contradicts the positive linkage or clinical detail.",
  "No valid response was available.",
  "Not evaluated without a response.",
]);
const safeErrors = new Set([
  "INVALID_SCHEMA",
  "UNSAFE_OUTPUT",
  "INVALID_ENVELOPE",
  "INVALID_MODEL_JSON",
  "MODEL_OR_ENDPOINT_NOT_FOUND",
  "SERVICE_ERROR",
  "SERVICE_UNAVAILABLE",
  "TIMEOUT",
  "INTERRUPTED",
  "AUTHORIZATION_FAILED",
]);

export type ReportInput = {
  directory: string;
  benchmark: LocalBenchmark;
  benchmarkHash: string;
  execution: ReturnType<typeof loadLockedExecution>;
  runId: string;
  startedAt: string;
  kind: "case" | "evaluation";
  complete: boolean;
  modelObserved: boolean;
  results: TimedCaseResult[];
};

export function saveLocalReport(input: ReportInput): string {
  if (
    !z.string().uuid().safeParse(input.runId).success ||
    !z.iso.datetime().safeParse(input.startedAt).success ||
    !/^[a-f0-9]{64}$/.test(input.benchmarkHash)
  ) {
    throw new Error("Invalid evidence identity.");
  }
  const expectedIds =
    input.kind === "evaluation"
      ? input.benchmark.cases.map((entry) => entry.caseId)
      : input.results.map((entry) => entry.caseId);
  if (
    input.results.length !== expectedIds.length ||
    (input.kind === "case" && input.results.length !== 1) ||
    (input.complete &&
      input.results.some(
        (result) =>
          result.error === "INTERRUPTED" || result.error === "AUTHORIZATION_FAILED",
      )) ||
    input.results.some((result, index) => result.caseId !== expectedIds[index])
  ) {
    throw new Error("Evidence does not contain the expected cases.");
  }
  for (const result of input.results) {
    const selected = findBenchmarkCase(input.benchmark, result.caseId);
    if (
      result.output &&
      validateLocalResult(result.output, input.benchmark, selected).kind !== "valid"
    ) {
      throw new Error("Unsafe or invalid output cannot be saved.");
    }
    if (
      (result.output === null) !== (result.error !== null) ||
      (result.error !== null && !safeErrors.has(result.error)) ||
      !Number.isFinite(result.durationMs) ||
      result.durationMs < 0 ||
      [result.layer1, result.layer2, result.layer3].some((layer) =>
        layer.details.some((detail) => !safeDetails.has(detail)),
      )
    ) {
      throw new Error("Invalid or unsafe evidence result.");
    }
  }
  const score =
    input.kind === "evaluation"
      ? scoreResults(
          input.results.filter((result) => result.handledAsExpected).length,
          input.benchmark.cases.length,
          input.complete,
        )
      : null;
  const report = {
    runId: input.runId,
    startedAt: input.startedAt,
    completedAt: new Date().toISOString(),
    kind: input.kind,
    mode: "local-model",
    requestedModel: MODEL_NAME,
    observedModel: input.modelObserved ? MODEL_NAME : null,
    modelDigest: null,
    generationOptions: GENERATION_OPTIONS,
    timeoutMs: REQUEST_TIMEOUT_MS,
    benchmarkVersion: input.benchmark.datasetVersion,
    benchmarkHash: input.benchmarkHash,
    execution: input.execution,
    simulatedBenchmarkPolicy: "Mask",
    complete: input.complete,
    score,
    results: input.results,
    humanVerdict: "PENDING",
    limitations: [
      "Synthetic benchmark only; not clinical validation.",
      "Model confidence is not calibrated probability.",
      "Vocabulary and semantic heuristics can reject harmless wording.",
    ],
  };
  mkdirSync(input.directory, { recursive: true });
  const path = join(input.directory, `run-${input.runId}.json`);
  writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`, { flag: "wx" });
  return path;
}
