import { z } from "zod";

export const patternIdSchema = z.enum([
  "HC-004",
  "HC-009",
  "HC-015",
  "HC-025",
  "HC-046",
  "HC-049",
  "HC-058",
  "HC-059",
]);

export const specificationIdSchema = z.string().uuid();

export const specificationInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    part: z.enum(["1A", "1B"]),
    patterns: z.array(patternIdSchema).min(1),
    demoVolumes: z.record(z.string(), z.number().int().min(0)),
    seed: z.number().int().optional(),
    toolAssignments: z
      .record(z.string(), z.array(z.string().trim().min(1)).min(1))
      .optional(),
  })
  .strict()
  .superRefine((specification, context) => {
    const selectedPatterns = new Set<string>(specification.patterns);
    if (new Set(specification.patterns).size !== specification.patterns.length) {
      context.addIssue({
        code: "custom",
        message: "Pattern selections must be unique.",
        path: ["patterns"],
      });
    }

    for (const patternId of specification.patterns) {
      if (!(patternId in specification.demoVolumes)) {
        context.addIssue({
          code: "custom",
          message: `A demo volume is required for ${patternId}.`,
          path: ["demoVolumes", patternId],
        });
      }
    }
    for (const patternId of Object.keys(specification.demoVolumes)) {
      if (!patternIdSchema.safeParse(patternId).success) {
        context.addIssue({
          code: "custom",
          message: `Unknown pattern in demo volumes: ${patternId}.`,
          path: ["demoVolumes", patternId],
        });
      } else if (!selectedPatterns.has(patternId)) {
        context.addIssue({
          code: "custom",
          message: `A demo volume was provided for unselected pattern ${patternId}.`,
          path: ["demoVolumes", patternId],
        });
      }
    }
    for (const patternId of Object.keys(specification.toolAssignments ?? {})) {
      if (!patternIdSchema.safeParse(patternId).success) {
        context.addIssue({
          code: "custom",
          message: `Unknown pattern in tool assignments: ${patternId}.`,
          path: ["toolAssignments", patternId],
        });
      } else if (!selectedPatterns.has(patternId)) {
        context.addIssue({
          code: "custom",
          message: `A tool assignment was provided for unselected pattern ${patternId}.`,
          path: ["toolAssignments", patternId],
        });
      }
    }
  });

export const specificationReviewSchema = z.object({
  role: z.enum(["domain_sme", "privacy_reviewer", "governance_approver"]),
  reviewerId: z.string().trim().min(1).max(120),
  decision: z.enum(["approved", "rejected"]),
  note: z.string().trim().max(2000).optional(),
});

export const lockSpecificationInputSchema = z
  .object({
    approvals: z.array(specificationReviewSchema).length(3),
  })
  .strict()
  .superRefine(({ approvals }, context) => {
    const roles = approvals.map((approval) => approval.role);
    const reviewers = approvals.map((approval) => approval.reviewerId);
    if (new Set(roles).size !== 3) {
      context.addIssue({
        code: "custom",
        message: "Each required review role must be represented exactly once.",
        path: ["approvals"],
      });
    }
    if (new Set(reviewers).size !== 3) {
      context.addIssue({
        code: "custom",
        message: "Each review must be completed by a different reviewer.",
        path: ["approvals"],
      });
    }
  });

export type PatternId = z.infer<typeof patternIdSchema>;
export type SpecificationInput = z.infer<typeof specificationInputSchema>;
export type SpecificationReview = z.infer<typeof specificationReviewSchema>;
