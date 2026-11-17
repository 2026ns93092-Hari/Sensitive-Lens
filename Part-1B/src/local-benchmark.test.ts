import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { findBenchmarkCase, loadApprovedBenchmark } from "./local-benchmark.js";

const directories: string[] = [];

function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "qwen-benchmark-"));
  directories.push(directory);
  const datasetPath = join(directory, "dataset.json");
  const approvalPath = join(directory, "approval.json");
  const bytes = readFileSync(new URL("../evals/local-qwen-v1.json", import.meta.url));
  writeFileSync(datasetPath, bytes);
  const hash = createHash("sha256").update(bytes).digest("hex");
  writeFileSync(
    approvalPath,
    JSON.stringify({
      sha256: hash,
      reviewer: "test-reviewer",
      reviewedAt: "2026-01-01",
    }),
  );
  return { datasetPath, approvalPath };
}

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("reviewed local benchmark", () => {
  it("loads only the separately approved exact bytes and refuses unknown cases", () => {
    const { datasetPath, approvalPath } = fixture();
    const benchmark = loadApprovedBenchmark(datasetPath, approvalPath);
    expect(benchmark.dataset.cases).toHaveLength(15);
    expect(findBenchmarkCase(benchmark.dataset, "QWEN-001").caseId).toBe("QWEN-001");
    expect(() => findBenchmarkCase(benchmark.dataset, "free text")).toThrow();
    writeFileSync(datasetPath, `${readFileSync(datasetPath, "utf8")}\n`);
    expect(() => loadApprovedBenchmark(datasetPath, approvalPath)).toThrow(/hash/i);
  });

  it("rejects a missing approval and duplicate case IDs", () => {
    const { datasetPath, approvalPath } = fixture();
    rmSync(approvalPath);
    expect(() => loadApprovedBenchmark(datasetPath, approvalPath)).toThrow(
      /approval is missing/i,
    );

    const dataset = JSON.parse(readFileSync(datasetPath, "utf8"));
    dataset.cases[1].caseId = dataset.cases[0].caseId;
    const bytes = Buffer.from(JSON.stringify(dataset));
    writeFileSync(datasetPath, bytes);
    writeFileSync(
      approvalPath,
      JSON.stringify({
        sha256: createHash("sha256").update(bytes).digest("hex"),
        reviewer: "test-reviewer",
        reviewedAt: "2026-01-01",
      }),
    );
    expect(() => loadApprovedBenchmark(datasetPath, approvalPath)).toThrow();
  });

  it("accepts a UTF-8 BOM in a separately created approval record", () => {
    const { datasetPath, approvalPath } = fixture();
    const approval = readFileSync(approvalPath, "utf8");
    writeFileSync(approvalPath, `\uFEFF${approval}`, "utf8");
    expect(loadApprovedBenchmark(datasetPath, approvalPath).dataset.cases).toHaveLength(
      15,
    );
  });
});
