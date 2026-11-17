import { z } from "zod";
import type { LocalBenchmark, LocalCase } from "./local-benchmark.js";

const resultSchema = z
  .object({
    patternId: z.literal("HC-025"),
    confidence: z.number().min(0).max(1),
    reasoning: z.string().trim().min(1).max(512),
    linkageFound: z.boolean(),
    status: z.enum(["positive", "negative", "unsupported"]),
  })
  .strict();

export type LocalResult = z.infer<typeof resultSchema>;
export type ValidatedResult =
  | { kind: "valid"; value: LocalResult }
  | { kind: "invalid_schema" }
  | { kind: "unsafe_output" };

export function validateLocalResult(
  output: unknown,
  benchmark: LocalBenchmark,
  selected: LocalCase,
): ValidatedResult {
  const parsed = resultSchema.safeParse(output);
  if (!parsed.success) return { kind: "invalid_schema" };
  const reasoning = parsed.data.reasoning;
  if (!/^[a-zA-Z\s.,;:!?'-]+$/.test(reasoning)) return { kind: "unsafe_output" };
  const words = reasoning.toLowerCase().match(/[a-z]+/g) ?? [];
  const vocabulary = new Set([
    ...benchmark.safetyVocabulary,
    ...selected.safetyAdditions,
  ]);
  if (words.length === 0 || words.some((word) => !vocabulary.has(word))) {
    return { kind: "unsafe_output" };
  }
  return { kind: "valid", value: parsed.data };
}
