import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { saveLocalReport } from "../.harness/local-evidence.js";
import { runBenchmark, runCases } from "../.harness/local-evaluation.js";
import { loadApprovedBenchmark, findBenchmarkCase } from "./local-benchmark.js";
import { loadLockedExecution } from "./control-plane.js";
import { generateLocal, LocalModelError } from "./ollama-adapter.js";

export type LocalCliContext = {
  datasetPath: string;
  approvalPath: string;
  databasePath: string;
  evidenceDirectory: string;
  enabled: boolean;
  fetcher?: typeof fetch;
  signal?: AbortSignal;
  print: (line: string) => void;
};

function productionContext(signal: AbortSignal): LocalCliContext {
  const partRoot = fileURLToPath(new URL("../", import.meta.url));
  const root = resolve(partRoot, "..");
  return {
    datasetPath: resolve(partRoot, "evals", "local-qwen-v1.json"),
    approvalPath: resolve(partRoot, "evals", "local-qwen-v1.approval.json"),
    databasePath: resolve(root, process.env.DATABASE_PATH ?? "data/sensitive-lens.db"),
    evidenceDirectory: resolve(partRoot, "evidence", "local-model", "reports"),
    enabled:
      process.env.AI_ENABLED === "true" && process.env.PART_1B_QWEN_ENABLED === "true",
    signal,
    print: (line) => console.log(line),
  };
}

export async function executeLocalCli(
  args: string[],
  context: LocalCliContext,
): Promise<number> {
  const isList = args.length === 1 && args[0] === "list";
  const isRun =
    args.length === 5 &&
    args[0] === "run" &&
    args[1] === "--spec" &&
    args[3] === "--case";
  const isEval = args.length === 3 && args[0] === "eval" && args[1] === "--spec";
  if (!isList && !isRun && !isEval) {
    throw new Error(
      "Usage: list | run --spec <locked-id> --case <case-id> | eval --spec <locked-id>",
    );
  }
  const benchmark = loadApprovedBenchmark(context.datasetPath, context.approvalPath);
  if (isList) {
    for (const entry of benchmark.dataset.cases)
      context.print(`${entry.caseId} ${entry.category}`);
    return 0;
  }
  if (!context.enabled) {
    throw new Error("Set AI_ENABLED=true and PART_1B_QWEN_ENABLED=true for Part 1B.");
  }
  const specificationId = args[2];
  const selected = isRun ? findBenchmarkCase(benchmark.dataset, args[4]) : undefined;
  const execution = loadLockedExecution(context.databasePath, specificationId);
  const startedAt = new Date().toISOString();
  let modelObserved = false;
  const call = async (entry: (typeof benchmark.dataset.cases)[number]) => {
    try {
      const current = loadLockedExecution(context.databasePath, specificationId);
      if (
        current.specificationId !== execution.specificationId ||
        current.lockedAt !== execution.lockedAt
      ) {
        throw new Error("The locked specification changed.");
      }
    } catch (error) {
      if (error instanceof Error) {
        throw new LocalModelError(
          "AUTHORIZATION_FAILED",
          "The locked specification is unavailable or invalid.",
        );
      }
      throw error;
    }
    const output = await generateLocal(entry.input, {
      fetcher: context.fetcher,
      signal: context.signal,
    });
    modelObserved = true;
    return output;
  };
  const run = selected
    ? await runCases(benchmark.dataset, [selected], call, context.signal)
    : await runBenchmark(benchmark.dataset, call, context.signal);
  const reportPath = saveLocalReport({
    directory: context.evidenceDirectory,
    benchmark: benchmark.dataset,
    benchmarkHash: benchmark.sha256,
    execution,
    runId: randomUUID(),
    startedAt,
    kind: selected ? "case" : "evaluation",
    complete: run.complete,
    modelObserved,
    results: run.results,
  });
  context.print(`Report saved: ${reportPath}`);
  if (selected) {
    const result = run.results[0];
    if (result.output)
      context.print(`Actual safe model output: ${JSON.stringify(result.output)}`);
    if (result.error) context.print(`Model outcome: ${result.error}`);
    context.print(
      `Expected handling: ${result.handledAsExpected ? "PASS" : "NOT PASSED"}`,
    );
    context.print(
      `Human review required: ${result.humanReviewRequired ? "yes" : "no"}`,
    );
    return result.handledAsExpected && run.complete ? 0 : 1;
  }
  if (!("score" in run)) throw new Error("Evaluation score is unavailable.");
  context.print(
    `Automated result: ${run.score.passed ? "PASS" : "NOT PASSED"} (${run.score.passedCount}/${run.score.total}; required ${run.score.required})`,
  );
  context.print("Human verdict: PENDING");
  return run.score.passed ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const controller = new AbortController();
  const interrupt = () => controller.abort();
  process.once("SIGINT", interrupt);
  try {
    process.exitCode = await executeLocalCli(
      process.argv.slice(2),
      productionContext(controller.signal),
    );
  } catch (error) {
    if (error instanceof Error) {
      console.error(
        "Local command failed. Check the reviewed benchmark, locked specification, opt-in and evidence storage.",
      );
      process.exitCode = 1;
    } else {
      throw error;
    }
  } finally {
    process.removeListener("SIGINT", interrupt);
  }
}
