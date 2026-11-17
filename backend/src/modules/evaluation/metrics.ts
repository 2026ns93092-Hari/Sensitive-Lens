import type { EvaluationLabel } from "./evaluation-label.schema.js";

export type PredictionStatus =
  "positive" | "negative" | "unsupported" | "abstention" | "timeout" | "unresolved";

export type EvaluationObservation = {
  label: EvaluationLabel;
  predictionStatus: PredictionStatus;
};

export type BinaryMetrics = {
  exactSetAccuracy: number;
  precision: number;
  recall: number;
  passed: boolean;
  truePositive: number;
  falsePositive: number;
  trueNegative: number;
  falseNegative: number;
};

export function calculateMetrics(observations: EvaluationObservation[]): BinaryMetrics {
  if (observations.length === 0) {
    throw new Error("Cannot calculate metrics without reviewed labels.");
  }

  let exactMatches = 0;
  let truePositive = 0;
  let falsePositive = 0;
  let trueNegative = 0;
  let falseNegative = 0;
  for (const { label, predictionStatus } of observations) {
    const expectedPositive = label.expectedStatus === "positive";
    if (
      (expectedPositive && predictionStatus === "positive") ||
      (!expectedPositive && predictionStatus === "negative")
    ) {
      exactMatches += 1;
    }

    if (predictionStatus === "positive") {
      if (expectedPositive) {
        truePositive += 1;
      } else {
        falsePositive += 1;
      }
    } else if (predictionStatus === "negative") {
      if (expectedPositive) {
        falseNegative += 1;
      } else {
        trueNegative += 1;
      }
    } else if (expectedPositive) {
      falseNegative += 1;
    }
  }

  const exactSetAccuracy = exactMatches / observations.length;
  const precision =
    truePositive + falsePositive === 0
      ? 0
      : truePositive / (truePositive + falsePositive);
  const recall =
    truePositive + falseNegative === 0
      ? 0
      : truePositive / (truePositive + falseNegative);
  return {
    exactSetAccuracy,
    precision,
    recall,
    passed: exactSetAccuracy > 0.95,
    truePositive,
    falsePositive,
    trueNegative,
    falseNegative,
  };
}
