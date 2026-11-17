import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { benchmarkSchema } from "../src/local-benchmark.js";
import { evaluateCase } from "./local-evaluation.js";
import { saveLocalReport } from "./local-evidence.js";

const benchmark = benchmarkSchema.parse(
  JSON.parse(
    readFileSync(new URL("../evals/local-qwen-v1.json", import.meta.url), "utf8"),
  ),
);
const selected = benchmark.cases[0];
const valid = {
  patternId: "HC-025",
  confidence: 0.9,
  reasoning: "The diagnosis is linked to the subject.",
  linkageFound: true,
  status: "positive",
};
const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "qwen-evidence-"));
  directories.push(directory);
  return {
    directory,
    benchmark,
    benchmarkHash: "a".repeat(64),
    execution: {
      specificationId: "a1b2c3d4-e5f6-4789-8abc-123456789012",
      lockedAt: "2026-01-01 12:00:00",
      patternId: "HC-025" as const,
      toolId: "T09" as const,
      applicationPolicy: "Review" as const,
    },
    runId: "b1b2c3d4-e5f6-4789-8abc-123456789012",
    startedAt: "2026-01-01T12:00:00.000Z",
    kind: "case" as const,
    complete: true,
    modelObserved: true,
    results: [{ ...evaluateCase(benchmark, selected, valid), durationMs: 1 }],
  };
}

describe("local model evidence", () => {
  it("writes exclusively and never overwrites an earlier report", () => {
    const input = fixture();
    const path = saveLocalReport(input);
    const original = readFileSync(path, "utf8");
    expect(JSON.parse(original)).toMatchObject({
      mode: "local-model",
      humanVerdict: "PENDING",
      benchmarkHash: "a".repeat(64),
      execution: {
        specificationId: input.execution.specificationId,
        applicationPolicy: "Review",
      },
      simulatedBenchmarkPolicy: "Mask",
    });
    expect(() => saveLocalReport(input)).toThrow();
    expect(readFileSync(path, "utf8")).toBe(original);
    const laterPath = saveLocalReport({
      ...input,
      runId: "c1b2c3d4-e5f6-4789-8abc-123456789012",
    });
    expect(laterPath).not.toBe(path);
    expect(readFileSync(path, "utf8")).toBe(original);
    expect(JSON.parse(readFileSync(laterPath, "utf8")).humanVerdict).toBe("PENDING");
  });

  it("refuses unsafe text before persistence", () => {
    const input = fixture();
    input.results[0].output = { ...valid, reasoning: "privateidentifier" };
    expect(() => saveLocalReport(input)).toThrow("Unsafe or invalid output");
  });

  it("retains a complete denominator without passing an incomplete evaluation", () => {
    const input = fixture();
    const results = benchmark.cases.map((entry) => ({
      ...evaluateCase(benchmark, entry, valid),
      durationMs: 1,
    }));
    const path = saveLocalReport({
      ...input,
      kind: "evaluation",
      complete: false,
      results,
    });
    const report = JSON.parse(readFileSync(path, "utf8"));
    expect(report.score).toMatchObject({ total: 15, passed: false });
    expect(report.results).toHaveLength(15);
  });
});
