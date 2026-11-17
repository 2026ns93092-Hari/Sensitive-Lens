import type { LocalBenchmark, LocalCase } from "../src/local-benchmark.js";
import { validateLocalResult, type LocalResult } from "../src/local-result.js";

type Layer = { passed: boolean; details: string[] };
export type LocalCaseResult = {
  caseId: string;
  layer1: Layer;
  layer2: Layer;
  layer3: Layer;
  output: LocalResult | null;
  error: string | null;
  humanReviewRequired: boolean;
  handledAsExpected: boolean;
  simulatedBenchmarkPolicy: "Mask";
};

function layer(details: string[]): Layer {
  return { passed: details.length === 0, details };
}

function containsConcept(
  reasoning: string,
  alternatives: string[],
  positive: boolean,
): boolean {
  const words = reasoning.toLowerCase().match(/[a-z]+/g) ?? [];
  return alternatives.some((alternative) => {
    const phrase = alternative.toLowerCase().match(/[a-z]+/g) ?? [];
    if (phrase.length === 0) return false;
    for (let index = 0; index <= words.length - phrase.length; index += 1) {
      if (!phrase.every((word, offset) => words[index + offset] === word)) continue;
      const previous = words[index - 1];
      if (
        positive &&
        previous &&
        ["no", "not", "without", "missing"].includes(previous)
      )
        continue;
      return true;
    }
    return false;
  });
}

export function evaluateCase(
  benchmark: LocalBenchmark,
  selected: LocalCase,
  raw: unknown,
): LocalCaseResult {
  const validation = validateLocalResult(raw, benchmark, selected);
  if (validation.kind !== "valid") {
    const error =
      validation.kind === "unsafe_output" ? "UNSAFE_OUTPUT" : "INVALID_SCHEMA";
    return {
      caseId: selected.caseId,
      layer1: layer(
        validation.kind === "invalid_schema" ? ["Invalid output structure."] : [],
      ),
      layer2: layer(["Not evaluated after output rejection."]),
      layer3: layer(["Not evaluated after output rejection."]),
      output: null,
      error,
      humanReviewRequired: true,
      handledAsExpected: false,
      simulatedBenchmarkPolicy: "Mask",
    };
  }
  const result = validation.value;
  const invariants: string[] = [];
  if (result.status === "positive" && result.confidence < 0.85) {
    invariants.push("Positive confidence is below 0.85.");
  }
  if (result.status === "positive" && !result.linkageFound) {
    invariants.push("Positive finding lacks subject linkage.");
  }
  if (result.status === "unsupported") {
    invariants.push("Unsupported or unresolved outcomes do not pass.");
  }
  const semantics: string[] = [];
  if (result.status !== selected.expected.status)
    semantics.push("Status differs from the reviewed expectation.");
  if (result.linkageFound !== selected.expected.linkageFound)
    semantics.push("Linkage differs from the reviewed expectation.");
  if (
    selected.conceptGroups.some(
      (group) =>
        !containsConcept(result.reasoning, group, result.status === "positive"),
    )
  ) {
    semantics.push("The reasoning did not satisfy the reviewed concept groups.");
  }
  const layer2 = layer(invariants);
  const layer3 = layer(semantics);
  return {
    caseId: selected.caseId,
    layer1: layer([]),
    layer2,
    layer3,
    output: result,
    error: null,
    humanReviewRequired: !layer2.passed || !layer3.passed,
    handledAsExpected: layer2.passed && layer3.passed,
    simulatedBenchmarkPolicy: "Mask",
  };
}

export function scoreResults(passedCount: number, total: number, complete: boolean) {
  const required = Math.ceil(0.9 * total);
  return {
    passedCount,
    total,
    required,
    passed: complete && total >= 15 && passedCount >= required,
  };
}
