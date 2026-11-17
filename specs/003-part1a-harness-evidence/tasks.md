---
description: "Implementation tasks for the Part 1A harness-evidence workflow"
---

# Tasks: Part 1A Harness Evidence

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [contract](./contracts/README.md), and [quickstart.md](./quickstart.md).

**Approval gate**: The user approved the specification, plan, and task list before implementation. Checklist marks and task generation alone do not constitute approval.

**Organization**: Setup and foundational work precede three story phases. Tests are required by the constitution and the feature specification. A harness check detects an issue; a developer or coding agent makes the fix; a rerun verifies only that check.

## Format

- `[P]` marks tasks that can run in parallel after their stated prerequisites, touch different files, and have no dependency on another unfinished parallel task.
- `[US1]`, `[US2]`, and `[US3]` identify the relevant user story. Requirements and success criteria refer to this feature's specification.
- Paths are repository-relative. No task changes Part 1B or normal application data.

## Phase 1: Setup

**Purpose**: Expose the opt-in workflow through the existing root tooling without a new workspace or test framework.

- [X] T001 Add the planned `harness:evidence` script using existing tooling in `package.json`; preserve all existing scripts and workspaces, keep the command opt-in, and do not install dependencies (FR-011, FR-012).

## Phase 2: Foundational

**Purpose**: Establish the curated safety boundary and a stable synthetic check for the later capture and review stories.

- [X] T002 Create the normal-passing test-only subject and its stable curated check in `scripts\harness-evidence-demo-subject.ts` and `scripts\harness-evidence-demo.test.ts`: the subject models a draft being rejected, can be deliberately changed to allow it for the walkthrough, is never imported by the application, and emits a fixed reviewed synthetic failure message; the unchanged test must fail in the intentionally broken state and pass after correction (FR-008, FR-011, FR-012).
- [X] T003 Define the curated registry and record validation in `scripts\harness-evidence.ts` for `s02-lock` and `simulation-lock`, with stable check ID, fixed selector, expected test identities, check-definition hash, simulation flag, exact reviewed synthetic diagnostics, and explicit approved issue/fix IDs including `simulated-draft-allowed` and `simulated-draft-rejected`; provide reviewed descriptions for supported non-simulated scenarios, reject unknown selectors and text without echoing them, and derive simulation status from the registry (FR-008-010).
- [X] T004 Implement the dedicated structured Vitest reporter in `scripts\harness-evidence-reporter.ts` and child-run integration in `scripts\harness-evidence.ts`: invoke only the installed Vitest runner and a fixed registry selector, capture stdout and stderr through bounded in-memory pipes, do not inherit, print, or write raw output, and report spawn errors, abnormal exit, interruption, overflow, and malformed or conflicting results explicitly without a success fallback (FR-001, FR-002, FR-010, FR-011).

**Checkpoint**: The curated registry and safe child execution are available; no unchecked or unexpected output is displayed or saved.

## Phase 3: User Story 1 - Capture a Failing Check (Priority: P1; MVP)

**Goal**: Preserve actual safe outcomes and diagnostics for selected Part 1A checks, including explicit incomplete and capture-error outcomes.

**Independent Test**: Run the curated synthetic check in its intentionally failing state, compare retained check identity, time, status and approved actual failure output with the observed run, and verify that a standalone passing run and a save failure are reported honestly.

### Tests for User Story 1

- [X] T005 [US1] Add focused Vitest tests in `scripts\harness-evidence.test.ts` for actual targeted pass/fail capture, a standalone pass without an invented failure, fixed selector and expected test identities, skip/zero-test detection, conflicting status/exit codes, interruption, spawn failure, output overflow, malformed results, and non-zero error reporting (FR-001, FR-002, FR-011; SC-001).
- [X] T006 [US1] Add focused safety and persistence tests in `scripts\harness-evidence.test.ts` for unknown or prohibited output never reaching disk or console, exact approved failure details matching the real run, exclusive creation, independent run IDs, no replacement of earlier evidence or app data, and explicit evidence-save failure (FR-003, FR-010, FR-012; SC-002, SC-006).

### Implementation for User Story 1

- [X] T007 [US1] Implement `capture` in `scripts\harness-evidence.ts` using the contract in `specs\003-part1a-harness-evidence\contracts\README.md`: accept a registered check ID only, distinguish `passed`, `failed`, and `incomplete`, require expected tests to run without skips and a consistent completed process result, and return a non-zero status for failure or incomplete capture (FR-001, FR-002, FR-011).
- [X] T008 [US1] Persist reviewed-safe run records exclusively under ignored `data\harness-evidence\` from `scripts\harness-evidence.ts`, with unique run ID, check ID and fixed selector, test identity, definition hash, start and completion times where available, outcome (`passed`, `failed`, `incomplete`), child exit status when available, approved actual failure output when available, and simulation flag; reject unrecognized diagnostics before display or storage and surface save errors explicitly (FR-001-003, FR-008, FR-010; SC-001, SC-006).
- [X] T009 [US1] Verify the existing `s02-lock` selector targets `backend\src\modules\specifications\specification-lock.test.ts` and the labelled `simulation-lock` selector targets `scripts\harness-evidence-demo.test.ts`; preserve standalone passes without inventing a failure and do not describe the targeted lock test as a pass for all of S02 in `scripts\harness-evidence.ts` (FR-001, FR-009, FR-011).

**Checkpoint**: US1 captures a safe actual result independently; it does not yet claim an issue is fixed.

## Phase 4: User Story 2 - Explain a Fix and Verify the Rerun (Priority: P1)

**Goal**: Link a developer- or agent-supplied issue and fix to the original failure and preserve a relevant rerun without overstating verification.

**Independent Test**: Given a captured failing run, record the truthful issue and fix, run the same check after the fix, and inspect both outcomes; repeat with a failed, interrupted, skipped, changed, or unrelated rerun and confirm no verified-fix claim.

### Tests for User Story 2

- [X] T010 [US2] Add focused Vitest tests in `scripts\harness-evidence.test.ts` for explicit issue/fix selection, missing or rejected descriptions, linkage to the original failure, retained repeated failures, passing rerun after the fix, unique immutable records, and simulation inheritance (FR-003-005, FR-008-010; SC-002, SC-004).
- [X] T011 [US2] Add focused verification tests in `scripts\harness-evidence.test.ts` proving a missing fix, rerun before the fix, different check, changed selector or check-definition hash, missing/extra/skipped expected tests, interrupted run, and failed or unsaved rerun cannot verify a fix; a genuine completed later pass of the unchanged check can verify only that check (FR-005, FR-006, FR-009; SC-003).

### Implementation for User Story 2

- [X] T012 [US2] Implement `record-fix` in `scripts\harness-evidence.ts`: exclusively create an issue/fix record with unique record ID, reference to an existing failed run, timestamp, explicitly selected reviewed synthetic issue and fix descriptions, simulation flag inherited from the check, and check ID; reject missing, unrecognized, unsafe, or mismatched inputs without echoing them (FR-004, FR-008-010).
- [X] T013 [US2] Extend `capture` in `scripts\harness-evidence.ts` to link each rerun to its original failed run, preserve each attempt separately, require the same registered check, fixed selector, definition hash, and expected test identities, and reject changed or unrelated checks without overwriting existing evidence (FR-003, FR-005, FR-006; SC-002, SC-003).
- [X] T014 [US2] Derive verification in `scripts\harness-evidence.ts` from a complete recorded issue/fix and a later completed, safely saved passing rerun of the unchanged check with every expected test executed; never infer a fix from a pass, accept an editable verified flag, or claim broader product correctness (FR-006, FR-009; SC-003).

**Checkpoint**: US2 independently demonstrates linked failure, supplied fix, and honest rerun status.

## Phase 5: User Story 3 - Review and Demonstrate Evidence Honestly (Priority: P2)

**Goal**: Provide a clear evidence summary and a labelled, repeatable demonstration without changing the app or fabricating history.

**Independent Test**: Open a complete simulated trail and identify the original failure, recorded fix, passing rerun, evidence references, and simulation label; open incomplete or standalone records and verify that no historical defect or human approval is implied.

### Tests for User Story 3

- [X] T015 [US3] Add focused Vitest tests in `scripts\harness-evidence.test.ts` for readable summaries, links to immutable records, incomplete and standalone outcomes, absence of invented human verdicts, immutable visible simulation labels, and rejection of unsafe stored content (FR-007-010; SC-004, SC-005, SC-006).
- [X] T016 [US3] Add an end-to-end synthetic demonstration test in `scripts\harness-evidence.test.ts` that uses the same unchanged check for a deliberately broken and corrected test-only subject and retains the actual failure and passing rerun; refuse to alter a subject that differs from its expected baseline and restore the exact original content in `finally`, without modifying production code, existing app data, or Part 1B evidence (FR-008, FR-011, FR-012; SC-001, SC-002, SC-004, SC-007).

### Implementation for User Story 3

- [X] T017 [US3] Implement `show` in `scripts\harness-evidence.ts` as a safe derived summary with original failure, approved issue/fix, each linked rerun, supporting evidence references, missing/incomplete information, and simulation status; reject unsafe or malformed records without displaying their content and never manufacture a human verdict (FR-007-010; SC-004, SC-005, SC-006).
- [X] T018 [US3] Complete the demonstration instructions in `specs\003-part1a-harness-evidence\quickstart.md` for intentionally breaking and correcting only `scripts\harness-evidence-demo-subject.ts`, recording the simulation issue/fix IDs, rerunning the unchanged check, restoring the normal passing subject, and explicitly identifying local ignored evidence and manual review (FR-008, FR-011-013; SC-004, SC-005).

**Checkpoint**: US3 exposes an honest evidence trail; a simulation is not presented as an actual historical defect.

## Phase 6: Polish and Cross-Cutting Concerns

**Purpose**: Connect the workflow to existing harness guidance and verify quality without changing app or Part 1B behavior.

- [X] T019 [P] Add the next unused feedforward rule in `harness\harness-rules.md` for curated, safe, append-only evidence and truthful issue/fix attribution; preserve all existing rule IDs including Part 1B R18 and reference the corresponding new sensor (FR-010, FR-013).
- [X] T020 [P] Add the next unused sensor in `harness\feedback-sensor.md`, including trigger, exact command, pass criteria, failure action, rule and feature requirement mapping, and the sensor-to-rule table entry; preserve S01-S15 and do not claim a targeted check certifies all of S02 (FR-010, FR-013).
- [X] T021 After T019 and T020, extend `scripts\harness-rules.test.ts` to verify the new stable rule/sensor references, available command, failure behavior, and requirement mapping without weakening existing checks (FR-013; SC-006).
- [X] T022 Update the feature trace and actual implementation instructions in `specs\003-part1a-harness-evidence\quickstart.md` and `specs\003-part1a-harness-evidence\contracts\README.md`; ensure every FR-001-013 maps to an actual automated test, all user-facing commands work, and local evidence sharing and limitations are clear (FR-001-013; SC-001-007).
- [X] T023 Run the focused Vitest tests for `scripts\harness-evidence.test.ts`, `scripts\harness-evidence-demo.test.ts`, and `scripts\harness-rules.test.ts`, then run `npm run check`, `npm run secrets:scan`, and `npm run docs:check`; record actual results in `specs\003-part1a-harness-evidence\quickstart.md` without claiming missing checks passed (FR-010-013; SC-006, SC-007).
- [X] T024 Verify unchanged Part 1A and Part 1B behavior using the applicable existing regression checks and inspect `Part-1B\` and application data for unintended changes; do not run the Part 1B evaluation if it would overwrite existing evidence, and record any validation limitation in `specs\003-part1a-harness-evidence\quickstart.md` (FR-012; SC-007).

## Dependencies and Execution Order

### Phase Dependencies

- Phase 1 begins only after the approval gate; Phase 2 depends on Phase 1 and blocks all story phases.
- US1 depends on the curated registry, safe reporter, and synthetic check from Phase 2.
- US2 depends on US1's captured failure and immutable run records.
- US3 depends on US1's capture and US2's fix/rerun linkage for its complete-trail demonstration.
- Polish depends on the corresponding completed story behavior; T021 depends on T019 and T020, and T022-T024 follow integration.

### User Story Dependencies

| Story | Priority | Dependency | Independent acceptance criterion |
|---|---|---|---|
| US1 - Capture | P1 | Foundation | A real curated failing run and its safe diagnostic are retained; passing, incomplete and save-error outcomes are honest. |
| US2 - Fix and rerun | P1 | US1 | The supplied fix and same-check rerun link to the original failure; only a qualifying later pass verifies that check. |
| US3 - Review and demo | P2 | US1 and US2 | A reviewer can follow the complete labelled simulated trail and identify missing or unverified information. |

### Parallel Opportunities

- After US3 and shared interfaces are stable, T019 and T020 can run in parallel because they edit different harness documents and reference the same newly reserved rule/sensor pair. Confirm the next unused IDs before either edit.
- The US1 safety test design and US2 verification test design may be researched independently, but T005, T006, T010, T011, T015, and T016 edit `scripts\harness-evidence.test.ts` and must be applied sequentially if they touch that same file.
- US3's demo subject and user-facing instructions can be reviewed independently, but implementation and the quickstart must be integrated after the capture and rerun contracts stabilize.
- No `[P]` marker is used on tasks that share an implementation or test file or depend on an incomplete task.

### Parallel Examples by Story

- **US1**: Independently review the `s02-lock` test identities in `backend\src\modules\specifications\specification-lock.test.ts` and the fixed synthetic diagnostics in `scripts\harness-evidence-demo.test.ts`; integrate both in the shared registry sequentially.
- **US2**: Independently review failure-to-rerun linkage requirements in `specs\003-part1a-harness-evidence\data-model.md` and unsafe-input requirements in `specs\003-part1a-harness-evidence\contracts\README.md`; implement their shared code and tests sequentially.
- **US3**: Independently review the summary acceptance criteria in `specs\003-part1a-harness-evidence\spec.md` and the walkthrough wording in `specs\003-part1a-harness-evidence\quickstart.md`; integrate after US2.

## Implementation Strategy

1. Obtain explicit approval, then complete setup and the fail-closed foundation.
2. Deliver US1 as the MVP; verify an actual curated check outcome and safe evidence capture before adding fix tracking.
3. Deliver US2, preserving the original failure and only verifying a later passing run of the unchanged relevant check.
4. Deliver US3 and walk through a clearly labelled simulation; restore the test-only subject afterward.
5. Update harness guidance and traceability, run the applicable checks, and report gaps rather than treating unexecuted tests as passed.

## Notes

- The simulation is deliberately introduced and is not evidence that a historical production defect existed.
- The workflow is opt-in and limited to reviewed synthetic checks and descriptions; unsupported output must fail closed rather than leak or be fabricated.
- `data\harness-evidence\` is ignored local evidence. Sharing or backup is manual and must remain synthetic-only.
- Keep the required `npm run check` gate; a targeted S02-related test alone does not establish full S02 compliance.
