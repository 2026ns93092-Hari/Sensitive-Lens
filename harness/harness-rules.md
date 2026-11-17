# Sensitive Lens Harness Rules

Feedforward rules for the coding agent. Apply these before changing code. The single source for code style, naming, TypeScript, API, and UI conventions is [style-guide.md](./style-guide.md); this file links to those sections rather than restating their contents. Feature behavior is governed by the [approved specification](../specs/001-sensitive-pattern-screening/spec.md), the [OpenAPI contract](../reference/openapi.yaml), and the [tool catalogue](../reference/tool-catalogue.md), subject to any later approved changes.

Rules are numbered R01 onward. Keep existing IDs stable; append new rules with the next unused ID and do not renumber or reuse retired IDs. Each rule cites the requirement it supports and its verifier.

## Rules

### Source of truth and conventions

- **R01 — Reuse the style guide.** For code style, file/type/symbol naming, TypeScript, API, and UI conventions, follow the linked style-guide sections: [general and naming/layout](./style-guide.md#1-general), [TypeScript](./style-guide.md#3-typescript), [formatting and tooling](./style-guide.md#4-formatting-and-tooling), [backend and API](./style-guide.md#5-backend-and-api), and [frontend and UI](./style-guide.md#7-frontend-and-ui). Do not copy or redefine those conventions here; update the style guide if a convention changes. **Supports:** style guide §§1–5, 7. **Verify:** S08.
- **R02 — Keep the API schema-led.** Validate every API request and response with zod, and keep the implementation and clients aligned with `reference/openapi.yaml`. Add or update contract tests whenever an API shape or behavior changes. **Supports:** style guide §§5.1, 5.5; spec FR-001–005, FR-013, FR-019. **Verify:** `npm run contract:check` and S01.

### Allowed and forbidden behavior

- **R03 — Keep credentials out of source and outputs.** Never hard-code, log, commit, or expose credentials or secrets. Read local credentials only from `backend/.env`; commit only placeholder values in `.env.example`. **Supports:** style guide §§5.4, 5.9, 9.1; constitution Principle 5. **Verify:** `npm run secrets:scan` and S04.
- **R04 — Respect the AI gate.** When `AI_ENABLED=false` (the default), make no model call and do not initialize or invoke a model adapter. In Part 1B, use only an approved adapter/configuration; tests must use mocks, and mock and live evidence must remain distinguishable. **Supports:** style guide §§5.10, 8.6; spec FR-019–020. **Verify:** S03.
- **R05 — Execute only locked specifications.** Reject identification and generation requests that reference a missing, draft, or otherwise non-executable specification. After lock, do not mutate its execution choices or silently substitute tools. **Supports:** style guide §5.7; spec FR-001–003. **Verify:** S02.
- **R06 — Enforce the record lifecycle and release boundary.** Use only the defined record states. Route every failed check to human review and quarantine; a review disposition alone must not release a failed record. Require correction and successful revalidation before release, and export only releasable records. **Supports:** style guide §§2.5, 5.8, 7.6; spec FR-009–013. **Verify:** S05.
- **R07 — Use synthetic data only.** Do not add real or personal data to source, fixtures, tests, generated demo records, evaluation labels, logs, screenshots, or sample API payloads. Keep evaluation examples separate from examples used to write detection rules. **Supports:** style guide §§1.5, 8.5, 7.7; spec FR-014, FR-017, SC-007. **Verify:** `npm run secrets:scan` and S04.
- **R08 — Represent capability limits honestly.** Return `unsupported` for a pattern without an identification route in the active increment; never turn that state into a negative/no-match. Do not calculate or claim accuracy for unsupported patterns. Abstentions, timeouts, unresolved predictions, and mismatches do not pass evaluation. **Supports:** style guide §§5.6, 8.3–8.4; spec FR-005, FR-015–016, FR-019. **Verify:** S06.
- **R09 — Follow the locked route and policy.** Read linkage requirements, action policies, pattern availability, and tool assignments from approved reference/specification data. Do not infer a positive from a lone attribute when the pattern requires linkage, and do not use an unapproved route or fallback. **Supports:** style guide §§5.7, 8.3–8.4; spec FR-004–007, FR-019; tool catalogue route matrix. **Verify:** S02 and S06.
- **R10 — Keep failures explicit and safe.** Surface validation, persistence, dependency, and export errors using the repository's typed error and response conventions. Do not swallow errors, report success-shaped fallbacks, or include secrets or record content in error messages. **Supports:** style guide §§3.6, 5.3–5.4, 9.1; spec FR-003, FR-013, FR-016. **Verify:** S01 and S08.

### Repository layout

- **R11 — Put files in their designated root folders.** `frontend/` contains the React/Vite user interface and its UI tests; `backend/` contains the Express API, domain modules, adapters, persistence, migrations, and backend tests; `reference/` contains source workbooks, tool catalogue, and canonical API contract; `harness/` contains agent feedforward rules and shared style guidance; `prompts/` contains versioned Part 1B prompt templates only; `data/` contains local database, staging, and generated JSONL output and is git-ignored. Do not add extra application workspaces or place credentials/data artifacts in source-control folders. **Supports:** style guide §§1.1–1.2, 2.6; plan Project Structure; spec FR-014. **Verify:** S08 and S04.
- **R12 — Preserve names and test placement.** Use the file, folder, and test naming and placement rules in [style-guide.md §2](./style-guide.md#2-naming-and-layout); do not introduce a competing convention here. **Supports:** style guide §§2.1–2.7. **Verify:** `npm run lint` and S08.
- **R13 — Keep prompts and data non-secret and scoped.** Prompt files are templates for approved Part 1B adapter use, not a place for credentials, real records, or user-specific secrets. Runtime data and generated files belong under ignored `data/`, never as committed fixtures unless synthetic and deliberately required by tests. **Supports:** style guide §§1.5, 2.6, 5.9–5.10; spec FR-014, FR-019–020. **Verify:** `npm run secrets:scan` and S04.
- **R14 — Migrate persistence changes.** Make database schema changes through versioned migrations; do not edit an existing database manually or hold a database transaction open across a model call. **Supports:** style guide §§6.1, 6.4–6.5; constitution Principle 8. **Verify:** `npm run db:check` and S07.

### Tests, traceability, and completion

- **R15 — Test every requirement.** Maintain a trace from every applicable functional requirement to at least one automated test. Use the approved test stack and keep tests beside code as specified by [style-guide.md §8](./style-guide.md#8-testing). **Supports:** style guide §§2.7, 8.1–8.3; constitution Principle 6; spec SC-008. **Verify:** `npm run check` and S09.
- **R16 — Update directly affected documentation.** When behavior, API, configuration, or operational steps change, update the corresponding specification, contract, harness guidance, or quickstart documentation in the same change. **Supports:** style guide §10.2; plan API and Quickstart; spec SC-008. **Verify:** `npm run docs:check` and S10.
- **R17 — Complete the quality gates before marking work done.** Require `npm run check` to pass. If the API or schemas changed, require `npm run contract:check`; if credentials, dependencies, configuration, or tracked files changed, run `npm run secrets:scan`; if database schema or persistence changed, run `npm run db:check`. Confirm requirement-to-test traceability and update documentation as required by R15–R16. **Supports:** style guide §10.2; constitution Principles 5–6 and 8; spec SC-008. **Verify:** the named scripts and S09–S10.
- **R19 — Preserve safe Part 1A check evidence.** Capture only registered synthetic checks and reviewed output; retain the failure, explicitly supplied issue and fix, and each rerun in separate records. Label simulations, reject unknown output, and do not claim the harness repaired an issue or that a targeted check certifies all of S02. **Supports:** [Part 1A evidence specification](../specs/003-part1a-harness-evidence/spec.md) FR-001–013. **Verify:** S16.
- **R20 — Run the Part 1A security static-analysis gate.** Scan backend, frontend and repository-owned harness scripts with the configured security rules; do not hide findings to obtain a pass. Review findings and scanner errors, apply justified corrections or explicitly reviewed exceptions, and rerun before claiming the gate passed. This does not replace secret scanning or human security review. **Supports:** [Part 1A SAST addendum](../specs/001-sensitive-pattern-screening/sast-addendum.md); constitution Principle 5. **Verify:** S17.

## Verification Sensors

Sensors are verification expectations for the repository's planned scripts and test suite. Where a named script has not yet been implemented, add it as part of the task that introduces its behavior; do not report the sensor as passing merely because the script is listed here.

- **S01 — API schema/contract parity:** `npm run contract:check` validates OpenAPI and compares request/response schemas and operation behavior with backend zod schemas.
- **S02 — Specification lock and tool assignment:** Vitest coverage, run by `npm run check`, proves draft/missing specifications cannot execute, locked choices are immutable, and assignments are not substituted.
- **S03 — AI gate and adapter boundary:** Vitest coverage, run by `npm run check`, proves no adapter initialization/call with AI disabled and approved adapter-only use when Part 1B is enabled; tests use mocks.
- **S04 — Secret and synthetic-data safety:** `npm run secrets:scan` checks tracked content for secrets; Vitest checks fixtures, sample payloads, and logs for real/personal data and verifies `data/` outputs are ignored.
- **S05 — Lifecycle and export safety:** Vitest coverage, run by `npm run check`, proves failed checks route to review, review alone cannot release, correction plus revalidation is required, and exports contain only releasable records.
- **S06 — Route, unsupported, and evaluation correctness:** Vitest coverage, run by `npm run check`, verifies per-increment route matrices, explicit unsupported outcomes, no accuracy claim for unsupported patterns, and failure treatment for abstentions/timeouts/unresolved results.
- **S07 — Database integrity and migration discipline:** `npm run db:check` verifies migration/schema state and SQLite integrity; Vitest covers state transitions, WAL configuration, and restart manifest reconciliation.
- **S08 — Repository/style conformance:** `npm run lint` plus review against the linked style-guide sections and the allowed folder map in R11.
- **S09 — Requirement-to-test traceability:** review the requirement/test mapping and confirm `npm run check` executes the mapped Vitest tests.
- **S10 — Documentation completeness:** review the change diff to confirm relevant contract, quickstart, harness, and user-facing documentation are updated.
- **R18 — Harness Log Schema and Evidence Generation.
- **Rule:** The automated harness script (`.harness/eval-pipeline.ts`) or coding agent must record evaluation outcomes directly into `evidence/harness-log.md` using the exact structure below. Do not omit failed case traces or modify recorded scores.
- **Supports:** Assignment 1 §4.10, style guide §10.3.
- **Verify:** S10 (Documentation/Evidence Check).

#### Required `harness-log.md` Template:
# Part 1B Harness Log & Evaluation Evidence

## 1. Environment & Model Configuration
- **Application:** Sensitive Lens (Part 1B - Bounded AI Module)
- **Target Pattern:** HC-025 (Patient Diagnosis / Clinical Finding)
- **Model Adapter:** Bounded Mock Adapter (`src/mock-adapter.ts`)
- **Evaluation Threshold:** Score >= 90% (14 / 15 cases passing across 3 layers)

## 2. Initial Harness Execution (Initial Generation)
- **Execution Date:** [YYYY-MM-DD]
- **Command:** `npm run eval`
- **Result:** FAIL (Aggregate Score: [X]% - [N]/15 passed)
- **Failure Details:**
  - Case `[ID]`: Failed Layer [1/2/3] ([Reason])

## 3. Repair & Self-Healing Cycle
- **Evidence Fed Back to Agent:** [Summary of failed JSON/log output]
- **Changes Applied:** [Fixes applied to prompt contract / mock adapter parser]

## 4. Final Harness Re-Execution (Final Generation)
- **Command:** `npm run eval`
- **Result:** PASS (Aggregate Score: 100% - 15/15 passed)
- **Evidence Output:** `Part-1B/evidence/final-generation/eval-results.json`

## 5. Human Acceptance Decision
- **Decision:** ACCEPT / REJECT
- **Reviewer Note:** [Human verification text]