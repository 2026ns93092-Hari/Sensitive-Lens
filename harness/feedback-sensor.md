# Sensitive Lens Feedback Sensors

These sensors run after code is produced and before the change is accepted. Sensor IDs are stable: retain existing IDs, append new sensors with the next unused ID, and never reuse or renumber an ID.

Every failed sensor check is a blocking failure and must be routed to human review. The reviewer must inspect the failure output, decide the corrective action, and rerun the failed sensor and any dependent quality gates. A skipped, missing, or failing command is not a pass.

The source of truth for code conventions is [style-guide.md](./style-guide.md). Feedforward rules are in [harness-rules.md](./harness-rules.md). Requirement IDs below refer to the approved [feature specification](../specs/001-sensitive-pattern-screening/spec.md).

## Sensors

### S01 — API contract check

- **Trigger:** Any change to an API route, request/response schema, OpenAPI definition, error mapping, or API client.
- **Exact command:** `npm run contract:check`
- **Pass criteria:** OpenAPI 3.0.0 is valid; all seven operations, schemas, status codes, and implemented request/response behavior match; no unreviewed contract drift exists.
- **Action on failure:** Block the change and route the contract output to human review. Correct the contract or implementation, add/update contract tests, and rerun S01.
- **Supports:** R02; style guide §§5.1, 5.5; FR-001–005, FR-013, FR-019.

### S02 — Locked specification and route assignment

- **Trigger:** Changes to specification creation, locking, execution, or tool assignment.
- **Exact command:** `npm test`
- **Pass criteria:** Automated tests prove missing, draft, or otherwise non-executable specifications cannot run; locked execution choices remain immutable; the execution plane does not silently substitute tools.
- **Action on failure:** Block execution-related changes and route failing cases to human review. Fix state/assignment enforcement and rerun S02.
- **Supports:** R05, R09; style guide §5.7; FR-001–003, FR-019.

### S03 — AI-off and approved adapter boundary

- **Trigger:** Changes to AI configuration, adapter initialization, identification/generation routes, or Part 1A/Part 1B separation.
- **Exact command:** `npm test`
- **Pass criteria:** With `AI_ENABLED=false`, Part 1A performs no model call and does not initialize/invoke a model adapter. Part 1B calls only the approved adapter when explicitly enabled. Tests use mocks; mock and live evidence remain separately identifiable.
- **Action on failure:** Block the change, disable the unsafe path, and route the trace/test output to human review. Rerun S03 after correction.
- **Supports:** R04; style guide §§5.10, 8.6; FR-019–020.

### S04 — Secret and synthetic-data scan

- **Trigger:** Every change containing or modifying tracked files, dependencies, configuration, prompts, fixtures, logs, or sample data.
- **Exact command:** `npm run secrets:scan`
- **Pass criteria:** No credentials, secrets, real/personal data, or prohibited sensitive payloads are detected in tracked content. Runtime secrets remain outside source control; only placeholder `.env.example` values are committed; `data/` outputs remain ignored.
- **Action on failure:** Block the change, do not copy or repeat any exposed secret in review output, and route the finding to human review using a redacted report. Remove/rotate exposed credentials as appropriate, replace data with synthetic data, and rerun S04.
- **Supports:** R03, R07, R13, R17; style guide §§1.5, 5.4, 5.9, 7.7, 9.1; FR-014, FR-017, SC-007.

### S05 — Lifecycle and export safety

- **Trigger:** Changes to validation, record states, findings, human review, correction/revalidation, or export.
- **Exact command:** `npm test`
- **Pass criteria:** Tests prove every failed check routes to human review and quarantines the record; review disposition alone does not release it; correction plus successful revalidation is required; export contains only releasable records and reports the empty-export outcome.
- **Action on failure:** Block the change and route failing state transitions or export cases to human review. Correct lifecycle/export enforcement and rerun S05.
- **Supports:** R06; style guide §§2.5, 5.8, 7.6; FR-009–013, SC-003–004.

### S06 — Supported-pattern correctness and evaluation

- **Trigger:** Changes to pattern definitions, detection routes, linkage logic, evaluation labels, or result scoring.
- **Exact command:** `npm test`
- **Pass criteria:** Against independently reviewed held-out synthetic labels, report precision and recall separately for each pattern and route supported in the increment under test. Report exact-set accuracy per supported pattern and route; it must be strictly greater than 95% for acceptance. Abstentions, timeouts, unresolved predictions, and mismatches count as not passed. Exclude unsupported patterns from accuracy, precision, and recall claims.
- **Action on failure:** Block the route or release claim and route the per-pattern/per-route report and label disagreements to qualified human review. Do not mask a failed metric by aggregating across patterns/routes. Rerun S06 after fixes and label adjudication.
- **Supports:** R08, R09, R15; style guide §§5.6, 8.4–8.5; FR-004, FR-006–007, FR-015–017, FR-019–020; SC-001.

### S07 — Database integrity and recovery

- **Trigger:** Any database schema, migration, persistence, lifecycle-state storage, JSONL staging, manifest, or restart-recovery change.
- **Exact command:** `npm run db:check`
- **Pass criteria:** Migrations are applied and current; required schema and SQLite integrity checks pass; recovery reconciliation checks record count and hash against the manifest and reports mismatches explicitly.
- **Action on failure:** Block the change and route migration, integrity, or reconciliation diagnostics to human review. Do not repair by manually editing the database; fix migrations/recovery behavior and rerun S07.
- **Supports:** R14; style guide §§6.1–6.5; FR-009, FR-013; constitution Principle 8.

### S08 — Style-guide conformance

- **Trigger:** Every code change.
- **Exact command:** `npm run lint` and `npm run typecheck`
- **Pass criteria:** All style-guide rules that can be mechanically enforced pass, at minimum kebab-case file/folder naming (§2.1), PascalCase/camelCase/constant naming (§§2.2–2.3), strict TypeScript/no-`any` checks (§3.1), non-null assertion and undocumented `@ts-ignore` checks (§3.2), ES module/named-export checks (§3.5), configured Prettier/ESLint checks (§4.1), Node engine constraint (§4.2), Husky/lint-staged setup (§4.3), and test file naming/placement (§2.7). `npm run lint` and `npm run typecheck` must both pass. The human reviewer also completes the manual items listed below; passing commands alone do not prove manual items pass.
- **Action on failure:** Block the change and route diagnostics or unverified manual items to human review. Fix or explicitly resolve findings under repository policy, then rerun both commands and the applicable manual review.
- **Supports:** R01, R12, R17; style guide §§1–10; SC-008.

**Manual review items (not fully established by lint/typecheck alone):**

- **§1 General:** confirm one repository with exactly the `frontend` and `backend` workspaces (§1.1); modular-monolith ownership boundaries (§1.2); small, single-purpose functions and approximate function-length guidance (§1.3); absence of dead/commented-out code and valid requirement IDs on TODOs (§1.4); and synthetic-only code, fixtures, tests, and logs (§1.5).
- **§2 Naming and layout:** confirm pattern IDs preserve the workbook format (§2.4); verify test files are co-located and named `*.test.ts`/`*.test.tsx` (§2.7) if the configured linter does not enforce this.
- **§3 TypeScript:** confirm external inputs are actually validated with zod and inferred types are used (§3.3); confirm type/interface choices and explicit exported types (§3.4); verify typed error classes are used and errors are not silently swallowed (§3.6).
- **§4 Formatting and tooling:** verify Prettier/ESLint configuration does not conflict (§4.1), Node >= 22 is actually selected and enforced (§4.2), and Husky/lint-staged runs on pre-commit (§4.3).
- **§5 Backend/API:** verify the implemented route set and response semantics (§§5.2–5.3); ensure errors do not leak stack traces, secrets, or record content (§5.4); verify unsupported results are honest (§5.6), execution is locked-spec-only with no tool substitution (§5.7), only releasable records export (§5.8), Helmet and fixed CORS are configured (§5.9), and AI gating/approved adapter behavior is correct (§5.10).
- **§6 Persistence:** verify SQLite WAL mode and source-of-truth behavior (§6.1), append-only findings (§6.2), streaming JSONL plus restart count/hash reconciliation (§6.3), no database transaction across a model call (§6.4), and migration-only schema changes (§6.5).
- **§7 Frontend/UI:** verify required screens and React patterns (§§7.1–7.2), WCAG 2.2 AA practices including keyboard access/focus/labels/contrast (§7.3), responsive layouts (§7.4), business-facing language without internal mechanics (§7.5), human-review visibility and release safeguards (§7.6), and synthetic-only labelled demo data (§7.7).
- **§8 Testing:** confirm Vitest is the only test tool and Supertest/React Testing Library are used for their respective surfaces (§8.1); every requirement traces to a test (§8.2); unsupported tests exist for all patterns (§8.3); accuracy is reported per supported pattern/route (§8.4); evaluation records are separate from rule-authoring data (§8.5); and automated tests never call a live model (§8.6).
- **§9 Logging and errors:** verify structured logs exclude secrets and record content and log identifiers/states/counts instead (§§9.1–9.2).
- **§10 Commits/review:** verify commit messages reference requirement/task IDs where applicable (§10.1) and the definition-of-done gates are observed (§10.2).

### S09 — Requirement-to-test traceability

- **Trigger:** Every feature change and before a task or feature is marked complete.
- **Exact command:** `npm test`
- **Pass criteria:** The current requirement-to-test trace lists at least one automated test for every applicable functional requirement, and the reported test suite includes those tests.
- **Action on failure:** Block completion and route the missing trace/test to human review. Add the test and mapping, then rerun S09.
- **Supports:** R15, R17; style guide §8.2; constitution Principle 6; SC-008.

### S10 — Documentation completeness

- **Trigger:** Any behavior, API, configuration, persistence, test workflow, or operational change that affects documentation.
- **Exact command:** `npm run docs:check`
- **Pass criteria:** `docs:check` reports no documentation-diff whitespace errors, and human review confirms the directly affected spec, contract, harness guidance, quickstart, or user-facing documentation is updated.
- **Action on failure:** Block completion and route missing or inconsistent documentation to human review. Update the documentation and rerun S10.
- **Supports:** R16; style guide §10.2; SC-008.

### S11 — Type-check command

- **Trigger:** Every TypeScript change and before completion.
- **Exact command:** `npm run typecheck`
- **Pass criteria:** All workspace TypeScript projects pass strict type checking with no new diagnostics.
- **Action on failure:** Block the change and route diagnostics to human review. Correct the types and rerun S11.
- **Supports:** R01, R12, R17; style guide §§3.1–3.2, 4.4; SC-008.

### S12 — Unit and API test command

- **Trigger:** Every code change and before completion.
- **Exact command:** `npm test`
- **Pass criteria:** The complete Vitest unit, API, integration, and UI test suite exits successfully, including tests for the changed requirements.
- **Action on failure:** Block the change and route the failing test output to human review. Do not suppress or skip a failing test to obtain a pass; correct the behavior/test and rerun S12.
- **Supports:** R15, R17; style guide §§8.1–8.3, 10.2; SC-008.

### S13 — Combined quality gate

- **Trigger:** Before any task is marked complete and before the feature is considered done.
- **Exact command:** `npm run check`
- **Pass criteria:** The script runs `lint`, `typecheck`, and the complete test suite and exits successfully.
- **Action on failure:** Block completion and route the failed sub-check to human review. Rerun the failed sensor and S13 after correction.
- **Supports:** R17; style guide §§4.4, 10.2; constitution Principle 6; SC-008.

### S14 — Explicit unsupported result per pattern

- **Trigger:** Changes to any pattern route, increment availability, unsupported handling, or pattern catalogue.
- **Exact command:** `npm test`
- **Pass criteria:** Each pattern that is unsupported in the active increment has a test proving identification returns the explicit `unsupported` status, not negative/no-match. Unsupported patterns have no accuracy claim.
- **Action on failure:** Block the route change and route the pattern/result mismatch to human review. Correct route metadata or behavior and rerun S14.
- **Supports:** R08, R15; style guide §§5.6, 8.3–8.4; FR-005, FR-015–016, FR-019; SC-005.

### S15 — Part 1A AI-off behavior

- **Trigger:** Changes to Part 1A startup/configuration, identification, generation, or shared model-adapter code.
- **Exact command:** `npm test`
- **Pass criteria:** A Part 1A test with `AI_ENABLED=false` observes zero model calls, including no initialization path that makes a model request. Part 1A returns deterministic results or explicit `unsupported` results only.
- **Action on failure:** Block the change, route the call trace and failing test to human review, and restore the AI boundary before rerunning S15.
- **Supports:** R04; style guide §§5.10, 8.6; FR-004–005, FR-008, FR-019.

### S16 — Part 1A harness-evidence safety

- **Trigger:** Changes to the Part 1A evidence commands, curated checks, reporter, or evidence guidance.
- **Exact command:** `npm test -- scripts/harness-evidence.test.ts`
- **Pass criteria:** The focused tests retain an actual labelled simulated failure and passing rerun, require a recorded fix and matching check, reject unsafe output, and report persistence errors. This check does not certify all of S02.
- **Action on failure:** Block the change and route the safe failure report to human review. Correct the workflow and rerun S16 and the applicable quality gates.
- **Supports:** R19; [Part 1A evidence specification](../specs/003-part1a-harness-evidence/spec.md) FR-001–013.

### S17 — Part 1A security static analysis

- **Trigger:** Before Part 1A acceptance and on changes to backend, frontend or repository-owned harness scripts.
- **Exact command:** `npm run sast`
- **Pass criteria:** The configured ESLint security rules scan the specified source paths and exit successfully with no warnings or scanner errors. A clean scan does not prove security.
- **Action on failure:** Block the SAST gate and route findings to human review. Correct actual issues or document and review any justified exception, then rerun the same gate. Do not equate this scan with the separate secret scan.
- **Supports:** R20; Part 1A SAST addendum; FR-014.

## Sensor-to-Rule and Requirement Mapping

| Sensor | Harness rule(s) | Requirements verified |
|---|---|---|
| S01 | R02 | style guide §§5.1, 5.5; API requirements FR-001–005, FR-013, FR-019 |
| S02 | R05, R09 | style guide §5.7; FR-001–003, FR-019 |
| S03 | R04 | style guide §§5.10, 8.6; FR-019–020 |
| S04 | R03, R07, R13, R17 | style guide §§1.5, 5.4, 5.9, 7.7, 9.1; FR-014, FR-017, SC-007 |
| S05 | R06 | style guide §§2.5, 5.8, 7.6; FR-009–013, SC-003–004 |
| S06 | R08, R09, R15 | style guide §§5.6, 8.4–8.5; FR-004, FR-006–007, FR-015–017, FR-019–020, SC-001 |
| S07 | R14 | style guide §§6.1–6.5; FR-009, FR-013; constitution Principle 8 |
| S08 | R01, R12, R17 | SC-008; all applicable style-guide rules §§1–10 |
| S09 | R15, R17 | SC-008; style guide §8.2; constitution Principle 6 |
| S10 | R16, R17 | SC-008; style guide §10.2 |
| S11 | R01, R12, R17 | SC-008; style guide §§3.1–3.2, 4.4 |
| S12 | R15, R17 | SC-008; style guide §§8.1–8.3, 10.2 |
| S13 | R17 | SC-008; style guide §§4.4, 10.2; constitution Principle 6 |
| S14 | R08, R15 | style guide §§5.6, 8.3–8.4; FR-005, FR-015–016, FR-019, SC-005 |
| S15 | R04 | style guide §§5.10, 8.6; FR-004–005, FR-008, FR-019 |
| S16 | R19 | Part 1A evidence specification FR-001–013 |
| S17 | R20 | Part 1A SAST addendum; FR-014 |

## Missing-Command Behavior

The current root package may not yet implement all named quality scripts. A missing script is a failed sensor, not a pass. Add the script and its checks as part of the task that introduces the behavior; until then, route the missing-command result to human review and do not claim the corresponding gate passed.
