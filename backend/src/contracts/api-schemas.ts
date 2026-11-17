import { z } from "zod";
import {
  patternIdSchema,
  specificationInputSchema,
} from "../modules/specifications/specification.schema.js";

export { patternIdSchema, specificationInputSchema };

export const identifyTextRequestSchema = z.object({
  specId: z.string().uuid(),
  texts: z
    .array(z.object({ id: z.string().min(1), text: z.string().max(20_000) }).strict())
    .min(1)
    .max(100),
});

export const identifyImageRequestSchema = z.object({
  specId: z.string().min(1),
  patternId: z.literal("HC-059"),
  image: z.object({
    mimetype: z.enum(["image/jpeg", "image/png", "image/webp"]),
    size: z
      .number()
      .int()
      .positive()
      .max(5 * 1024 * 1024),
    buffer: z.instanceof(Buffer),
  }),
});

export const identifyResultSchema = z.object({
  textId: z.string().min(1),
  patternId: patternIdSchema,
  status: z.enum(["positive", "negative", "unsupported"]),
  route: z.string().optional(),
  reason: z.string().optional(),
});

export type IdentifyResult = z.infer<typeof identifyResultSchema>;

export const identifyResponseSchema = z.object({
  results: z.array(identifyResultSchema),
});

export const runInputSchema = z.object({ specId: z.string().uuid() }).strict();

export const runResponseSchema = z.object({
  id: z.string().uuid(),
  specId: z.string().uuid(),
  status: z.enum(["queued", "running", "completed", "failed"]),
  requestedCount: z.number().int().min(0),
  generatedCount: z.number().int().min(0),
  stateCounts: z.object({
    generated: z.number().int().min(0),
    validated: z.number().int().min(0),
    quarantined: z.number().int().min(0),
    releasable: z.number().int().min(0),
  }),
  errorCode: z.string().optional(),
  manifest: z
    .object({
      recordCount: z.number().int().min(0),
      sha256: z.string().regex(/^[0-9a-f]{64}$/),
      path: z.string(),
    })
    .optional(),
  findings: z.array(
    z.object({
      id: z.string().uuid(),
      recordId: z.string(),
      patternId: patternIdSchema,
      correctionOptions: z.array(z.string()),
      checkId: z.enum([
        "record-schema",
        "synthetic-content",
        "hc059-text-only",
        "validation-required",
      ]),
      resultDetails: z.literal("Validation failed; human review is required."),
      createdAt: z.string(),
      recordState: z.enum(["generated", "validated", "quarantined", "releasable"]),
      reviewHistory: z.array(
        z.object({
          reviewerId: z.string(),
          disposition: z.enum(["accepted", "rejected", "corrected"]),
          createdAt: z.string(),
        }),
      ),
    }),
  ),
});

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
});

export const specificationResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  part: z.enum(["1A", "1B"]),
  status: z.enum(["draft", "locked"]),
  createdAt: z.string(),
  lockedAt: z.string().nullable(),
  patterns: z.array(patternIdSchema),
  demoVolumes: z.record(z.string(), z.number().int().min(0)),
  seed: z.number().int().optional(),
  patternPolicies: z.record(
    z.string(),
    z.object({
      patternName: z.string(),
      definition: z.string(),
      linkageRequirement: z.string(),
      actionPolicy: z.string(),
      detectionApproach: z.string(),
    }),
  ),
  toolAssignments: z.record(z.string(), z.array(z.string())),
});
