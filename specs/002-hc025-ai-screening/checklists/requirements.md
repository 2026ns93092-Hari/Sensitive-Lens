# Specification Quality Checklist: HC-025 Mock Evaluation

**Purpose**: Revalidate the specification after selecting the evaluation-only Part 1B scope  
**Updated**: 2026-11-11  
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] Focused on the user-approved value: demonstrate a bounded local HC-025 mock and evaluate it.
- [x] Separates mock evaluation from production screening, clinical decisions, and model-accuracy claims.
- [x] Includes the required HC-025 result schema and the 15-case dataset contract.
- [x] All mandatory specification sections are complete.

## Requirement Completeness

- [x] The evaluation-only scope is explicit; UI/API screening, approval/lock, application review, and persistence/export workflows are deferred.
- [x] The mock requires both `AI_ENABLED=true` and `USE_MOCK_AI=true`; no provider credentials or network calls are allowed.
- [x] Part 1A behavior and AI-off default are preserved.
- [x] Schema, confidence, linkage, `Mask`, timeout, malformed-output, synthetic-only, unsupported-route, and evaluation-layer requirements are testable.
- [x] Dataset categories total exactly 15: 5 normal diagnoses, 3 historical-vs-active, 3 ambiguous abbreviations, 2 missing linkage, and 2 malformed/guardrail cases.
- [x] The 90% threshold is measurable as at least 14 of 15 expected-handling outcomes.
- [x] Guardrail cases may pass the evaluation on correct rejection/reporting while the mock screening outcome remains not passed.
- [x] Human-review-required is a report marker only; no application review queue is implied.
- [x] Part 1A modules are linked/import-checked without claiming product-level persistence or export reuse.
- [x] Evidence requirements distinguish initial/final mock runs and reserve `ACCEPT`/`REJECT` for an actual human reviewer.

## Feature Readiness

- [x] Acceptance scenarios cover mock gating, HC-025 schema/invariants, unsupported patterns, guardrails, and evidence review.
- [x] Success criteria are measurable and do not claim clinical or live-model accuracy.
- [x] Deferred product requirements are called out so they cannot be mistaken for delivered scope.
- [x] T016 remains deferred; this evaluation set does not approve or validate Part 1A labels.

## Revalidation Result

**Pass for the evaluation-only plan.** This checklist confirms specification quality and scope alignment only; it does not mean the package is implemented, the evaluation has passed, or a human has accepted the evidence.
