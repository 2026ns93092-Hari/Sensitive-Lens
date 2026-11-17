import { z } from "zod";
import type { ValidationCheckId } from "../generation/validation/record-validator.js";

const validationCheckIdSchema = z.enum([
  "record-schema",
  "synthetic-content",
  "hc059-text-only",
  "validation-required",
] satisfies [ValidationCheckId, ...ValidationCheckId[]]);

export const createFindingSchema = z.object({
  runId: z.string().uuid(),
  recordId: z.string().min(1).max(200),
  checkId: validationCheckIdSchema,
  resultDetails: z.literal("Validation failed; human review is required."),
});

export type CreateFinding = z.infer<typeof createFindingSchema>;

export type Finding = CreateFinding & {
  id: string;
  createdAt: string;
};
