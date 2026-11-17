import Database from "better-sqlite3";
import { z } from "zod";

const rowSchema = z.object({
  id: z.string().uuid(),
  part: z.literal("1B"),
  status: z.literal("locked"),
  locked_at: z.string().min(1),
  choices_json: z.string(),
});
const choicesSchema = z
  .object({
    patterns: z.tuple([z.literal("HC-025")]),
    patternPolicies: z
      .object({
        "HC-025": z.object({ actionPolicy: z.literal("Review") }).passthrough(),
      })
      .passthrough(),
    toolAssignments: z.object({ "HC-025": z.tuple([z.literal("T09")]) }).strict(),
  })
  .passthrough();
const reviewSchema = z.object({
  role: z.enum(["domain_sme", "privacy_reviewer", "governance_approver"]),
  reviewer_id: z.string().trim().min(1),
});
const assignmentSchema = z.tuple([
  z.object({
    pattern_id: z.literal("HC-025"),
    tool_id: z.literal("T09"),
    part: z.literal("1B"),
    approved: z.literal(1),
  }),
]);

export function loadLockedExecution(databasePath: string, specificationId: string) {
  const database = new Database(databasePath, { readonly: true, fileMustExist: true });
  try {
    const row = rowSchema.safeParse(
      database
        .prepare(
          "SELECT id, part, status, locked_at, choices_json FROM execution_specifications WHERE id = ?",
        )
        .get(specificationId),
    );
    if (!row.success) {
      throw new Error("A locked Part 1B specification is required.");
    }
    let choices: unknown;
    try {
      choices = JSON.parse(row.data.choices_json);
    } catch (error) {
      if (error instanceof SyntaxError) {
        throw new Error("The locked specification snapshot is invalid.");
      }
      throw error;
    }
    if (!choicesSchema.safeParse(choices).success) {
      throw new Error("The locked HC-025 route or policy is invalid.");
    }
    const assignments = database
      .prepare(
        "SELECT pattern_id, tool_id, part, approved FROM tool_assignments WHERE specification_id = ?",
      )
      .all(specificationId);
    if (!assignmentSchema.safeParse(assignments).success) {
      throw new Error("The HC-025 T09 assignment is missing or unapproved.");
    }
    const reviews = z
      .array(reviewSchema)
      .parse(
        database
          .prepare(
            "SELECT role, reviewer_id FROM specification_reviews WHERE specification_id = ? AND decision = 'approved' AND created_at <= ?",
          )
          .all(specificationId, row.data.locked_at),
      );
    const domains = reviews.filter((review) => review.role === "domain_sme");
    const privacy = reviews.filter((review) => review.role === "privacy_reviewer");
    const governance = reviews.filter(
      (review) => review.role === "governance_approver",
    );
    const distinct = domains.some((domain) =>
      privacy.some((privacyReview) =>
        governance.some(
          (governanceReview) =>
            new Set([
              domain.reviewer_id,
              privacyReview.reviewer_id,
              governanceReview.reviewer_id,
            ]).size === 3,
        ),
      ),
    );
    if (!distinct) {
      throw new Error("Three distinct approved reviewer roles are required.");
    }
    return {
      specificationId: row.data.id,
      lockedAt: row.data.locked_at,
      patternId: "HC-025" as const,
      toolId: "T09" as const,
      applicationPolicy: "Review" as const,
    };
  } finally {
    database.close();
  }
}
