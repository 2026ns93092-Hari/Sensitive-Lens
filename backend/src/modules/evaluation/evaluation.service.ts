import type { PatternId } from "../specifications/specification.schema.js";
import {
  evaluationLabelSchema,
  type EvaluationLabel,
} from "./evaluation-label.schema.js";
import { calculateMetrics, type PredictionStatus } from "./metrics.js";
import { patternRouteMatrix } from "../identification/tool-catalogue.js";

export type SupportedEvaluationRoute = {
  patternId: PatternId;
  route: string;
};

export type RouteEvaluationReport = {
  patternId: PatternId;
  route: string;
  reviewedLabelCount: number;
  pendingLabelCount: number;
  status: "unsupported" | "review_pending" | "invalid_label_balance" | "scored";
  exactSetAccuracy: number | null;
  precision: number | null;
  recall: number | null;
  passed: boolean | null;
};

const expectedLabelCount = 100;
const expectedPositiveCount = 50;
const expectedNegativeCount = 50;

export function evaluateHeldOutLabels(
  input: unknown,
  predictions: ReadonlyMap<string, PredictionStatus>,
  supportedRoutes: SupportedEvaluationRoute[],
  qualifiedReviewerIds: ReadonlySet<string>,
): RouteEvaluationReport[] {
  const labels = evaluationLabelSchema.array().parse(input);
  return supportedRoutes.map((supportedRoute) => {
    const configuredRoute =
      patternRouteMatrix[supportedRoute.patternId].identificationPart1A;
    if (
      configuredRoute === null ||
      configuredRoute.join("+") !== supportedRoute.route
    ) {
      return {
        ...supportedRoute,
        reviewedLabelCount: 0,
        pendingLabelCount: 0,
        status: "unsupported",
        exactSetAccuracy: null,
        precision: null,
        recall: null,
        passed: null,
      };
    }

    const routeLabels = labels.filter(
      (label) =>
        label.patternId === supportedRoute.patternId &&
        label.route === supportedRoute.route,
    );
    const reviewedLabels = routeLabels.filter(
      (label) =>
        label.reviewStatus === "approved" &&
        label.reviewerId !== null &&
        label.reviewerId !== label.authorId &&
        qualifiedReviewerIds.has(label.reviewerId),
    );
    const pendingLabelCount = routeLabels.length - reviewedLabels.length;
    const positiveCount = reviewedLabels.filter(
      (label) => label.expectedStatus === "positive",
    ).length;
    const negativeCount = reviewedLabels.length - positiveCount;

    if (reviewedLabels.length !== expectedLabelCount) {
      return {
        ...supportedRoute,
        reviewedLabelCount: reviewedLabels.length,
        pendingLabelCount,
        status: "review_pending",
        exactSetAccuracy: null,
        precision: null,
        recall: null,
        passed: null,
      };
    }

    if (
      positiveCount !== expectedPositiveCount ||
      negativeCount !== expectedNegativeCount
    ) {
      return {
        ...supportedRoute,
        reviewedLabelCount: reviewedLabels.length,
        pendingLabelCount,
        status: "invalid_label_balance",
        exactSetAccuracy: null,
        precision: null,
        recall: null,
        passed: null,
      };
    }

    const metrics = calculateMetrics(
      reviewedLabels.map((label: EvaluationLabel) => ({
        label,
        predictionStatus: predictions.get(label.id) ?? "unresolved",
      })),
    );
    return {
      ...supportedRoute,
      reviewedLabelCount: reviewedLabels.length,
      pendingLabelCount,
      status: "scored",
      exactSetAccuracy: metrics.exactSetAccuracy,
      precision: metrics.precision,
      recall: metrics.recall,
      passed: metrics.passed,
    };
  });
}
