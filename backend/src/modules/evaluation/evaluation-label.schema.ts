import { z } from "zod";
import { patternIdSchema } from "../specifications/specification.schema.js";

export const evaluationLabelSchema = z
  .object({
    id: z.string().min(1),
    text: z.string().min(1).max(20_000),
    patternId: patternIdSchema,
    route: z.string().min(1),
    expectedStatus: z.enum(["positive", "negative"]),
    authorId: z.string().min(1),
    reviewerId: z.string().min(1).nullable(),
    reviewStatus: z.enum(["pending_review", "approved", "disputed"]),
  })
  .strict()
  .superRefine((label, context) => {
    if (label.reviewStatus === "pending_review" && label.reviewerId !== null) {
      context.addIssue({
        code: "custom",
        message: "A pending label cannot name an independent reviewer.",
        path: ["reviewerId"],
      });
    }
    if (
      label.reviewStatus !== "pending_review" &&
      (!label.reviewerId || label.reviewerId === label.authorId)
    ) {
      context.addIssue({
        code: "custom",
        message: "A reviewed label requires a reviewer distinct from its author.",
        path: ["reviewerId"],
      });
    }
  });

export type EvaluationLabel = z.infer<typeof evaluationLabelSchema>;

export const labelReviewInputSchema = z
  .object({
    reviewerId: z.string().trim().min(1),
    decision: z.enum(["approved", "disputed"]),
  })
  .strict();
