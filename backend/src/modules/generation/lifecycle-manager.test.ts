import { describe, expect, it } from "vitest";
import type { ValidationReport } from "./validation/record-validator.js";
import { transitionRecordLifecycle } from "./lifecycle-manager.js";

const passedReport: ValidationReport = {
  recordId: "synthetic-record-1",
  checks: [{ checkId: "record-schema", passed: true }],
};

describe("record lifecycle manager", () => {
  it("moves a passing generated record through validation to releasable", () => {
    const validated = transitionRecordLifecycle("generated", passedReport);
    expect(validated.state).toBe("validated");

    const releasable = transitionRecordLifecycle(validated.state, passedReport);
    expect(releasable.state).toBe("releasable");
  });

  it("quarantines failures and routes each check to pending human review", () => {
    const decision = transitionRecordLifecycle("generated", {
      recordId: "synthetic-record-2",
      checks: [
        { checkId: "record-schema", passed: true },
        { checkId: "synthetic-content", passed: false },
      ],
    });

    expect(decision.state).toBe("quarantined");
    expect(decision.findings).toEqual([
      {
        recordId: "synthetic-record-2",
        checkId: "synthetic-content",
        resultDetails: "Validation failed; human review is required.",
        reviewStatus: "pending",
      },
    ]);
  });

  it("requires correction before successful revalidation can release a quarantined record", () => {
    expect(transitionRecordLifecycle("quarantined", passedReport)).toMatchObject({
      state: "quarantined",
      blockedReason: "correction_required",
    });
    expect(transitionRecordLifecycle("quarantined", passedReport, true).state).toBe(
      "releasable",
    );
  });

  it("fails closed when no checks were performed", () => {
    expect(
      transitionRecordLifecycle("generated", {
        recordId: "synthetic-record-3",
        checks: [],
      }),
    ).toMatchObject({
      state: "quarantined",
      findings: [
        {
          checkId: "validation-required",
          reviewStatus: "pending",
        },
      ],
    });
  });
});
