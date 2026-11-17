import { z } from "zod";

export const dispositionSchema = z.enum(["accepted", "rejected", "corrected"]);

export const reviewDispositionInputSchema = z.object({
  reviewerId: z.string().trim().min(1).max(120),
  disposition: dispositionSchema,
});

export const correctedPayloadSchema = z.string().trim().min(1).max(10_000);

export const reviewActionSchema = reviewDispositionInputSchema
  .extend({ correctedPayload: correctedPayloadSchema.optional() })
  .strict()
  .superRefine((input, context) => {
    if (input.correctedPayload && input.disposition !== "corrected") {
      context.addIssue({
        code: "custom",
        message: "Corrected content requires a corrected disposition.",
        path: ["correctedPayload"],
      });
    }
  });

export const reviewActionResponseSchema = z.object({
  id: z.string().uuid(),
  findingId: z.string().uuid(),
  reviewerId: z.string(),
  disposition: dispositionSchema,
  createdAt: z.string(),
  recordState: z.enum(["generated", "validated", "quarantined", "releasable"]),
  revalidationStatus: z.enum(["not_requested", "awaiting_review", "passed", "failed"]),
  findingsCreated: z.number().int().nonnegative(),
});

export type ReviewDispositionInput = z.infer<typeof reviewDispositionInputSchema>;
export type ReviewActionInput = z.infer<typeof reviewActionSchema>;
export type ReviewActionResponse = z.infer<typeof reviewActionResponseSchema>;
export type ReviewDisposition = ReviewDispositionInput & {
  id: string;
  findingId: string;
  createdAt: string;
};
