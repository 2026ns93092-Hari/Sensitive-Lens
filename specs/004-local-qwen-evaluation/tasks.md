---
description: "Implementation tasks for local Qwen HC-025 CLI and evaluation"
---

# Tasks: Local Qwen HC-025 CLI and Evaluation

**Input**: [spec](./spec.md), [plan](./plan.md), [research](./research.md), [data model](./data-model.md), [contract](./contracts/README.md), [quickstart](./quickstart.md).

**Approval gate**: The user approved the spec, plan and tasks for implementation. A separate human review and freeze of the benchmark is required before the first scored model run. Never infer benchmark or execution-specification approval.

**Tests**: Required by the constitution and feature success criteria. Use Vitest and injected network responses for automated tests; real Qwen calls are explicit opt-in demonstrations.

## Phase 1: Setup

- [X] T001 Add an opt-in `local` CLI script in `Part-1B/package.json` using existing `tsx`; preserve existing mock scripts, workspace layout and dependencies (FR-012, FR-016).

## Phase 2: Foundational

- [X] T002 Draft a separate initial 15-case local-model benchmark in `Part-1B/evals/local-qwen-v1.json` with unique case IDs, version, synthetic input, expected handling, a shared synthetic-safe vocabulary plus case-specific additions, and independent semantic concept groups with synonym alternatives spanning normal, boundary, ambiguous, missing-information, malformed-input and adversarial cases; exclude mock `responseMode` instructions and do not claim human or SME review (FR-006, FR-007, FR-019, FR-021).
- [X] T003 Add benchmark and control-plane tests in `Part-1B/src/local-benchmark.test.ts` and `backend/src/modules/specifications/specification-lock.test.ts` for benchmark approval/hash, unknown/free-text rejection, three distinct approvals, explicit Part 1B HC-025 T09 assignment, unchanged Part 1A behavior and rejection of missing, draft, wrong-part or unapproved execution before a model call (FR-001, FR-006, FR-007, FR-017).
- [X] T004 Implement benchmark loading in `Part-1B/src/local-benchmark.ts` with a separate reviewer-approved exact-bytes SHA-256 approval record and no self-referential hash; narrowly extend `backend/src/modules/identification/tool-assignment.service.ts` and `backend/src/modules/specifications/` to enable explicitly approved Part 1B HC-025 T09 without weakening existing three-role lock or changing Part 1A behavior; enforce locked SQLite-backed spec, tool and policy verification before model execution (FR-001, FR-006, FR-007, FR-017, FR-018).
- [ ] T005 Request actual human review of `Part-1B/evals/local-qwen-v1.json` and its expected outcomes, shared/case-specific safe vocabularies and rubrics; record actual reviewer/date and separate hash only after approval. Create and lock a new HC-025 Part 1B specification using three actual distinct reviewers through `backend/src/modules/specifications/`; if either review is unavailable, block dependent model-run tasks (FR-007, FR-014, FR-017).

## Phase 3: User Story 1 - Curated CLI and Local Model (Priority: P1)

**Goal**: A user selects a reviewed synthetic case and sees a validated actual local-model response or explicit failure.

**Independent test**: Run one case with Qwen; verify actual output and identity, and prove an unavailable service or unknown input cannot trigger a mock fallback.

- [X] T006 [US1] Add focused adapter tests in `Part-1B/src/ollama-adapter.test.ts` for fixed loopback endpoint, approved model, bounded response, 60-second abort, unreachable service, missing model, malformed envelope/output and no mock fallback; use injected HTTP responses and do not send expected labels/rubrics to the model (FR-002, FR-005, FR-015).
- [X] T007 [US1] Implement the local adapter in `Part-1B/src/ollama-adapter.ts` using Node `fetch`, a fixed `http://127.0.0.1:11434` endpoint, default `qwen2.5:1.5b`, fixed task instruction, synthetic case input, bounded response and abortable 60-second timeout; surface distinct safe errors without echoing raw service failures (FR-002, FR-005, FR-015).
- [X] T008 [US1] Add CLI and result contract tests in `Part-1B/src/local-cli.test.ts` for list/run, locked spec verification before calls, unknown case and free-text rejection, strict fields, positive confidence >=0.85 and linkage, safe-vocabulary rejection without echo or storage, and no mock fallback (FR-001-004, FR-017, FR-019).
- [X] T009 [US1] Implement `list` and `run --spec <locked-id> --case <id>` in `Part-1B/src/local-cli.ts` against reviewed cases; require the locked SQLite Part 1B specification and approved HC-025 T09 before contacting Ollama; validate bounded safe output, strict schema and positive confidence/linkage, and fail closed without echoing unknown text (FR-001-005, FR-015, FR-017, FR-019).

## Phase 4: User Story 2 - Real-Model Evaluation (Priority: P1)

**Goal**: Score actual local-model outputs with three independent layers against the frozen benchmark.

**Independent test**: Run the frozen benchmark and verify every case, layer, error and denominator is visible; injected faults remain separate.

- [X] T010 [US2] Add focused evaluator tests in `Part-1B/.harness/local-evaluation.test.ts` for independent schema/invariant checks and per-case reviewed concept groups with accepted synonym/phrase alternatives; test correct paraphrases and incorrect rationale separately from shared/case-specific output safety, independently derived review markers, locked `Review` vs synthetic-only `Mask`, malformed response and timeout (FR-003, FR-004, FR-008, FR-018, FR-021).
- [X] T011 [US2] Add scoring and fault-injection tests in `Part-1B/.harness/local-evaluation.test.ts` for 13/15 fail, 14/15 pass, >15 cases requiring `ceil(0.9 * N)`, missing/errored cases retained in the denominator, interrupted runs not passed, and labelled injected faults excluded from the model score (FR-009, FR-010).
- [X] T012 [US2] Implement `Part-1B/.harness/local-evaluation.ts` using the selected case, actual model output and the separately frozen rubric; apply structural, invariant and semantic layers, independently derive review status, keep skipped layer reasons, never send benchmark answers to the model, and apply the exact FR-009 threshold and denominator (FR-006-010).
- [X] T013 [US2] Integrate `eval --spec <locked-id>` in `Part-1B/src/local-cli.ts` with pre-call locked T09 enforcement and three-layer evaluator; keep prior mock command, dataset, scoring and initial/final evidence untouched and distinguish actual model errors from injected fixtures (FR-008-012, FR-017).

## Phase 5: User Story 3 - Evidence and Human Review (Priority: P1)

**Goal**: Preserve actual outputs and honest failure-to-repair history without overwriting earlier reports or inventing human decisions.

**Independent test**: Persist two distinct safe runs, retain earlier files, and verify an interrupted or unsaved run cannot be claimed as retained success.

- [X] T014 [US3] Add report and safety tests in `Part-1B/.harness/local-evidence.test.ts` for unique exclusive creation, locked spec ID/policy and benchmark hash, preserved earlier reports, unknown or prohibited model text not displayed or persisted, incomplete runs, explicit write errors and pending human verdict (FR-011-015, FR-017-019).
- [X] T015 [US3] Implement unique non-overwriting report persistence in `Part-1B/.harness/local-evidence.ts` and integrate it with `Part-1B/src/local-cli.ts`; capture actual safe outputs/errors, three layers, model/configuration, timestamps, dataset version/hash, aggregate result and limitations; no saved-pass message if persistence fails (FR-011, FR-012, FR-015).
- [X] T016 [US3] Add `Part-1B/evidence/local-model/harness-log.md` with review-pending template, benchmark approval reference, instructions for linking actual failure/exact safe agent feedback/source change/same-gate unchanged-benchmark rerun only if observed, and a human-only ACCEPT/REJECT section with evidence references, rationale, risks, limitations and a further production control; do not overwrite existing mock reports or invent history (FR-013, FR-014).

## Phase 6: Polish and Validation

- [X] T017 Update executable usage, benchmark-review, evidence locations, limitations and requirement-to-test trace in `specs/004-local-qwen-evaluation/quickstart.md` and `specs/004-local-qwen-evaluation/contracts/README.md`; document local-only privacy and 60-second timeout (FR-015, FR-016).
- [X] T018 Run focused new Vitest tests, existing `npm test --prefix Part-1B`, root `npm run check`, `npm run secrets:scan` and `npm run docs:check`, plus applicable control-plane contract/database tests against temporary data; do not run `npm run check --prefix Part-1B` or its mock eval if it would overwrite reports; record actual results in `specs/004-local-qwen-evaluation/quickstart.md` (FR-012, FR-015, FR-017).
- [ ] T019 After T005 and actual implementation approval, run one real Qwen CLI example and the reviewed benchmark, save its unique real-model report under `Part-1B/evidence/local-model/`, trace at least one actual safe case output or error to all three layer outcomes, and record observed pass/fail without promising 14/15 or altering mock evidence (FR-002, FR-008, FR-009, FR-011, FR-021).
- [ ] T020 If T019 reveals a genuine failure, capture the exact safe feedback actually supplied to the coding agent and any actual corrective source change, rerun the same gate against the unchanged benchmark, and preserve both outcomes in `Part-1B/evidence/local-model/harness-log.md`; if no failure occurs, record that fact without manufacturing one (FR-013).
- [ ] T021 Ask the actual reviewer to inspect real results and enter a dated ACCEPT/REJECT with evidence references, rationale, limitations, residual risks and a further production control in `Part-1B/evidence/local-model/harness-log.md`; until then leave human acceptance pending and report the task blocked (FR-014).
- [X] T022 As implementation proceeds, preserve each newly generated feature component's safe first-generation source and a SHA-256 manifest under `Part-1B/evidence/local-model/initial-source/` before that component's first harness assessment and before any harness-driven correction; retain later changed versions or diffs without reconstructing missing history (FR-020).

## Dependencies and Execution Order

- T001 precedes foundational work. T002 precedes T003-T005; benchmark approval T005 is required before CLI/model demonstration or a scored run, but automated tests may use explicitly test-only fixtures.
- T022 starts before generating the implementation in T004 and continues as each component is first generated; capture its initial source before testing or correcting that component. T022 is a cross-cutting milestone, not a task to postpone until after T021.
- US1 follows the foundation; US2 consumes the adapter and validated case model from US1. US3 consumes US2 report outcomes. T015 must precede any retained evaluation run.
- T017-T018 follow implementation. T019 requires T005, T015 and completion of the applicable T022 snapshots. T020 follows T019 only if an actual failure occurs. T021 requires the reviewed results and a real human decision.
- T006 and T008 can be drafted independently after T004 because they affect different test files, but no `[P]` marker is used to avoid file conflicts during the sequential implementation workflow.

## Implementation Strategy

1. Obtain user approval, establish the separate benchmark and explicitly request benchmark review.
2. Deliver US1 as the CLI MVP with deterministic adapter tests.
3. Deliver US2 and US3, keeping actual Qwen evidence separate and preserving mock behavior.
4. Run automated gates. After benchmark approval, make an explicit real-model run and preserve actual outcomes.
5. Capture real failures and repairs only where they occur; stop for human acceptance.
