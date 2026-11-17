import { describe, expect, it } from "vitest";
import { calculateMetrics, type EvaluationObservation } from "./metrics.js";

describe("held-out evaluation metrics", () => {
  it("uses a strict greater-than-95% exact-set accuracy gate", () => {
    const observations: EvaluationObservation[] = Array.from(
      { length: 100 },
      (_, index) => ({
        label: {
          id: `label-${index}`,
          text: "Synthetic held-out record.",
          patternId: "HC-004",
          route: "T01+T02+T03",
          expectedStatus: index < 50 ? "positive" : "negative",
          authorId: "fixture-author",
          reviewerId: "qualified-reviewer",
          reviewStatus: "approved",
        },
        predictionStatus: index < 5 ? "negative" : index < 50 ? "positive" : "negative",
      }),
    );

    expect(calculateMetrics(observations)).toMatchObject({
      exactSetAccuracy: 0.95,
      passed: false,
    });
    observations[4].predictionStatus = "positive";
    expect(calculateMetrics(observations)).toMatchObject({
      exactSetAccuracy: 0.96,
      passed: true,
    });
  });

  it("counts abstentions, timeouts, and unresolved predictions as failures", () => {
    const labels = ["abstention", "timeout", "unresolved"] as const;
    const observations: EvaluationObservation[] = labels.map(
      (predictionStatus, index) => ({
        label: {
          id: `label-${index}`,
          text: "Synthetic held-out record.",
          patternId: "HC-004",
          route: "T01+T02+T03",
          expectedStatus: "positive",
          authorId: "fixture-author",
          reviewerId: "qualified-reviewer",
          reviewStatus: "approved",
        },
        predictionStatus,
      }),
    );

    expect(calculateMetrics(observations)).toMatchObject({
      exactSetAccuracy: 0,
      recall: 0,
      passed: false,
      falseNegative: 3,
    });
  });
});
