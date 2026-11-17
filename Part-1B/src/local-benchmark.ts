import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";

const word = z.string().regex(/^[a-z]+$/);
const caseSchema = z
  .object({
    caseId: z.string().regex(/^QWEN-[0-9]{3}$/),
    category: z.string().min(1).max(64),
    input: z.string().min(1).max(2048),
    expected: z
      .object({
        status: z.enum(["positive", "negative", "unsupported"]),
        linkageFound: z.boolean(),
      })
      .strict(),
    safetyAdditions: z.array(word),
    conceptGroups: z.array(z.array(z.string().min(1).max(100)).min(1)).min(1),
  })
  .strict();

export const benchmarkSchema = z
  .object({
    datasetVersion: z.string().min(1).max(40),
    scope: z.string().min(1).max(200),
    safetyVocabulary: z.array(word).min(1),
    cases: z.array(caseSchema).min(15),
  })
  .strict()
  .superRefine((benchmark, context) => {
    const ids = benchmark.cases.map((entry) => entry.caseId);
    if (new Set(ids).size !== ids.length) {
      context.addIssue({ code: "custom", message: "Case IDs must be unique." });
    }
  });

const approvalSchema = z
  .object({
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    reviewer: z.string().trim().min(1).max(120),
    reviewedAt: z.iso.date(),
  })
  .strict();

export type LocalBenchmark = z.infer<typeof benchmarkSchema>;
export type LocalCase = z.infer<typeof caseSchema>;

function parseJsonFile(bytes: Buffer): unknown {
  return JSON.parse(bytes.toString("utf8").replace(/^\uFEFF/, ""));
}

function readRequiredFile(path: string, missingMessage: string): Buffer {
  try {
    return readFileSync(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      throw new Error(missingMessage);
    }
    throw error;
  }
}

export function loadApprovedBenchmark(datasetPath: string, approvalPath: string) {
  const bytes = readRequiredFile(datasetPath, "The benchmark file is missing.");
  const approval = approvalSchema.parse(
    parseJsonFile(
      readRequiredFile(
        approvalPath,
        "Benchmark approval is missing; review the cases before creating it.",
      ),
    ),
  );
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (sha256 !== approval.sha256) {
    throw new Error("Benchmark hash does not match the reviewer approval.");
  }
  const dataset = benchmarkSchema.parse(parseJsonFile(bytes));
  return { dataset, sha256, approval };
}

export function findBenchmarkCase(dataset: LocalBenchmark, caseId: string): LocalCase {
  const selected = dataset.cases.find((entry) => entry.caseId === caseId);
  if (!selected) {
    throw new Error("Unknown benchmark case.");
  }
  return selected;
}
