import { z } from "zod";

const patternIdSchema = z.enum([
  "HC-004",
  "HC-009",
  "HC-015",
  "HC-025",
  "HC-046",
  "HC-049",
  "HC-058",
  "HC-059",
]);

const validationCheckIdSchema = z.enum([
  "record-schema",
  "synthetic-content",
  "hc059-text-only",
  "validation-required",
]);

export const validationCheckSchema = z.object({
  checkId: validationCheckIdSchema,
  passed: z.boolean(),
});

export const generatedRecordSchema = z
  .object({
    recordId: z.string().min(1),
    runId: z.string().min(1),
    patternId: patternIdSchema,
    seed: z.number().int(),
    templateVersion: z.literal("seeded-templates-v1"),
    scenario: z.enum(["positive", "hard_positive", "negative", "hard_negative"]),
    expectedStatus: z.enum(["positive", "negative"]),
    lifecycleState: z.literal("generated"),
    payload: z.string().min(1),
  })
  .strict();

export const storedGeneratedRecordSchema = generatedRecordSchema
  .extend({
    lifecycleState: z.enum(["generated", "validated", "quarantined", "releasable"]),
    validationSummary: z.object({ checks: z.array(validationCheckSchema) }).optional(),
  })
  .strict();

export type ValidationCheckId = z.infer<typeof validationCheckIdSchema>;
export type ValidationCheck = z.infer<typeof validationCheckSchema>;

export type ValidationReport = {
  recordId: string | null;
  checks: ValidationCheck[];
};

export function validateGeneratedRecord(record: unknown): ValidationReport {
  const parsed = generatedRecordSchema.safeParse(record);
  if (!parsed.success) {
    return {
      recordId: null,
      checks: [{ checkId: "record-schema", passed: false }],
    };
  }

  const checks: ValidationCheck[] = [
    {
      checkId: "record-schema",
      passed: true,
    },
    {
      checkId: "synthetic-content",
      passed: /\bsynthetic\b|\bfictional\b|\btext description\b/i.test(
        parsed.data.payload,
      ),
    },
  ];
  if (parsed.data.patternId === "HC-059") {
    checks.push({
      checkId: "hc059-text-only",
      passed: /^text description\b/i.test(parsed.data.payload),
    });
  }
  return { recordId: parsed.data.recordId, checks };
}
