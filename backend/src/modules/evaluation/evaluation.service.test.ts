import { describe, expect, it } from "vitest";
import { createPart1AHeldOutLabels } from "./fixtures/held-out/part-1a.js";
import { evaluateHeldOutLabels } from "./evaluation.service.js";

describe("held-out evaluation service", () => {
  it("withholds claims until labels are independently approved", () => {
    const labels = Array.from(createPart1AHeldOutLabels());
    const reports = evaluateHeldOutLabels(
      labels,
      new Map(),
      [
        { patternId: "HC-004", route: "T01+T02+T03" },
        { patternId: "HC-009", route: "T01+T02+T03" },
      ],
      new Set(),
    );

    expect(reports).toHaveLength(2);
    expect(reports.every((report) => report.status === "review_pending")).toBe(true);
    expect(reports.every((report) => report.exactSetAccuracy === null)).toBe(true);
    expect(reports.every((report) => report.reviewedLabelCount === 0)).toBe(true);
  });

  it("reports metrics only for explicitly supported pattern routes", () => {
    const labels = Array.from(createPart1AHeldOutLabels())
      .filter((label) => label.patternId === "HC-004")
      .map((label) => ({
        ...label,
        reviewerId: "qualified-reviewer",
        reviewStatus: "approved" as const,
      }));
    const predictions = new Map(
      labels.map((label) => [label.id, label.expectedStatus]),
    );
    const reports = evaluateHeldOutLabels(
      labels,
      predictions,
      [{ patternId: "HC-004", route: "T01+T02+T03" }],
      new Set(["qualified-reviewer"]),
    );

    expect(reports).toHaveLength(1);
    expect(reports[0]).toMatchObject({
      patternId: "HC-004",
      status: "scored",
      exactSetAccuracy: 1,
      passed: true,
    });
  });

  it("does not score unsupported pattern routes", () => {
    const reports = evaluateHeldOutLabels(
      [],
      new Map(),
      [{ patternId: "HC-015", route: "T09" }],
      new Set(),
    );

    expect(reports).toEqual([
      expect.objectContaining({
        patternId: "HC-015",
        status: "unsupported",
        exactSetAccuracy: null,
        passed: null,
      }),
    ]);
  });
});
