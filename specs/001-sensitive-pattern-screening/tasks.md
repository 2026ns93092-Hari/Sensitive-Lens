---
description: "Dependency-ordered implementation tasks for Sensitive Lens"
---

# Tasks: Sensitive Pattern Screening

**Input**: Design documents from `specs/001-sensitive-pattern-screening/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/README.md`, `quickstart.md`

**Organization**: Tasks are grouped by approved user story. Every task records supported requirements, exact files, tests to add, and gating sensors.

**Execution note**: Part 1A is delivered before Part 1B. Every Part 1B task is marked and remains disabled by default until the Part 1A checkpoint passes and an approved configuration is supplied. Every failed check routes to human review under `harness/feedback-sensor.md`.

## Format

Every task follows `- [ ] T### [P?] [US#?] Description (Req: ...; Files: ...; Tests: ...; Sensors: ...)`. `[P]` appears only where the work can proceed independently on different files. Setup, foundational, and polish tasks have no story label; user-story tasks always have one.

## Phase 1: Setup — Repository and Tooling

**Purpose**: Create the two-workspace project and install the agreed quality, security, and developer workflow foundations.

- [X] T001 Define root npm workspaces, `engines.node >=22`, and all agreed scripts (`dev`, `build`, `start`, `test`, `test:watch`, `lint`, `typecheck`, `check`, `db:migrate`, `db:seed`, `db:reset`, `db:check`, `contract:check`, `secrets:scan`) plus `docs:check` for S10 in `package.json` and `package-lock.json`; `check` must run lint, typecheck, and tests (Req: style guide §§1.1, 4.2, 4.4, 10.2; SC-008; Files: `package.json`, `package-lock.json`; Tests: `scripts/root-scripts.test.ts`; Sensors: S08, S10–S13).
- [X] T002 Create the `frontend` React/TypeScript/Vite and `backend` Node/Express/TypeScript workspace manifests with strict TypeScript configuration and required dependencies in `frontend/package.json`, `frontend/tsconfig.json`, `backend/package.json`, and `backend/tsconfig.json` (Req: style guide §§1.1, 3.1, 4.2, 7.1; Files: `frontend/package.json`, `frontend/tsconfig.json`, `backend/package.json`, `backend/tsconfig.json`; Tests: `frontend/src/config/workspace.test.tsx`, `backend/src/config/workspace.test.ts`; Sensors: S08, S11, S12).
- [X] T003 Configure ESLint, Prettier, Vitest, Supertest, and React Testing Library for the two workspaces and co-located tests in `eslint.config.js`, `.prettierrc.json`, `vitest.config.ts`, `frontend/vite.config.ts`, `backend/vitest.config.ts`, and `frontend/src/config/tooling.test.tsx` (Req: style guide §§2.7, 4.1, 8.1; Files: `eslint.config.js`, `.prettierrc.json`, `vitest.config.ts`, `frontend/vite.config.ts`, `backend/vitest.config.ts`; Tests: `frontend/src/config/tooling.test.tsx`, `backend/src/config/tooling.test.ts`; Sensors: S08, S11, S12).
- [X] T004 Add placeholder-only environment templates, ignore local data/secrets, and implement `npm run secrets:scan` in `backend/.env.example`, `.gitignore`, `scripts/secrets-scan.mjs`, and `scripts/secrets-scan.test.ts` (Req: style guide §§2.6, 5.9, 10.2; Files: `backend/.env.example`, `.gitignore`, `scripts/secrets-scan.mjs`; Tests: `scripts/secrets-scan.test.ts`; Sensors: S04).
- [ ] T005 Align `harness/style-guide.md`, `harness/harness-rules.md`, and `harness/feedback-sensor.md`; implement every named command sensor and behavior sensor as an npm script or Vitest test, preserving R01–R17/S01–S15 numbering and routing failures to human review (Req: harness R01–R17; Files: `harness/style-guide.md`, `harness/harness-rules.md`, `harness/feedback-sensor.md`, `package.json`, `scripts/`, `backend/src/`, `frontend/src/`; Tests: `scripts/harness-rules.test.ts`, and the sensor-specific tests named in S01–S15; Sensors: S01–S15).

## Phase 2: Foundational — Database, Contract, and App Bootstrap

**Purpose**: Complete shared blockers before user-story implementation.

- [X] T006 Implement versioned SQLite/WAL migrations for Execution Specification, Pattern Reference, Tool Assignment, Generation Run, Synthetic Record index, Finding, Review Disposition, Evaluation metadata, and Export Manifest, plus `db:migrate`, `db:reset`, and `db:check` command behavior in `backend/src/db/`, `backend/src/db/migrations/`, `scripts/db-migrate.mjs`, `scripts/db-reset.mjs`, and `scripts/db-check.mjs` (Req: data model entities; style guide §§6.1–6.5; Files: `backend/src/db/`, `backend/src/db/migrations/`, `scripts/db-migrate.mjs`, `scripts/db-reset.mjs`, `scripts/db-check.mjs`; Tests: `backend/src/db/database.test.ts`, `backend/src/db/migrations.test.ts`, `backend/src/db/db-check.test.ts`; Sensors: S07).
- [X] T007 Extract synthetic Pattern Reference seed records from `reference/Pattern library_samples.xlsx` with Pattern ID, Pattern Name, Definition, Linkage Requirement, Action Policy, Detection Approach, positive example, and negative example in `backend/src/db/seed/patterns.ts`; ensure `db:seed` inserts deterministic, versioned rows (Req: spec Pattern Catalogue; FR-004, FR-006–008, FR-019; Files: `backend/src/db/seed/patterns.ts`, `backend/src/db/seed/index.ts`; Tests: `backend/src/db/seed/patterns.test.ts`; Sensors: S04, S06, S07).
- [X] T008 Reconcile the seven-operation OpenAPI 3.0.0 contract and implement `npm run contract:check`, keeping zod schemas and OpenAPI behavior aligned in `reference/openapi.yaml`, `backend/src/contracts/`, and `scripts/contract-check.mjs` (Req: style guide §§5.1–5.5; API contracts; Files: `reference/openapi.yaml`, `backend/src/contracts/`, `scripts/contract-check.mjs`; Tests: `backend/src/contracts/openapi.test.ts`, `scripts/contract-check.test.ts`; Sensors: S01).
- [X] T009 Create the backend bootstrap with typed configuration, `AI_ENABLED=false` default, zod request/response validation middleware, Helmet, fixed-origin CORS, structured safe logging, and typed error responses in `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/config/`, and `backend/src/middleware/` (Req: style guide §§3.3, 3.6, 5.3–5.5, 5.9–5.10, 9.1–9.2; Files: `backend/src/app.ts`, `backend/src/server.ts`, `backend/src/config/`, `backend/src/middleware/`; Tests: `backend/src/app.test.ts`, `backend/src/middleware/request-validation.test.ts`, `backend/src/middleware/error-handler.test.ts`; Sensors: S01, S03, S04, S08, S15).
- [X] T010 Create the shared React/Vite shell, route structure, accessible page layout, typed API client base, and frontend test setup in `frontend/src/main.tsx`, `frontend/src/app.tsx`, `frontend/src/routes.tsx`, `frontend/src/components/`, and `frontend/src/services/api-client.ts` (Req: style guide §§7.1–7.4; Files: `frontend/src/main.tsx`, `frontend/src/app.tsx`, `frontend/src/routes.tsx`, `frontend/src/components/`, `frontend/src/services/api-client.ts`; Tests: `frontend/src/app.test.tsx`, `frontend/src/services/api-client.test.ts`; Sensors: S08, S11, S12).

## Phase 3: User Story 1 — Govern and Lock a Specification (Priority: P1)

**Goal**: Create drafts, collect required review/approval, and lock an immutable execution basis.

**Independent Test**: Create and review a draft, lock it, then verify an unlocked/missing specification cannot execute and a locked specification cannot be edited.

- [X] T011 [US1] Define zod schemas and typed Specification repository/service for draft, locked status, pattern selections, demo volumes, seed, and tool assignment snapshots in `backend/src/modules/specifications/specification.schema.ts`, `backend/src/modules/specifications/specification.repository.ts`, and `backend/src/modules/specifications/specification.service.ts` (Req: FR-001–003; Files: `backend/src/modules/specifications/specification.schema.ts`, `backend/src/modules/specifications/specification.repository.ts`, `backend/src/modules/specifications/specification.service.ts`; Tests: `backend/src/modules/specifications/specification.service.test.ts`; Sensors: S02, S07, S11).
- [X] T012 [US1] Implement draft create/read API behavior for `POST /specifications`, validating required `name`, `patterns`, `demoVolumes`, and `part`, in `backend/src/modules/specifications/specification.routes.ts` and `backend/src/contracts/specification.contract.ts` (Req: FR-001–002; Files: `backend/src/modules/specifications/specification.routes.ts`, `backend/src/contracts/specification.contract.ts`, `reference/openapi.yaml`; Tests: `backend/src/modules/specifications/specification.routes.test.ts`; Sensors: S01, S02, S12).
- [X] T013 [US1] Implement approval/review readiness and atomic specification lock; reject execution-choice edits after lock and require a new draft for changes in `backend/src/modules/specifications/specification.service.ts` and `backend/src/modules/specifications/specification.routes.ts` (Req: FR-002–003; Files: `backend/src/modules/specifications/specification.service.ts`, `backend/src/modules/specifications/specification.routes.ts`; Tests: `backend/src/modules/specifications/specification-lock.test.ts`; Sensors: S02, S07).
- [X] T014 [US1] Build the specification UI for draft creation, policy display, review checkpoints, and lock confirmation in `frontend/src/pages/specifications/`, `frontend/src/components/specifications/`, and `frontend/src/services/specification-api.ts` (Req: FR-001–003, SC-006; Files: `frontend/src/pages/specifications/`, `frontend/src/components/specifications/`, `frontend/src/services/specification-api.ts`; Tests: `frontend/src/pages/specifications/specification-page.test.tsx`; Sensors: S02, S08, S12).

**Checkpoint**: US1 independently passes S02 and S01; no later story may execute without a locked spec.

## Phase 4: User Story 2 — Identify Supported Patterns and Disclose Unsupported Ones (Priority: P1)

**Goal**: Identify HC-004/HC-009 deterministically in Part 1A and explicitly return `unsupported` for the other six; measure supported routes against independently reviewed held-out synthetic labels.

**Independent Test**: With a locked Part 1A spec, test all eight patterns, linkage positives/hard negatives, unsupported outcomes, held-out-label review, and per-pattern/route metrics.

- [X] T015 [US2] Implement workbook-sourced tool catalogue loading and locked assignment resolution for T01–T03; do not allow unapproved tool substitution in `backend/src/modules/identification/tool-catalogue.ts` and `backend/src/modules/identification/tool-assignment.service.ts` (Req: FR-004–007, FR-019; Files: `backend/src/modules/identification/tool-catalogue.ts`, `backend/src/modules/identification/tool-assignment.service.ts`; Tests: `backend/src/modules/identification/tool-assignment.test.ts`; Sensors: S02, S06).
- [ ] T016 [US2] Create 100 independently reviewed synthetic held-out examples per supported pattern/route (50 positive, 50 negative), including linkage and hard-negative cases; keep them separate from rule-authoring fixtures and the 65 demo records, and retain distinct author/reviewer approval metadata in `backend/src/modules/evaluation/fixtures/held-out/` (Req: FR-014–017; Files: `backend/src/modules/evaluation/fixtures/held-out/`, `backend/src/modules/evaluation/evaluation-label.schema.ts`, `backend/src/modules/evaluation/label-review.ts`; Tests: `backend/src/modules/evaluation/label-review.test.ts`; Sensors: S04, S06).
  - Deferred by user decision: an SME is unavailable. The task remains incomplete; the synthetic demonstration is not evidence of held-out accuracy or a waiver of SC-001.
- [X] T017 [US2] Implement deterministic T01 regex candidates, T02 rule-based NER, and T03 linkage evaluation for HC-004/HC-009, including required quasi-identifier and patient/member linkage semantics in `backend/src/modules/identification/tools/` (Req: FR-004, FR-006–007; Files: `backend/src/modules/identification/tools/regex-identifier.ts`, `backend/src/modules/identification/tools/rule-ner-identifier.ts`, `backend/src/modules/identification/tools/linkage-evaluator.ts`; Tests: matching `*.test.ts` files beside each tool; Sensors: S06, S12).
- [X] T018 [US2] Implement `POST /identify` Part 1A routing, zod input/output validation, supported result reasons, and explicit `unsupported` results for HC-015, HC-025, HC-046, HC-049, HC-058, and HC-059 in `backend/src/modules/identification/` and `reference/openapi.yaml` (Req: FR-004–007, FR-015; Files: `backend/src/modules/identification/identify.service.ts`, `backend/src/modules/identification/identify.routes.ts`, `backend/src/contracts/api-schemas.ts`, `reference/openapi.yaml`; Tests: `backend/src/modules/identification/identify.routes.test.ts`, `backend/src/modules/identification/unsupported-patterns.test.ts`; Sensors: S01, S06, S14, S15).
- [X] T019 [US2] Implement evaluation scoring and reporting for exact-set accuracy plus precision/recall per supported pattern and route; unsupported patterns carry no accuracy claim and abstentions/timeouts/unresolved predictions fail in `backend/src/modules/evaluation/` (Req: FR-015–017, SC-001; Files: `backend/src/modules/evaluation/metrics.ts`, `backend/src/modules/evaluation/evaluation.service.ts`; Tests: `backend/src/modules/evaluation/metrics.test.ts`, `backend/src/modules/evaluation/evaluation.service.test.ts`; Sensors: S06, S09).

**Checkpoint**: US2 independently passes S06/S14/S15; metrics are reported per supported pattern and route with no unsupported accuracy claim.

## Phase 5: User Story 3 — Generate and Validate Governed Synthetic Records (Priority: P1)

**Goal**: Generate exactly 65 deterministic synthetic records for the agreed per-pattern counts and apply validation/lifecycle rules.

**Independent Test**: Run generation from a locked, seeded Part 1A spec and verify all counts, HC-059 text-only representation, validation outcomes, and state counts.

- [X] T020 [US3] Implement deterministic T04 seeded-template generation for all eight patterns with stable synthetic IDs, positive/negative/hard cases, HC-059 text descriptions only in Part 1A, and exact counts (5 each HC-015/046/059; 10 each HC-004/009/025/049/058; total 65) in `backend/src/modules/generation/` (Req: FR-008, FR-018; Files: `backend/src/modules/generation/template-catalogue.ts`, `backend/src/modules/generation/seeded-template-generator.ts`; Tests: `backend/src/modules/generation/seeded-template-generator.test.ts`; Sensors: S04, S06, S12).
- [X] T021 [US3] Implement the asynchronous generation-run service and `POST /runs`/`GET /runs/{runId}` behavior, including requested/generated counts, per-state counts, queued/running/completed/failed status, and locked-spec enforcement in `backend/src/modules/runs/` and `backend/src/modules/generation/` (Req: FR-003, FR-008–009, FR-018; Files: `backend/src/modules/runs/run.service.ts`, `backend/src/modules/runs/run.repository.ts`, `backend/src/modules/runs/run.routes.ts`, `reference/openapi.yaml`; Tests: `backend/src/modules/runs/run.routes.test.ts`; Sensors: S01, S02, S07).
- [X] T022 [US3] Implement T05 record validation and lifecycle transitions `generated`, `validated`, `quarantined`, `releasable`; any failed check quarantines the record and routes a finding to human review in `backend/src/modules/generation/validation/` and `backend/src/modules/generation/lifecycle-manager.ts` (Req: FR-009–010; Files: `backend/src/modules/generation/validation/`, `backend/src/modules/generation/lifecycle-manager.ts`; Tests: `backend/src/modules/generation/lifecycle-manager.test.ts`, `backend/src/modules/generation/validation/record-validator.test.ts`; Sensors: S05, S07).
- [X] T023 [US3] Persist generated record indexes and append-only Finding records with check identifiers, safe synthetic-only details, and run/record relationships in `backend/src/modules/findings/` and `backend/src/db/migrations/` (Req: FR-010–011; Files: `backend/src/modules/findings/finding.repository.ts`, `backend/src/modules/findings/finding.schema.ts`, `backend/src/db/migrations/`; Tests: `backend/src/modules/findings/finding.repository.test.ts`; Sensors: S04, S05, S07).
- [X] T024 [US3] Build the run monitor screen for queued/running/completed/failed status, requested/generated totals, lifecycle counts, and human-review warning indicators in `frontend/src/pages/runs/` and `frontend/src/components/runs/` (Req: FR-008–010, SC-006; Files: `frontend/src/pages/runs/`, `frontend/src/components/runs/`, `frontend/src/services/run-api.ts`; Tests: `frontend/src/pages/runs/run-monitor-page.test.tsx`; Sensors: S05, S08, S12).

**Checkpoint**: US3 independently passes S05/S07; a seeded run has the exact 65-record distribution and failed records are quarantined.

## Phase 6: User Story 4 — Review Findings and Export Only Releasable Records (Priority: P1)

**Goal**: Record human review append-only, require correction and successful revalidation, and export only releasable JSONL records with a reconciled manifest.

**Independent Test**: Create a failed record, review/dispose it, prove it remains quarantined, correct and revalidate it, then verify exports include only releasable records and empty exports are explicit.

- [X] T025 [US4] Implement append-only Review Disposition persistence and correction/revalidation workflow; dispositions `accepted`, `rejected`, or `corrected` must never release a failed record on their own in `backend/src/modules/findings/review.service.ts` and `backend/src/modules/findings/review.repository.ts` (Req: FR-011–012; Files: `backend/src/modules/findings/review.service.ts`, `backend/src/modules/findings/review.repository.ts`; Tests: `backend/src/modules/findings/review.service.test.ts`; Sensors: S05, S07).
- [X] T026 [US4] Implement `POST /findings/{findingId}/disposition` with zod request/response contracts, reviewer attribution, append-only history, and explicit missing/conflicting finding errors in `backend/src/modules/findings/` and `reference/openapi.yaml` (Req: FR-011–012; Files: `backend/src/modules/findings/review.routes.ts`, `backend/src/modules/findings/review.schema.ts`, `reference/openapi.yaml`; Tests: `backend/src/modules/findings/review.routes.test.ts`; Sensors: S01, S05, S12).
- [X] T027 [US4] Implement T07 staged streaming export of releasable records only, explicit no-releasable outcome, record count and SHA-256 manifest generation in `backend/src/modules/export/` (Req: FR-013; Files: `backend/src/modules/export/export.service.ts`, `backend/src/modules/export/jsonl-writer.ts`, `backend/src/modules/export/manifest.ts`; Tests: `backend/src/modules/export/export.service.test.ts`, `backend/src/modules/export/jsonl-writer.test.ts`; Sensors: S05, S07).
- [X] T028 [US4] Implement T08 restart manifest reconciliation and `GET /runs/{runId}/export`, refusing non-releasable output and explicitly reporting count/hash mismatch in `backend/src/modules/export/` and `backend/src/modules/runs/` (Req: FR-013, SC-004; Files: `backend/src/modules/export/manifest-reconciler.ts`, `backend/src/modules/export/export.routes.ts`, `reference/openapi.yaml`; Tests: `backend/src/modules/export/manifest-reconciler.test.ts`, `backend/src/modules/export/export.routes.test.ts`; Sensors: S01, S05, S07).
- [X] T029 [US4] Build findings review and export screens showing failed checks, append-only dispositions, correction/revalidation status, releasable counts, manifest status, and empty-export outcomes in `frontend/src/pages/findings/`, `frontend/src/pages/exports/`, and `frontend/src/components/findings/` (Req: FR-010–013, SC-006; Files: `frontend/src/pages/findings/`, `frontend/src/pages/exports/`, `frontend/src/components/findings/`, `frontend/src/services/findings-api.ts`, `frontend/src/services/export-api.ts`; Tests: `frontend/src/pages/findings/findings-review-page.test.tsx`, `frontend/src/pages/exports/export-page.test.tsx`; Sensors: S05, S08, S12).

**Checkpoint**: US4 independently passes S05/S07; accepted/rejected/corrected review actions do not bypass correction and revalidation, and no failed record reaches export.

## Phase 7: User Story 5 — Approved Part 1B Identification (Priority: P2; DISABLED BY DEFAULT)

**Goal**: After Part 1A passes, add only approved bounded Part 1B model routes; preserve AI-off behavior by default and separate mock/live evidence. Keep Part 1B disabled until explicit approved configuration.

**Independent Test**: With default settings, observe zero model calls. With mocked, approved Part 1B settings, verify supported routes and HC-059 image input, budgets/timeouts, failure outcomes, and separated evidence.

- [ ] T030 [US5] **Part 1B — disabled by default:** implement the approved model adapter interface and fail-closed configuration with explicit enablement, required provider/credential references, per-request budget and timeout limits, and safe typed unavailable errors in `backend/src/adapters/part-1b-model/` and `backend/src/config/` (Req: FR-019–020; Files: `backend/src/adapters/part-1b-model/model-adapter.ts`, `backend/src/adapters/part-1b-model/model-identify-adapter.ts`, `backend/src/config/part-1b.schema.ts`; Tests: `backend/src/adapters/part-1b-model/model-adapter.test.ts`; Sensors: S03, S04, S15).
- [ ] T031 [US5] **Part 1B — disabled by default:** define versioned identify and generate prompt contracts with strict synthetic-only inputs, expected structured outputs, route-specific instructions, and explicit abstention handling in `prompts/identify/identify-v1.md`, `prompts/generate/generate-v1.md`, and `backend/src/adapters/part-1b-model/prompt-contract.ts` (Req: FR-019–020; Files: `prompts/identify/identify-v1.md`, `prompts/generate/generate-v1.md`, `backend/src/adapters/part-1b-model/prompt-contract.ts`; Tests: `backend/src/adapters/part-1b-model/prompt-contract.test.ts`; Sensors: S03, S04, S06, S10).
- [ ] T032 [US5] **Part 1B — disabled by default:** after T030, extend the existing `POST /identify` OpenAPI and zod contracts to accept one multipart image for HC-059 only under an approved locked Part 1B specification. Accept JPEG, PNG, or WebP up to 5 MiB; test invalid media type, oversize, wrong pattern/part, and locked-spec checks; reject before any adapter call and never persist or log image content. Update `reference/tool-catalogue.md` to resolve the route contradiction and dispatch only to the approved vision-capable adapter (Req: FR-019; Files: `reference/openapi.yaml`, `reference/tool-catalogue.md`, `backend/src/modules/identification/identify.schema.ts`, `backend/src/modules/identification/identify.service.ts`; Tests: `backend/src/modules/identification/identify-image.test.ts`; Sensors: S01, S03, S06, S14).
- [ ] T033 [US5] **Part 1B — disabled by default:** implement approved T09 identification and explicitly opt-in T10 generation adapter dispatch, with bounded retries/timeouts, abstention/unresolved results, and separate mock/live evidence records in `backend/src/modules/identification/`, `backend/src/modules/generation/`, and `backend/src/modules/evaluation/` (Req: FR-016, FR-019–020; Files: `backend/src/modules/identification/part-1b-identify.service.ts`, `backend/src/modules/generation/part-1b-generate.service.ts`, `backend/src/modules/evaluation/evidence.repository.ts`; Tests: `backend/src/modules/identification/part-1b-identify.test.ts`, `backend/src/modules/generation/part-1b-generate.test.ts`, `backend/src/modules/evaluation/evidence.repository.test.ts`; Sensors: S03, S06, S07, S15).
- [ ] T034 [US5] **Part 1B — disabled by default:** add 100 independently reviewed held-out synthetic examples per newly supported pattern/route (50 positive, 50 negative) and mocked route/evidence integration coverage for HC-015, HC-025, HC-046, HC-049, HC-058, and image-based HC-059; prove calls remain disabled without approval and mock tests never contact a live model in `backend/src/modules/identification/part-1b.integration.test.ts` and `backend/src/modules/evaluation/part-1b-evaluation.test.ts` (Req: FR-015–017, FR-019–020; Files: `backend/src/modules/identification/part-1b.integration.test.ts`, `backend/src/modules/evaluation/part-1b-evaluation.test.ts`; Tests: those same Vitest files using mock adapters and independently reviewed held-out fixtures; Sensors: S03, S04, S06, S14, S15).

**Checkpoint**: US5 remains off by default and cannot begin until US1–US4 and the Part 1A gate pass. Enable only after approved adapter, budget, timeout, and image limits are configured.

## Phase 8: Polish — Demo, Traceability, and Final Gates

**Purpose**: Prove the requested end-to-end flow, keep requirements/test coverage auditable, and run the final gates.

- [ ] T035 [P] Complete the runnable end-to-end demo guide and align docs to actual commands and outputs in `specs/001-sensitive-pattern-screening/quickstart.md` and `README.md`; verify draft-to-lock, all 65 records, unsupported results, review, revalidation, JSONL export, manifest reconciliation, and default-off Part 1B (Req: SC-002–007; Files: `specs/001-sensitive-pattern-screening/quickstart.md`, `README.md`; Tests: `backend/src/demo/end-to-end-demo.test.ts`, `frontend/src/demo/demo-walkthrough.test.tsx`; Sensors: S05, S06, S10, S13).
- [ ] T036 [P] Verify every functional requirement maps to at least one test, document requirement/test/sensor references, and identify deferred FR-021–022 without marking them implemented in `specs/001-sensitive-pattern-screening/requirement-test-matrix.md` (Req: all applicable FR-001–020 and SC-001–008; Files: `specs/001-sensitive-pattern-screening/requirement-test-matrix.md`; Tests: `scripts/requirement-test-matrix.test.ts`; Sensors: S09, S10).
- [ ] T037 Run the accessibility and responsive UI review for specification, run monitor, findings, and export screens; fix keyboard, focus, label, contrast, viewport, and business-language failures in `frontend/src/pages/`, `frontend/src/components/`, and `frontend/src/styles/` (Req: style guide §§7.3–7.5; SC-006; Files: `frontend/src/pages/`, `frontend/src/components/`, `frontend/src/styles/`; Tests: `frontend/src/accessibility/accessibility.test.tsx`; Sensors: S08, S12).
- [ ] T038 Run `npm run contract:check`, `npm run secrets:scan`, and `npm run db:check` after all API, security, and persistence work; fix any issues and capture verified outcomes in `specs/001-sensitive-pattern-screening/quickstart.md` (Req: FR-013–014, FR-019; SC-008; Files: `reference/openapi.yaml`, `.gitignore`, `specs/001-sensitive-pattern-screening/quickstart.md`; Tests: existing contract, secrets, and database checks; Sensors: S01, S04, S07, S10).
- [ ] T039 Run the final `npm run check` from repository root after all stories and fixes; confirm lint, strict typecheck, and the complete Vitest suite pass before closing any task or feature in `package.json` and `specs/001-sensitive-pattern-screening/requirement-test-matrix.md` (Req: style guide §§4.4, 10.2; SC-008; Files: `package.json`, `specs/001-sensitive-pattern-screening/requirement-test-matrix.md`; Tests: full Vitest suite; Sensors: S08, S09, S10, S11, S12, S13).

## Dependencies and Execution Order

### Phase Dependencies

- **Phase 1 Setup**: No dependencies; complete before feature implementation.
- **Phase 2 Foundational**: Depends on Setup; blocks all user stories.
- **US1**: Depends on the database, API contract, backend bootstrap, and frontend shell.
- **US2**: Depends on US1's locked Execution Specification and foundational Pattern Reference. Build held-out data before claiming accuracy.
- **US3**: Depends on US1's locked specification, the shared pattern/tool catalogue, and generator/validation foundations; follows identification in the requested delivery order.
- **US4**: Depends on US3's run, lifecycle, finding, and quarantine state.
- **US5 (Part 1B)**: Depends on US1–US4 and successful Part 1A gates. Remains disabled by default.
- **Phase 8 Polish**: Depends on the delivered scope; final `npm run check` is last.

### User Story Dependencies

| Story | Priority | Dependency | Independent acceptance criterion |
|---|---|---|---|
| US1 — Specification and lock | P1 / MVP | Foundational | Draft can be reviewed and locked; unlocked/missing specs cannot execute; locked choices are immutable. |
| US2 — Identification | P1 | US1 | HC-004/009 follow linkage rules; other six return `unsupported` in Part 1A; supported-pattern metrics use independently reviewed held-out labels. |
| US3 — Generation and validation | P1 | US1 and shared catalogue; scheduled after US2 | Locked seeded run yields exactly 65 records at agreed counts; failure quarantines and routes to review. |
| US4 — Review and export | P1 | US3 | Review alone does not release; correction/revalidation is required; export contains only releasable records and reconciles manifest. |
| US5 — Part 1B identification | P2 | US1–US4 and Part 1A gate | No model call by default; approved mocked Part 1B routes produce bounded, explicit outcomes and separated evidence. |

### Parallel Opportunities

- In Phase 1, T002 and T003 can proceed in parallel after T001 establishes the workspace layout; T004 can proceed independently. T005 depends on the existing harness documents but can proceed alongside package setup.
- In Phase 2, T006, T008, and T010 touch separate files and can proceed in parallel after workspace setup. T007 depends on the migration/seed interfaces in T006. T009 depends on the backend package and contract schemas.
- Within US1, zod/repository schema work can proceed alongside specification-page scaffolding; API lock behavior depends on schemas and persistence.
- Within US2, held-out fixture authoring/review, route tool implementation, and metrics implementation can be parallelized by separate owners once the data contract is agreed; integrate them before the story checkpoint.
- Within US3, generator templates and run-monitor UI can proceed in parallel; run orchestration depends on generator and persistence contracts; lifecycle follows the validation result shape.
- Within US4, disposition UI and exporter can proceed in parallel after API/data contracts are stable; manifest reconciliation depends on the exporter manifest schema.
- Part 1B prompt writing and adapter implementation may proceed in parallel only after Part 1A is accepted; image route integration depends on the finalized multipart contract and adapter interface.

### Parallel Execution Examples by User Story

These are only safe after each story's prerequisites and shared interfaces are agreed:

- **US1**: Draft form/schema work in T011/T014 can start in parallel; T012/T013 API behavior must integrate after the schema/repository contract is agreed.
- **US2**: Run T016 (held-out fixture authoring and independent review) alongside T017 (deterministic tool implementation); T018 route integration follows both; T019 metrics may start against the agreed evaluation record schema.
- **US3**: Run T020 (seeded templates) alongside T024 (run monitor UI scaffolding); T021 orchestration integrates the generator; T022/T023 then implement validation and findings persistence.
- **US4**: Run T025 (review disposition service) alongside T027 (staged exporter); T026 API and T028 reconciliation follow their respective service contracts; T029 UI can proceed against the stable response contracts.
- **US5 (Part 1B, disabled by default)**: After Part 1A passes, T030 (adapter boundary) can proceed alongside T031 (prompt contracts); T032 image contract and routing depends on T030; T033/T034 integrate and verify adapter behavior.

## Implementation Strategy

1. Complete Setup and Foundational phases, including every verification script/sensor.
2. Deliver **US1 as MVP** and validate the locked-spec boundary independently.
3. Deliver Part 1A sequentially: US2 identification, US3 generation/validation, then US4 review/export. Validate each checkpoint before continuing.
4. Treat the 65 seeded records as demo data, not held-out evaluation data. Do not claim accuracy until independent label review and metrics are complete.
5. Only after Part 1A gates pass, implement US5 Part 1B behind explicit approval and disabled-by-default configuration.
6. Finish the end-to-end walkthrough, traceability, security/database/contract checks, and final `npm run check`.

## Notes

- `[P]` tasks use disjoint files and have no dependency on incomplete tasks.
- Every story task includes requirement IDs, files, test paths, and S-number gates in its checklist description.
- A named script or sensor that has not yet been implemented is a blocking task, not a presumed pass.
- The approved spec states HC-059 identification is supported in Part 1B, while the initial tool catalogue marked it unsupported. T032 updates the catalogue and contract to the approved decision; image support is Part 1B only.
- The request calls the independent evaluation data source “B.13”; the current spec's matching requirement is FR-017. Use FR-017 as the source of truth unless an approved document defines a separate B.13.
