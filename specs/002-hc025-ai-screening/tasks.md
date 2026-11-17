---
description: "Sequential implementation tasks for the HC-025 Part 1B evaluation package"
---

# Tasks: HC-025 Part 1B Evaluation Package

**Input**: Design documents in `specs/002-hc025-ai-screening/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, and `quickstart.md`

**Organization**: Tasks follow the user's requested seven-step sequence. All human-review decisions remain human-owned.

## Format

- Every task uses `- [ ] Tnnn [Story?]` checklist format and names the exact files it changes or generates.
- Tasks are deliberately sequential to preserve the requested initial-run, calibration, and final-evidence order.

## Phase 1: Setup

**Purpose**: Create the standalone Part 1B package boundary and link shared modules without adding a root npm workspace.

- [X] T001 Set up `Part-1B/package.json` with `eval`, `lint`, `typecheck`, `test` (`vitest run`), and `check` scripts, with `check` running lint, typecheck, test, then eval; add Vitest as a Part 1B development dependency, configure `Part-1B/vitest.config.ts` to discover tests in both `src/` and hidden `.harness/`, and add a local `file:../backend` dependency; add narrow package exports for the existing SQLite connection, lifecycle manager, and export service in `backend/package.json`, then build/import-check those exports without writing application state.

## Phase 2: Foundational Dataset

**Purpose**: Create the exact synthetic evaluation input consumed by the adapter and harness.

- [X] T002 Author and validate exactly 15 synthetic cases in `Part-1B/evals/dataset.json`: 5 normal diagnoses, 3 historical-versus-active cases, 3 ambiguous abbreviations, 2 missing-linkage cases, and 2 malformed-response or guardrail prompt-injection cases; keep unsupported-pattern route assertions outside the 15-case score.

## Phase 3: User Story 1 - Run the Bounded Local Mock Evaluation (Priority: P1)

**Goal**: Provide a locally gated HC-025 mock adapter with reproducible reasoning variation and explicit failure modes.

**Independent Test**: With both `AI_ENABLED=true` and `USE_MOCK_AI=true`, verify HC-025 results are schema-shaped, mock-labeled, and network-free; verify either missing/false flag prevents adapter execution.

- [X] T003 [US1] Implement `Part-1B/src/mock-adapter.ts` and `Part-1B/src/mock-adapter.test.ts` for normal HC-025 responses, seeded reasoning-text variation, low-confidence edge cases, and malformed-response modes; validate output fields and enforce both mock flags without external calls.

## Phase 4: User Story 2 - Verify Route and Screening Guardrails (Priority: P1)

**Goal**: Evaluate each dataset case through the three required layers and distinguish report-only review markers from valid mock classifications.

**Independent Test**: Run harness tests for schema rejection, positive confidence/linkage/`Mask` invariants, unsupported route checks, semantic/ground-truth matching, timeout handling, malformed outputs, and correct guardrail-case scoring.

- [X] T004 [US2] Implement `Part-1B/.harness/eval-pipeline.ts` and `Part-1B/.harness/eval-pipeline.test.ts` to run Layer 1 Zod schema validation, Layer 2 deterministic invariants (including `Mask`, positive confidence >= 0.85, and explicit `unsupported` for HC-015/046/049/058/059), and Layer 3 keyword/ground-truth checks; report >5,000 ms timeouts and malformed outputs as not-passed with a human-review-required marker, enforce >=14/15 acceptance, and write phase-specific JSON evidence plus the generated harness-log structure.

## Phase 5: User Story 3 - Review Synthetic Evaluation Evidence (Priority: P1)

**Goal**: Capture honest initial and final evaluation evidence and preserve a reviewer-owned verdict.

**Independent Test**: Confirm the initial and final JSON files each contain all 15 outcomes, layer results, score, mock mode, and seed; the harness log reflects actual calibration and leaves the human verdict pending until a reviewer enters it.

- [X] T005 [US3] Run the uncalibrated mock against `Part-1B/evals/dataset.json` using `npm run eval -- --phase initial` from `Part-1B/`; save the actual per-case failure trace and score in `Part-1B/evidence/initial-generation/eval-results.json`, confirming the expected initial result is below the acceptance threshold without fabricating evidence.
- [X] T006 [US3] Calibrate the mock behavior in `Part-1B/src/mock-adapter.ts`, rerun the same dataset using `npm run eval -- --phase final`, and save actual results to `Part-1B/evidence/final-generation/eval-results.json`; target 15/15 while requiring at least 14/15 for acceptance and retaining explicit mock-only labeling.

## Final Phase: Polish and Cross-Cutting Concerns

**Purpose**: Record evidence and run the complete repository validation without representing automation as human approval.

- [X] T007 Finalize `Part-1B/evidence/harness-log.md` from the actual initial/final evidence, documenting initial failures, repair actions, final score, and `Human verdict: PENDING`; do not enter `ACCEPT` or `REJECT` on behalf of a reviewer, then run Part 1B `npm run check` (lint, typecheck, Vitest test, eval) and root `npm run check`.

## Dependencies and Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 creates the standalone package and module links.
- **Foundational (Phase 2)**: T002 depends on T001 and supplies the fixed evaluation dataset.
- **User Story 1 (Phase 3)**: T003 depends on T001 and T002 for package setup and fixture-driven adapter verification.
- **User Story 2 (Phase 4)**: T004 depends on T002 and T003; the harness requires the dataset and adapter.
- **User Story 3 (Phase 5)**: T005 depends on T004; T006 depends on the initial evidence from T005.
- **Polish (Final Phase)**: T007 depends on both actual evidence runs, T005 and T006.

### User Story Dependencies

- **User Story 1 (P1)**: Starts after the foundational dataset and package setup; independently validates the mock adapter.
- **User Story 2 (P1)**: Depends on the adapter and dataset; independently validates the three-layer harness and route/guardrail outcomes.
- **User Story 3 (P1)**: Depends on a runnable harness; initial and final evidence are intentionally sequential.

### Parallel Opportunities

No tasks are marked `[P]`: the requested seven-step workflow is intentionally ordered, and each later stage consumes the preceding package, dataset, adapter, harness, or evidence output.

## Implementation Strategy

1. Complete T001–T002 to establish the isolated package and fixed synthetic dataset.
2. Complete T003 and validate the local mock adapter.
3. Complete T004 and verify the harness layers and guards before recording evidence.
4. Complete T005–T006 in order; preserve the real initial failure and final calibration results.
5. Complete T007 only after both evidence snapshots exist. Human acceptance must be recorded later by the actual reviewer.

**Suggested MVP**: User Story 1 (T001–T003) demonstrates the gated, variable-reasoning local mock. The complete requested evaluation MVP requires User Stories 2 and 3 as well; do not claim the 90% acceptance criterion until T006 passes.
