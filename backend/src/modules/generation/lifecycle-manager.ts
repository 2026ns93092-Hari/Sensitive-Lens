import type {
  ValidationCheck,
  ValidationCheckId,
  ValidationReport,
} from "./validation/record-validator.js";

export type RecordLifecycleState =
  "generated" | "validated" | "quarantined" | "releasable";

export type PendingFinding = {
  recordId: string | null;
  checkId: ValidationCheckId;
  resultDetails: "Validation failed; human review is required.";
  reviewStatus: "pending";
};

export type LifecycleDecision = {
  state: RecordLifecycleState;
  checks: ValidationCheck[];
  findings: PendingFinding[];
  blockedReason?: "correction_required" | "validation_required";
};

export function transitionRecordLifecycle(
  currentState: RecordLifecycleState,
  report: ValidationReport,
  correctionRecorded = false,
): LifecycleDecision {
  const checks: ValidationCheck[] =
    report.checks.length > 0
      ? report.checks
      : [{ checkId: "validation-required", passed: false }];
  const failedChecks = checks.filter((check) => !check.passed);
  const findings = failedChecks.map((check) => ({
    recordId: report.recordId,
    checkId: check.checkId,
    resultDetails: "Validation failed; human review is required." as const,
    reviewStatus: "pending" as const,
  }));
  if (failedChecks.length > 0) {
    return { state: "quarantined", checks, findings };
  }

  if (currentState === "generated") {
    return { state: "validated", checks, findings };
  }
  if (currentState === "validated" || currentState === "releasable") {
    return { state: "releasable", checks, findings };
  }
  if (!correctionRecorded) {
    return {
      state: "quarantined",
      checks,
      findings,
      blockedReason: "correction_required",
    };
  }
  return { state: "releasable", checks, findings };
}
