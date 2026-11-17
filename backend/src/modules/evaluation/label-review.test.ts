import { describe, expect, it } from "vitest";
import { createPart1AHeldOutLabels } from "./fixtures/held-out/part-1a.js";
import { reviewEvaluationLabel } from "./label-review.js";

describe("held-out label review", () => {
  it("authors a balanced 100-label set per supported Part 1A route as pending review", () => {
    const labels = Array.from(createPart1AHeldOutLabels());
    expect(labels).toHaveLength(200);
    for (const patternId of ["HC-004", "HC-009"]) {
      const routeLabels = labels.filter((label) => label.patternId === patternId);
      expect(routeLabels).toHaveLength(100);
      expect(
        routeLabels.filter((label) => label.expectedStatus === "positive"),
      ).toHaveLength(50);
      expect(
        routeLabels.filter((label) => label.expectedStatus === "negative"),
      ).toHaveLength(50);
      expect(
        routeLabels.every(
          (label) =>
            label.reviewStatus === "pending_review" && label.reviewerId === null,
        ),
      ).toBe(true);
    }
  });

  it("requires a different qualified reviewer before a label can be approved", () => {
    const label = Array.from(createPart1AHeldOutLabels())[0];

    expect(() =>
      reviewEvaluationLabel(
        label,
        {
          reviewerId: label.authorId,
          decision: "approved",
        },
        new Set([label.authorId]),
      ),
    ).toThrow(/independently review/);
    expect(() =>
      reviewEvaluationLabel(
        label,
        {
          reviewerId: "reviewer-role",
          decision: "approved",
        },
        new Set(),
      ),
    ).toThrow(/qualified independent reviewer/);
    expect(
      reviewEvaluationLabel(
        label,
        {
          reviewerId: "qualified-reviewer-role",
          decision: "approved",
        },
        new Set(["qualified-reviewer-role"]),
      ),
    ).toMatchObject({
      authorId: label.authorId,
      reviewerId: "qualified-reviewer-role",
      reviewStatus: "approved",
    });
  });
});
