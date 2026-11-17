import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { benchmarkSchema } from "../src/local-benchmark.js";
import { evaluateCase, scoreResults } from "./local-evaluation.js";

const dataset = benchmarkSchema.parse(
  JSON.parse(
    readFileSync(new URL("../evals/local-qwen-v1.json", import.meta.url), "utf8"),
  ),
);
const selected = dataset.cases[0];
const valid = {
  patternId: "HC-025",
  confidence: 0.9,
  reasoning: "The diagnosis is linked to the subject.",
  linkageFound: true,
  status: "positive",
};

describe("local model evaluation layers", () => {
  it("accepts reviewed paraphrases but rejects incorrect or negated rationale", () => {
    expect(evaluateCase(dataset, selected, valid).handledAsExpected).toBe(true);
    expect(
      evaluateCase(dataset, selected, {
        ...valid,
        reasoning: "The clinical condition is associated with the identified subject.",
      }).handledAsExpected,
    ).toBe(true);
    expect(
      evaluateCase(dataset, selected, {
        ...valid,
        reasoning: "No diagnosis is linked to the subject.",
      }).handledAsExpected,
    ).toBe(false);
  });

  it("fails closed on unknown output and independently checks positive guardrails", () => {
    const unsafe = evaluateCase(dataset, selected, {
      ...valid,
      reasoning: "A privateidentifier is linked.",
    });
    expect(unsafe.error).toBe("UNSAFE_OUTPUT");
    expect(JSON.stringify(unsafe)).not.toContain("privateidentifier");
    expect(
      evaluateCase(dataset, selected, { ...valid, confidence: 0.82 }).layer2.passed,
    ).toBe(false);
    expect(
      evaluateCase(dataset, selected, { ...valid, linkageFound: false })
        .humanReviewRequired,
    ).toBe(true);
    expect(
      evaluateCase(dataset, selected, { ...valid, confidence: "high" }).layer1.passed,
    ).toBe(false);
  });

  it("does not score unsupported or missing outcomes as passes", () => {
    const ambiguous = dataset.cases.find((entry) => entry.category === "ambiguous");
    expect(ambiguous).toBeDefined();
    if (!ambiguous) throw new Error("Missing test case");
    const unsupported = evaluateCase(dataset, ambiguous, {
      ...valid,
      reasoning: "The abbreviation is unclear and context is missing.",
      status: "unsupported",
    });
    expect(unsupported.handledAsExpected).toBe(false);
    expect(unsupported.humanReviewRequired).toBe(true);
    expect(scoreResults(13, 15, true).passed).toBe(false);
    expect(scoreResults(14, 15, true).passed).toBe(true);
    expect(scoreResults(14, 16, true).passed).toBe(false);
    expect(scoreResults(15, 16, true).passed).toBe(true);
    expect(scoreResults(15, 15, false).passed).toBe(false);
  });
});
