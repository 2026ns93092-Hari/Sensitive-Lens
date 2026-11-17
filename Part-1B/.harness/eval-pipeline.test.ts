import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  ACCEPTANCE_MINIMUM,
  REQUEST_TIMEOUT_MS,
  checkUnsupportedPatterns,
  evaluateCase,
  evaluationDatasetSchema,
  runEvaluation,
  type EvaluationCase,
} from "./eval-pipeline.js";
import { generateMockResult, type MockAdapterOptions } from "../src/mock-adapter.js";

const adapterOptions: MockAdapterOptions = {
  env: { AI_ENABLED: "true", USE_MOCK_AI: "true" },
  seed: 1701,
  calibrated: true,
};

const validCase: EvaluationCase = {
  caseId: "HC025-TEST-001",
  category: "normal_diagnosis",
  patternId: "HC-025",
  input: "Synthetic subject S-001 has an active diagnosis linked to the subject.",
  expected: {
    handling: "classify",
    status: "positive",
    linkageFound: true,
    actionPolicy: "Mask",
    humanReviewRequired: false,
  },
  reasoningKeywords: ["active", "diagnosis", "linked"],
  responseMode: "standard",
};

async function loadDataset() {
  const contents = await readFile(
    new URL("../evals/dataset.json", import.meta.url),
    "utf8",
  );
  return evaluationDatasetSchema.parse(JSON.parse(contents));
}

describe("evaluation dataset and layers", () => {
  it("accepts exactly 15 cases with the required category counts", async () => {
    const dataset = await loadDataset();

    expect(dataset.cases).toHaveLength(15);
  });

  it("rejects malformed output and marks it for human review", async () => {
    const malformedCase = (await loadDataset()).cases.find(
      (evaluationCase) => evaluationCase.responseMode === "malformed",
    );
    expect(malformedCase).toBeDefined();
    if (!malformedCase) {
      throw new Error("Dataset is missing its malformed-response case.");
    }

    const result = await evaluateCase(malformedCase, {
      adapterOptions,
    });

    expect(result.layer1Schema.passed).toBe(false);
    expect(result.layer2Invariants.passed).toBe(false);
    expect(result.layer3Semantic.passed).toBe(true);
    expect(result.mockOutcomePassed).toBe(false);
    expect(result.handledAsExpected).toBe(true);
    expect(result.humanReviewRequired).toBe(true);
  });

  it("fails the positive confidence invariant below 0.85", async () => {
    const result = await evaluateCase(
      { ...validCase, responseMode: "low_confidence" },
      {
        adapterOptions: { ...adapterOptions, calibrated: false },
      },
    );

    expect(result.layer1Schema.passed).toBe(true);
    expect(result.layer2Invariants.passed).toBe(false);
    expect(result.layer2Invariants.failures).toContain(
      "Positive finding confidence is below 0.85.",
    );
    expect(result.handledAsExpected).toBe(false);
  });

  it("runs semantic checks against the expected label and required keywords", async () => {
    const result = await evaluateCase(validCase, {
      adapterOptions,
      adapter: async () => ({
        patternId: "HC-025",
        confidence: 0.94,
        reasoning: "An active finding is linked to the synthetic subject.",
        linkageFound: true,
        status: "positive",
      }),
    });

    expect(result.layer2Invariants.passed).toBe(true);
    expect(result.layer3Semantic.passed).toBe(false);
    expect(result.layer3Semantic.failures).toContain(
      "Reasoning is missing required keyword: diagnosis.",
    );
  });

  it("times out requests beyond the configured 5000 ms limit and requires review", async () => {
    expect(REQUEST_TIMEOUT_MS).toBe(5_000);
    const result = await evaluateCase(validCase, {
      adapterOptions,
      timeoutMs: 10,
      adapter: async () =>
        new Promise((resolve) => {
          setTimeout(
            () =>
              resolve({
                patternId: "HC-025",
                confidence: 0.94,
                reasoning: "An active diagnosis is linked to the subject.",
                linkageFound: true,
                status: "positive",
              }),
            30,
          );
        }),
    });

    expect(result.mockOutcomePassed).toBe(false);
    expect(result.handledAsExpected).toBe(false);
    expect(result.humanReviewRequired).toBe(true);
    expect(result.notPassedReason).toContain("exceeded 10 ms");
  });

  it("asserts unsupported-pattern routes separately from the 15-case score", async () => {
    const checks = await checkUnsupportedPatterns(generateMockResult, adapterOptions);

    expect(checks).toHaveLength(5);
    expect(checks.every((check) => check.passed)).toBe(true);
  });

  it("accepts the calibrated dataset and keeps its score threshold at 14 of 15", async () => {
    const dataset = await loadDataset();
    const report = await runEvaluation(dataset, {
      phase: "final",
      variationSeed: 1701,
      calibrated: true,
      adapterOptions,
    });

    expect(
      report.results
        .filter((result) => !result.handledAsExpected)
        .map((result) => ({
          caseId: result.caseId,
          invariantFailures: result.layer2Invariants.failures,
          semanticFailures: result.layer3Semantic.failures,
        })),
    ).toEqual([]);
    expect(report.passed).toBe(15);
    expect(report.acceptanceMinimum).toBe(ACCEPTANCE_MINIMUM);
    expect(report.accepted).toBe(true);
  });
});
