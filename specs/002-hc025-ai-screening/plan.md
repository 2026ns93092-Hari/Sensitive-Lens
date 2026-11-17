# Implementation Plan: HC-025 Part 1B Evaluation Package

**Branch**: `002-hc025-ai-screening` | **Date**: 2026-11-11 | **Spec**: [spec.md](./spec.md)

**Input**: User-confirmed evaluation-only scope: a separate `Part-1B/` package implementing the local HC-025 mock adapter and 15-case evaluation pipeline.

## Summary

Add a separate, local-only Part 1B evaluation package for HC-025. A mock adapter returns schema-shaped synthetic screening outcomes with variable reasoning text; a single three-layer harness evaluates schema, deterministic invariants, and semantic/ground-truth expectations across 15 synthetic cases. Link the package to the requested Part 1A modules without changing Part 1A execution or enabling external model calls. This increment is an offline evaluation prototype only: it does not add product UI/API screening, an approval/lock workflow, an application review queue, or persistence/export of screening results. Those product capabilities are explicitly deferred. The evaluation demonstrates mock integration and guardrails, not real-model accuracy or clinical efficacy.

## Technical Context

**Language/Version**: TypeScript, strict mode; Node.js >= 22, matching the repository.

**Primary Dependencies**: Zod for the required output schema and evaluation validation; Vitest for Part 1B tests, matching the repository's only permitted test runner; TypeScript execution through the repository's existing tooling; `@sensitive-lens/backend` linked locally to expose only the shared Part 1A modules needed by the demo.

**Storage**: `Part-1B/evals/dataset.json` is the versioned, synthetic evaluation input. Initial and final run evidence is written to the two requested JSON files. The evaluation package does not read or write the Part 1A SQLite database.

**Testing**: Part 1B `npm test` runs Vitest against tests in `src/` and `.harness/`; `npm run eval` runs the 15-case harness; Part 1B `npm run check` runs lint, strict typecheck, Vitest tests, and eval. Existing root `npm run check` remains a separate required regression gate for Part 1A.

**Target Platform**: Local Windows/macOS/Linux development environment with Node.js >= 22; no external model provider or credential required.

**Project Type**: Standalone evaluation/demo package under `Part-1B/`, in the existing repository. It is not added as a third npm workspace; the root remains the two-workspace `frontend`/`backend` application.

**Performance Goals**: Each mock request completes within 5,000 ms; the complete 15-case local evaluation completes within 30 seconds.

**Constraints**: `AI_ENABLED=true` and `USE_MOCK_AI=true` are both required by the harness to run the mock path; these flags do not enable a product screening route. Part 1A remains AI-off and behaviorally unchanged. Only HC-025 is supported by the mock adapter. Other Part 1B patterns return explicit `unsupported` from separate harness route assertions. Positive HC-025 results require confidence >= 0.85, linkage, and the exact `Mask` policy. Timeouts and malformed mock outputs are not-passed evaluation outcomes and produce a human-review-required report finding; no actual review queue is created. Only synthetic case content is permitted. No external provider, credential, or network call is part of this package.

**Scale/Scope**: One pattern, 15 evaluation cases, and two evidence snapshots. No application UI, production API route, specification approval/lock flow, application persistence/export, live adapter, prompt library, image handling, or general Part 1B route coverage is added in this increment. Screening/approval product flows in the original broad Part 1B specification are deferred.

## Constitution Check

| Principle | Gate | Plan |
|---|---|---|
| Specification-first execution | Pass with scope deferral | This plan covers only the user-confirmed evaluation package. Product approval/lock and screening execution are explicitly deferred and cannot be invoked by this package. |
| Phased AI delivery | Pass | Mock mode is explicit and separately labeled; it makes no external model call. Part 1A retains its default AI-off behavior. |
| Honest results | Pass | Unsupported patterns are explicit; timeouts and malformed outputs are not passed. Evaluation is labeled mock-only and not represented as real-model accuracy. |
| Governed data and release control | Pass | Dataset, adapter inputs, and evidence are synthetic. This evaluation-only scope does not create governed application records or export them. |
| Security at the boundary | Pass | No provider credentials or external service are used. Dataset and adapter output are schema-validated. |
| Verifiable quality and accessibility | Pass | One harness reports each case and score; root and Part 1B checks run independently. No UI is in this increment. |
| Consistent engineering | Pass with boundary | The existing root retains exactly two npm workspaces. `Part-1B/` is a separately invoked package, not an additional workspace, and uses kebab-case paths except for the user-required `.harness/` directory. |
| Reliable persistence and export | Pass with deferral | The requested Part 1A modules are linked and import-checked; evaluation does not create application state or exercise lifecycle/export operations. Product integration is deferred. |
| Contract-driven stack | Pass | This evaluation-only package exposes no new application API; its CLI and JSON result shape are documented as an internal contract. |

**Gate result (before research)**: PASS WITH EXPLICIT DEFERRALS. The user selected the seven-task evaluation-only scope. Deferred product workflows are not treated as implemented or accepted by the evaluation package.

## Project Structure

### Documentation (this feature)

```text
specs/002-hc025-ai-screening/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── README.md
└── tasks.md                 # generated by /speckit-tasks
```

### Source Code (repository root)

```text
Part-1B/
├── package.json
├── evals/
│   └── dataset.json
├── src/
│   └── mock-adapter.ts
├── .harness/
│   └── eval-pipeline.ts
└── evidence/
    ├── initial-generation/
    │   └── eval-results.json
    ├── final-generation/
    │   └── eval-results.json
    └── harness-log.md

backend/
├── package.json              # narrow package exports for shared Part 1A modules
└── src/
    ├── db/
    ├── modules/generation/lifecycle-manager.ts
    └── modules/export/
```

**Structure Decision**: Keep Part 1B at the requested `Part-1B/` path but outside the root's npm `workspaces` array. Use a local `file:../backend` dependency and narrow backend package exports for the SQLite connection, lifecycle manager, and export service. Build the backend before Part 1B evaluation so imports resolve to the existing compiled Part 1A code. Do not copy these modules or introduce a second implementation. In this evaluation-only increment, verify the package can import the modules but do not invoke persistence/lifecycle/export operations or write application records. Only evaluation evidence and the package's own outputs belong under `Part-1B/evidence/`; runtime application records remain under ignored root `data/`.

## Architecture and Evaluation Flow

1. The harness loads and validates the 15-case JSON dataset.
2. The harness routes the 15 HC-025 evaluation cases to the local mock adapter. Separate, non-scored route assertions produce `unsupported` for each other in-scope Part 1B pattern without calling the adapter.
3. The mock adapter requires `AI_ENABLED=true` and `USE_MOCK_AI=true`, emits only synthetic HC-025 results, varies reasoning text across configured variations, and never performs network I/O.
4. The harness applies one score per dataset case across three sequential layers:
   - **Layer 1 — Schema**: Zod validates the required model-result object and rejects malformed shapes.
   - **Layer 2 — Properties/invariants**: enforce supported-pattern routing, HC-025 `Mask` policy, and confidence >= 0.85 plus `linkageFound=true` for a positive. Expected guardrail rejection and a human-review-required report marker count as correct handling for their cases.
   - **Layer 3 — Semantic quality**: compare the case's expected ground-truth outcome and required reasoning keywords. A case passes only when all applicable layers produce the expected handling.
5. Timeout (>5,000 ms), malformed mock response, or failed invariant produces a not-passed mock outcome and a human-review-required report finding; it is never converted into positive/negative success. No app-level human review workflow is included.
6. The harness writes a per-case report, layer outcomes, aggregate score, mode, timestamp, and run seed. Minimum acceptance is 14/15 cases (>=90%); the final calibration target is 15/15. The report states that this is a mock-pipeline result, not a real-model accuracy claim.
7. Initial evidence is captured before mock calibration changes; final evidence is captured after changes using the same dataset. The harness auto-generates/updates the harness log on each run with the model config, actual initial failure trace, repair details, and final score. Its human verdict field remains `PENDING` until a human reviewer records an actual verdict; automation must not manufacture an `ACCEPT` or overwrite a human verdict.

### Part 1A Reuse Boundary

Part 1B links and import-checks the existing SQLite connection, lifecycle transition helper, and releasable-only export service through the local backend package, as requested. This evaluation-only increment does not execute state transitions, create an evaluation database, call the exporter, or alter the user's Part 1A database. Product-level use of shared persistence/lifecycle/export remains deferred. Part 1A routes, defaults, fixtures, and user behavior remain unchanged.

## Package Scripts

| Script | Purpose |
|---|---|
| `eval` | Build the linked backend if needed, then run `.harness/eval-pipeline.ts` against `evals/dataset.json`; accept `--phase initial` or `--phase final` for the evidence destination. |
| `lint` | Lint Part 1B TypeScript using the repository ESLint conventions. |
| `typecheck` | Strict-check Part 1B source and harness types. |
| `test` | Run the Part 1B `src/` and `.harness/` tests with Vitest using `Part-1B/vitest.config.ts`. |
| `check` | Run lint, typecheck, Vitest tests, then eval; exits non-zero if any stage fails. |

## Requirement-to-Component Traceability

| Requirement | Planned component and verification |
|---|---|
| FR-001, FR-002 | Package scope and HC-025-only mock invocation; tests confirm no product route/UI/approval flow or real model call. |
| FR-003 | Separate non-scored harness route assertions for each unsupported pattern. |
| FR-004, FR-005, FR-006 | Zod result schema and Layer 2 invariants in `.harness/eval-pipeline.ts`; adapter/harness tests. |
| FR-007, FR-010, FR-012 | Synthetic-only 15-case `evals/dataset.json`; secret/data scan and dataset-structure tests. |
| FR-008, FR-009 | Timeout and malformed adapter modes; per-case not-passed and human-review-required report markers. |
| FR-011, FR-013 | Per-case and aggregate evidence JSON; Layer 3 ground-truth and keyword checks, including explicit report markers. |
| FR-014 | Part 1A regression gate; no changes to its runtime behavior. |
| FR-015, FR-018 | Explicit mock flags, no-network adapter, mock evidence label; negative tests with flags disabled. Product-level lock enforcement is deferred. |
| FR-016 | Local backend package exports and import smoke checks only. Product use of SQLite, lifecycle, and export is deferred. |

## Constitution Check (Post-Design)

The design retains the required two root npm workspaces, synthetic-only fixtures, explicit local-mock gating, no-network behavior, strict schema/invariant/semantic checks, and Part 1A runtime isolation. The user's evaluation-only scope decision is documented in the feature specification; product approval/lock, screening, review workflow, and persistence/export use remain deferred. No unresolved design questions or constitution violations remain for this increment.

## Risks and Assumptions

| Risk/assumption | Mitigation |
|---|---|
| Existing root permits only frontend/backend npm workspaces, while the requested package has its own `package.json`. | Keep `Part-1B/` standalone and invoke its scripts explicitly; do not add it to root workspaces. |
| Part 1A's HC-025 reference policy is `Review`, while this evaluation requires strict `Mask`. | Treat `Mask` as a harness invariant from the feature contract; do not rewrite shared Part 1A reference seed data. Product locked-spec policy enforcement is deferred. |
| The request says confidence >=0.85 in Layer 2; applying that to negative results would conflict with the approved spec's positive threshold. | Enforce the threshold for positive findings; retain negative/unsupported output semantics per the feature spec and test them explicitly. |
| Tuning a mock against the same 15 cases can be mistaken for model validation. | Label results mock-only; disclose that the harness validates integration and guardrails, not independent predictive accuracy. Preserve initial and final evidence without claiming live-model performance. |
| Requested human `ACCEPT` could be mistaken for an automated test result. | Generate a human-review-ready log with verdict `PENDING`; only a human may enter `ACCEPT` after reviewing final evidence. |
| Random reasoning variation can make evidence hard to reproduce. | Record the variation seed and support fixed-seed replay; vary reasoning content without changing expected case outcomes. |
| A local file dependency to backend modules can break if package exports or build output paths drift. | Expose narrow package subpaths, build backend before evaluation, and include a link/import smoke check in Part 1B `check`. This does not constitute product-level reuse. |

## Complexity Tracking

No constitution violations are planned. The additional standalone package is required by the requested folder alignment and does not add a root workspace.
