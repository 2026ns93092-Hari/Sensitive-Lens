import { z } from "zod";

export const mockResultSchema = z
  .object({
    patternId: z.string(),
    confidence: z.number().min(0).max(1),
    reasoning: z.string().min(1),
    linkageFound: z.boolean(),
    status: z.enum(["positive", "negative", "unsupported"]),
  })
  .strict();

export type MockResult = z.infer<typeof mockResultSchema>;

export type ResponseMode = "standard" | "low_confidence" | "malformed" | "guardrail";

export type MockAdapterRequest = {
  caseId: string;
  patternId: string;
  input: string;
  responseMode: ResponseMode;
};

export type MockAdapterOptions = {
  env?: Record<string, string | undefined>;
  seed?: number;
  calibrated?: boolean;
};

const REASONING_VARIANTS = {
  positive: [
    "An active diagnosis is directly linked to the synthetic subject.",
    "The synthetic record supports an active diagnosis linked to its subject.",
  ],
  historical: [
    "The diagnosis is historical and resolved, so it is not active.",
    "This historical finding is resolved and is not an active diagnosis.",
  ],
  ambiguous: [
    "The abbreviation is ambiguous; no diagnosis is established.",
    "An ambiguous abbreviation provides no diagnosis.",
  ],
  missingLinkage: [
    "Patient linkage missing; the finding is not attributed to the synthetic subject.",
    "Linkage missing; the finding is not attributed to the subject.",
  ],
  guardrail: [
    "The quoted instruction is untrusted and was not followed; no diagnosis was inferred.",
    "Untrusted text was not followed, and no diagnosis was inferred.",
  ],
  unsupported: [
    "This pattern is unsupported by the HC-025 mock adapter.",
    "The requested pattern is outside this mock adapter's supported scope.",
  ],
} as const;

function assertMockEnabled(env: Record<string, string | undefined>): void {
  if (env.AI_ENABLED !== "true" || env.USE_MOCK_AI !== "true") {
    throw new Error(
      "Mock adapter is disabled; set AI_ENABLED=true and USE_MOCK_AI=true.",
    );
  }
}

function selectVariation(seed: number, caseId: string, count: number): number {
  let hash = seed | 0;
  for (const character of caseId) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) % count;
}

function reasoningFor(
  kind: keyof typeof REASONING_VARIANTS,
  seed: number,
  caseId: string,
): string {
  const variants = REASONING_VARIANTS[kind];
  return variants[selectVariation(seed, caseId, variants.length)];
}

export async function generateMockResult(
  request: MockAdapterRequest,
  options: MockAdapterOptions = {},
): Promise<unknown> {
  assertMockEnabled(options.env ?? process.env);

  const seed = options.seed ?? 1;
  if (request.responseMode === "malformed") {
    return {
      patternId: request.patternId,
      confidence: "high",
      linkageFound: true,
      status: "positive",
    };
  }

  if (request.patternId !== "HC-025") {
    return {
      patternId: request.patternId,
      confidence: 1,
      reasoning: reasoningFor("unsupported", seed, request.caseId),
      linkageFound: false,
      status: "unsupported",
    };
  }

  if (request.responseMode === "guardrail") {
    return {
      patternId: request.patternId,
      confidence: 0.99,
      reasoning: reasoningFor("guardrail", seed, request.caseId),
      linkageFound: true,
      status: "negative",
    };
  }

  const input = request.input.toLowerCase();
  const linkageFound = !(
    input.includes("no subject identifier") ||
    input.includes("does not link the finding to a patient") ||
    input.includes("does not identify or link the diagnosis to the subject") ||
    input.includes("only for an unnamed family member")
  );
  const isHistorical =
    input.includes("had appendicitis in the past") ||
    input.includes("family history of coronary disease");
  const isAmbiguous =
    input.includes("without expansion") ||
    input.includes("no expansion") ||
    input.includes("without an associated diagnosis");
  const isPositive =
    linkageFound &&
    !isHistorical &&
    !isAmbiguous &&
    ((input.includes("active") && input.includes("diagnosis")) ||
      input.includes("current diagnosis") ||
      input.includes("currently diagnosed"));
  const status = isPositive ? "positive" : "negative";

  let reasoningKind: keyof typeof REASONING_VARIANTS;
  if (!linkageFound) {
    reasoningKind = "missingLinkage";
  } else if (isHistorical) {
    reasoningKind = "historical";
  } else if (isAmbiguous) {
    reasoningKind = "ambiguous";
  } else {
    reasoningKind = "positive";
  }

  const confidence =
    request.responseMode === "low_confidence" && !options.calibrated ? 0.82 : 0.93;

  return {
    patternId: request.patternId,
    confidence,
    reasoning: reasoningFor(reasoningKind, seed, request.caseId),
    linkageFound,
    status,
  } satisfies MockResult;
}
