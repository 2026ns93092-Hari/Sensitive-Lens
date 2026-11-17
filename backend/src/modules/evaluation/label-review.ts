import { HttpError } from "../../middleware/error-handler.js";
import {
  evaluationLabelSchema,
  labelReviewInputSchema,
  type EvaluationLabel,
} from "./evaluation-label.schema.js";

export function reviewEvaluationLabel(
  input: unknown,
  review: unknown,
  qualifiedReviewerIds: ReadonlySet<string>,
): EvaluationLabel {
  const label = evaluationLabelSchema.parse(input);
  const decision = labelReviewInputSchema.parse(review);
  if (label.reviewStatus !== "pending_review") {
    throw new HttpError(
      409,
      "LABEL_ALREADY_REVIEWED",
      "Only pending held-out labels can be reviewed.",
    );
  }
  if (!qualifiedReviewerIds.has(decision.reviewerId)) {
    throw new HttpError(
      400,
      "REVIEWER_NOT_QUALIFIED",
      "Held-out labels require a qualified independent reviewer.",
    );
  }
  if (decision.reviewerId === label.authorId) {
    throw new HttpError(
      400,
      "REVIEWER_MUST_BE_INDEPENDENT",
      "A label author cannot independently review the same label.",
    );
  }
  return evaluationLabelSchema.parse({
    ...label,
    reviewerId: decision.reviewerId,
    reviewStatus: decision.decision,
  });
}
