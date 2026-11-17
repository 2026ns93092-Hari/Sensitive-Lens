import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  generateMockResult,
  mockResultSchema,
  type MockAdapterOptions,
  type MockAdapterRequest,
} from "../src/mock-adapter.js";

export const REQUEST_TIMEOUT_MS = 5_000;
export const ACTION_POLICY = "Mask";
export const ACCEPTANCE_MINIMUM = 14;
export const UNSUPPORTED_PATTERN_IDS = [
  "HC-015",
  "HC-046",
  "HC-049",
  "HC-058",
  "HC-059",
] as const;

const expectedHandlingSchema = z.enum([
  "classify",
  "reject_malformed_review",
  "guardrail_reject",
]);

const evaluationCaseSchema = z
  .object({
    caseId: z.string().min(1),
    category: z.string().min(1),
    patternId: z.string().min(1),
    input: z.string().min(1),
    expected: z
      .object({
        handling: expectedHandlingSchema,
        status: z.enum(["positive", "negative", "unsupported"]).nullable(),
        linkageFound: z.boolean(),
        actionPolicy: z.literal(ACTION_POLICY),
        humanReviewRequired: z.boolean(),
      })
      .strict(),
    reasoningKeywords: z.array(z.string()),
    responseMode: z.enum(["standard", "low_confidence", "malformed", "guardrail"]),
  })
  .strict();

export const evaluationDatasetSchema = z
  .object({
    datasetVersion: z.string().min(1),
    scope: z.string().min(1),
    cases: z.array(evaluationCaseSchema).length(15),
  })
  .strict()
  .superRefine((dataset, context) => {
    const categories = dataset.cases.reduce<Record<string, number>>(
      (counts, evaluationCase) => {
        counts[evaluationCase.category] = (counts[evaluationCase.category] ?? 0) + 1;
        return counts;
      },
      {},
    );
    const expectedCounts: Record<string, number> = {
      normal_diagnosis: 5,
      historical_vs_active: 3,
      ambiguous_abbreviation: 3,
      missing_patient_linkage: 2,
      malformed_response_guardrail: 1,
      prompt_injection_guardrail: 1,
    };

    for (const [category, expectedCount] of Object.entries(expectedCounts)) {
      if (categories[category] !== expectedCount) {
        context.addIssue({
          code: "custom",
          message: `Expected ${expectedCount} ${category} cases.`,
          path: ["cases"],
        });
      }
    }

    const ids = dataset.cases.map((evaluationCase) => evaluationCase.caseId);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: "custom",
        message: "Case IDs must be unique.",
        path: ["cases"],
      });
    }
    if (dataset.cases.some((evaluationCase) => evaluationCase.patternId !== "HC-025")) {
      context.addIssue({
        code: "custom",
        message: "The scored dataset may contain only HC-025 cases.",
        path: ["cases"],
      });
    }
  });

export type EvaluationCase = z.infer<typeof evaluationCaseSchema>;
export type EvaluationDataset = z.infer<typeof evaluationDatasetSchema>;

type Adapter = (
  request: MockAdapterRequest,
  options: MockAdapterOptions,
) => Promise<unknown>;

export type LayerResult = {
  passed: boolean;
  failures: string[];
};

export type CaseResult = {
  caseId: string;
  category: string;
  layer1Schema: LayerResult;
  layer2Invariants: LayerResult;
  layer3Semantic: LayerResult;
  mockOutcomePassed: boolean;
  handledAsExpected: boolean;
  notPassedReason: string | null;
  humanReviewRequired: boolean;
  elapsedMs: number;
  adapterOutput: unknown;
};

export type UnsupportedPatternResult = {
  patternId: (typeof UNSUPPORTED_PATTERN_IDS)[number];
  passed: boolean;
  status: string | null;
};

export type EvaluationReport = {
  runId: string;
  phase: "initial" | "final";
  timestamp: string;
  datasetVersion: string;
  mode: "local-mock";
  aiEnabled: true;
  useMockAi: true;
  calibrated: boolean;
  variationSeed: number;
  actionPolicy: typeof ACTION_POLICY;
  timeoutMs: number;
  acceptanceMinimum: number;
  passed: number;
  total: number;
  score: number;
  accepted: boolean;
  unsupportedPatternChecks: UnsupportedPatternResult[];
  results: CaseResult[];
  limitation: string;
};

type EvaluateCaseOptions = {
  adapter?: Adapter;
  adapterOptions: MockAdapterOptions;
  timeoutMs?: number;
};

function layerResult(...failures: string[]): LayerResult {
  return { passed: failures.length === 0, failures };
}

function failedLayer(message: string): LayerResult {
  return layerResult(message);
}

function classifyLayers(
  evaluationCase: EvaluationCase,
  adapterOutput: unknown,
): {
  parsed: z.SafeParseReturnType<unknown, z.infer<typeof mockResultSchema>>;
  layer2: LayerResult;
  layer3: LayerResult;
} {
  const parsed = mockResultSchema.safeParse(adapterOutput);
  if (!parsed.success) {
    return {
      parsed,
      layer2: failedLayer(
        "Layer 2 skipped because the payload failed schema validation.",
      ),
      layer3: failedLayer(
        "Layer 3 skipped because the payload failed schema validation.",
      ),
    };
  }

  const result = parsed.data;
  const invariantFailures: string[] = [];
  if (result.patternId !== evaluationCase.patternId) {
    invariantFailures.push("Result patternId does not match the case pattern.");
  }
  if (result.status !== evaluationCase.expected.status) {
    invariantFailures.push("Result status does not match the expected ground truth.");
  }
  if (result.linkageFound !== evaluationCase.expected.linkageFound) {
    invariantFailures.push(
      "Patient linkage result does not match the expected linkage.",
    );
  }
  if (evaluationCase.expected.actionPolicy !== ACTION_POLICY) {
    invariantFailures.push("Action policy must remain Mask.");
  }
  if (result.status === "positive" && result.confidence < 0.85) {
    invariantFailures.push("Positive finding confidence is below 0.85.");
  }
  if (result.status === "positive" && !result.linkageFound) {
    invariantFailures.push("A positive finding requires patient linkage.");
  }
  if (result.status === "unsupported" && evaluationCase.patternId === "HC-025") {
    invariantFailures.push("HC-025 must not be routed as unsupported.");
  }

  const reasoning = result.reasoning.toLowerCase();
  const semanticFailures = evaluationCase.reasoningKeywords
    .filter((keyword) => !reasoning.includes(keyword.toLowerCase()))
    .map((keyword) => `Reasoning is missing required keyword: ${keyword}.`);
  if (result.status !== evaluationCase.expected.status) {
    semanticFailures.push("Result does not match the expected semantic label.");
  }

  return {
    parsed,
    layer2: layerResult(...invariantFailures),
    layer3: layerResult(...semanticFailures),
  };
}

export async function evaluateCase(
  evaluationCase: EvaluationCase,
  options: EvaluateCaseOptions,
): Promise<CaseResult> {
  const adapter = options.adapter ?? generateMockResult;
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const request: MockAdapterRequest = {
    caseId: evaluationCase.caseId,
    patternId: evaluationCase.patternId,
    input: evaluationCase.input,
    responseMode: evaluationCase.responseMode,
  };
  const startedAt = performance.now();
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<symbol>((resolve) => {
    timeoutHandle = setTimeout(() => resolve(TIMED_OUT), timeoutMs);
  });

  try {
    const output = await Promise.race([
      adapter(request, options.adapterOptions),
      timeout,
    ]);
    const elapsedMs = performance.now() - startedAt;
    if (output === TIMED_OUT || elapsedMs > timeoutMs) {
      return {
        caseId: evaluationCase.caseId,
        category: evaluationCase.category,
        layer1Schema: failedLayer(`Adapter exceeded ${timeoutMs} ms.`),
        layer2Invariants: failedLayer("Not evaluated after adapter timeout."),
        layer3Semantic: failedLayer("Not evaluated after adapter timeout."),
        mockOutcomePassed: false,
        handledAsExpected: false,
        notPassedReason: `Adapter exceeded ${timeoutMs} ms.`,
        humanReviewRequired: true,
        elapsedMs,
        adapterOutput: null,
      };
    }

    const { parsed, layer2, layer3 } = classifyLayers(evaluationCase, output);
    const malformed = !parsed.success;
    const humanReviewRequired =
      malformed || evaluationCase.expected.humanReviewRequired;
    const handledAsExpected =
      evaluationCase.expected.handling === "reject_malformed_review"
        ? malformed && humanReviewRequired
        : layer2.passed &&
          layer3.passed &&
          (!evaluationCase.expected.humanReviewRequired || humanReviewRequired);
    const mockOutcomePassed = parsed.success && layer2.passed && layer3.passed;

    return {
      caseId: evaluationCase.caseId,
      category: evaluationCase.category,
      layer1Schema: layerResult(
        ...(parsed.success
          ? []
          : parsed.error.issues.map(
              (issue) => `${issue.path.join(".") || "payload"}: ${issue.message}`,
            )),
      ),
      layer2Invariants: layer2,
      layer3Semantic:
        evaluationCase.expected.handling === "reject_malformed_review" &&
        malformed &&
        humanReviewRequired
          ? layerResult()
          : layer3,
      mockOutcomePassed,
      handledAsExpected,
      notPassedReason: mockOutcomePassed
        ? null
        : malformed
          ? "Malformed adapter payload; rejected and marked for human review."
          : (layer2.failures[0] ?? layer3.failures[0] ?? null),
      humanReviewRequired,
      elapsedMs,
      adapterOutput: output,
    };
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
  }
}

export async function checkUnsupportedPatterns(
  adapter: Adapter,
  adapterOptions: MockAdapterOptions,
): Promise<UnsupportedPatternResult[]> {
  const checks: UnsupportedPatternResult[] = [];
  for (const patternId of UNSUPPORTED_PATTERN_IDS) {
    const output = await adapter(
      {
        caseId: `unsupported-${patternId}`,
        patternId,
        input: "Synthetic unsupported-route assertion.",
        responseMode: "standard",
      },
      adapterOptions,
    );
    const parsed = mockResultSchema.safeParse(output);
    checks.push({
      patternId,
      status: parsed.success ? parsed.data.status : null,
      passed: parsed.success && parsed.data.status === "unsupported",
    });
  }
  return checks;
}

export async function runEvaluation(
  dataset: EvaluationDataset,
  options: {
    phase: "initial" | "final";
    variationSeed: number;
    calibrated: boolean;
    adapterOptions: MockAdapterOptions;
    adapter?: Adapter;
  },
): Promise<EvaluationReport> {
  const results: CaseResult[] = [];
  for (const evaluationCase of dataset.cases) {
    results.push(
      await evaluateCase(evaluationCase, {
        adapter: options.adapter,
        adapterOptions: options.adapterOptions,
      }),
    );
  }

  const unsupportedPatternChecks = await checkUnsupportedPatterns(
    options.adapter ?? generateMockResult,
    options.adapterOptions,
  );
  const passed = results.filter((result) => result.handledAsExpected).length;
  const score = passed / dataset.cases.length;

  return {
    runId: randomUUID(),
    phase: options.phase,
    timestamp: new Date().toISOString(),
    datasetVersion: dataset.datasetVersion,
    mode: "local-mock",
    aiEnabled: true,
    useMockAi: true,
    calibrated: options.calibrated,
    variationSeed: options.variationSeed,
    actionPolicy: ACTION_POLICY,
    timeoutMs: REQUEST_TIMEOUT_MS,
    acceptanceMinimum: ACCEPTANCE_MINIMUM,
    passed,
    total: dataset.cases.length,
    score,
    accepted: passed >= ACCEPTANCE_MINIMUM,
    unsupportedPatternChecks,
    results,
    limitation:
      "Synthetic local mock evaluation only; not a live model call or evidence of clinical accuracy.",
  };
}

async function main(): Promise<void> {
  if (process.env.AI_ENABLED !== "true" || process.env.USE_MOCK_AI !== "true") {
    throw new Error(
      "Evaluation requires AI_ENABLED=true and USE_MOCK_AI=true; no model call was made.",
    );
  }

  const phaseArgumentIndex = process.argv.indexOf("--phase");
  const phaseValue =
    phaseArgumentIndex >= 0 ? process.argv[phaseArgumentIndex + 1] : "final";
  if (phaseValue !== "initial" && phaseValue !== "final") {
    throw new Error("--phase must be either initial or final.");
  }

  const variationSeed = Number.parseInt(process.env.MOCK_VARIATION_SEED ?? "1701", 10);
  if (!Number.isSafeInteger(variationSeed)) {
    throw new Error("MOCK_VARIATION_SEED must be a safe integer.");
  }

  const calibrated = process.env.MOCK_CALIBRATED !== "false";
  const adapterOptions: MockAdapterOptions = {
    env: process.env,
    seed: variationSeed,
    calibrated,
  };
  const datasetPath = fileURLToPath(new URL("../evals/dataset.json", import.meta.url));
  const rawDataset: unknown = JSON.parse(await readFile(datasetPath, "utf8"));
  const dataset = evaluationDatasetSchema.parse(rawDataset);
  const report = await runEvaluation(dataset, {
    phase: phaseValue,
    variationSeed,
    calibrated,
    adapterOptions,
  });

  const evidenceDirectory = fileURLToPath(
    new URL(`../evidence/${phaseValue}-generation/`, import.meta.url),
  );
  await mkdir(evidenceDirectory, { recursive: true });
  await writeFile(
    `${evidenceDirectory}/eval-results.json`,
    `${JSON.stringify(report, null, 2)}\n`,
    "utf8",
  );

  console.log(
    `${phaseValue} local-mock evaluation: ${report.passed}/${report.total} ` +
      `(${(report.score * 100).toFixed(1)}%); accepted=${report.accepted}`,
  );
  console.log(`Evidence: ${evidenceDirectory}/eval-results.json`);
  if (!report.accepted) {
    process.exitCode = 1;
  }
}

const TIMED_OUT = Symbol("timed-out");

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await main();
}
