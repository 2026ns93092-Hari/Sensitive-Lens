# Implementation Plan: Sensitive Pattern Screening

**Branch**: `001-sensitive-pattern-screening` | **Date**: 2026-11-10 | **Spec**: [spec.md](./spec.md)

**Input**: Approved feature specification and the user's `/speckit-plan` prompt.

## Summary

Deliver Sensitive Lens as one `sensitive-lens` npm-workspaces repository with React/Vite frontend and modular-monolith Express/TypeScript backend. Part 1A is deterministic, uses `AI_ENABLED=false`, identifies HC-004 and HC-009, and generates the specified 65 synthetic records for all eight patterns. Part 1B follows Part 1A and adds approved model-backed identification; image-capable input and an adapter are required for the HC-059 route in the approved specification. SQLite in WAL mode is authoritative for control-plane state. Bulk synthetic records stream to JSONL with a count/hash manifest and restart reconciliation. The REST API remains the seven-operation OpenAPI contract.

## Technical Context

**Language/Version**: TypeScript, strict mode; Node.js >= 22

**Primary Dependencies**: React, Vite, Node.js, Express, zod, helmet, fixed-origin CORS, dotenv, better-sqlite3, Vitest, Supertest, React Testing Library, Husky, lint-staged

**Storage**: better-sqlite3 at `data/sensitive-lens.db` in WAL mode for specifications, locks, runs, findings, review dispositions, pattern reference data, tool assignments, evaluation results, and manifests. Stream bulk records to staged JSONL files; reconcile manifest count and SHA-256 on restart.

**Testing**: Vitest only; Supertest for API tests; React Testing Library for UI tests. `npm run test:watch` runs tests in watch mode. Husky/lint-staged runs staged-file lint and applicable tests before commit. `npm run check` runs lint, typecheck, and the complete test suite and is required before any task is complete.

**Target Platform**: Node.js >= 22; local development and demo deployment. No cloud hosting requirement is specified.

**Project Type**: Single-repository web application with `frontend` and `backend` npm workspaces.

**Performance Goals**: Exact-set identification accuracy strictly greater than 95% for each supported pattern and route on independently reviewed held-out labels. Part 1A produces exactly 65 records at the agreed per-pattern counts. No latency or throughput target is specified; Part 1B model calls must be bounded and report timeouts as not passed.

**Constraints**: Synthetic data only. AI disabled by default and never called in Part 1A. Model access only through the approved Part 1B adapter. Secrets only in `backend/.env`; commit only `.env.example`. `data/` is git-ignored. Findings and review history are append-only. Human disposition alone cannot release a failed record. HC-059 Part 1A generation is text-description only. The approved spec includes HC-059 identification in Part 1B; its workbook Vision + Specialized route requires image-capable input and is included in the Part 1B contract and adapter design.

**Scale/Scope**: Eight workbook patterns; 65 demo records (HC-015, HC-046, HC-059: 5 each; HC-004, HC-009, HC-025, HC-049, HC-058: 10 each). 100,000+ scale work, vision generation, and fine-tuning remain out of scope.

## Constitution Check

| Principle | Gate | Plan |
|---|---|---|
| Specification-first execution | Pass | This plan is based on the approved spec; implementation follows approved tasks and locked execution specifications. |
| Phased AI delivery | Pass | Part 1A is deterministic with AI off; Part 1B model access is separately approved and evidenced. |
| Honest results | Pass | Unsupported results remain explicit; abstentions, timeouts, unresolved predictions do not pass. |
| Governed data and release control | Pass | Synthetic-only data, append-only findings, quarantine/revalidation, releasable-only export. |
| Security at the boundary | Pass | zod boundary validation, Helmet, fixed CORS, env-only secrets. |
| Verifiable quality and accessibility | Pass | Vitest and requirement traceability; WCAG 2.2 AA and responsive UI; `npm run check` gate. |
| Consistent engineering | Pass | One repository, two workspaces, strict TypeScript, modular monolith, kebab-case. |
| Reliable persistence and export | Pass | SQLite WAL, streamed JSONL, manifest reconciliation; no database transaction across model calls. |
| Contract-driven stack | Pass | React/Vite, Node/Express, REST/JSON, OpenAPI 3.0.0. |

**Gate result (before Phase 0)**: PASS. Technology and architecture are explicitly required by the approved project inputs.  
**Gate result (after Phase 1)**: PASS. Design artifacts preserve the stack, data governance, AI gating, and contract-first requirements. The Part 1B HC-059 contract extension follows the user's explicit decision to implement the approved spec; the existing tool catalogue must be reconciled with that decision during implementation.

## Project Structure

### Documentation (this feature)

```text
specs/001-sensitive-pattern-screening/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── README.md
```

### Source Code (repository root)

```text
package.json                   # npm workspaces and root scripts
package-lock.json
frontend/
├── package.json
└── src/
    ├── components/
    ├── pages/
    ├── services/
    └── *.test.tsx
backend/
├── package.json
├── .env.example
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    ├── db/
    │   ├── migrations/
    │   └── seed/
    ├── modules/
    │   ├── specifications/
    │   ├── identification/
    │   ├── generation/
    │   ├── runs/
    │   ├── findings/
    │   └── export/
    ├── adapters/
    │   └── part-1b-model/
    └── *.test.ts
reference/
├── openapi.yaml               # canonical OpenAPI 3.0.0 contract
├── tool-catalogue.md
└── Pattern library_samples.xlsx
harness/
├── style-guide.md
├── harness-rules.md
└── feedback-sensor.md
prompts/
├── identify/
└── generate/
data/                           # git-ignored database, staging, and JSONL output
```

**Structure Decision**: Use the required web-application layout with exactly two npm workspaces, `frontend` and `backend`. The backend is a modular monolith; every module owns its route handlers, service, repository, and zod schemas. The OpenAPI file in `reference/` remains canonical and is checked against implementation schemas and clients. The model adapter is isolated under `backend/src/adapters/part-1b-model/`; no Part 1A code path may invoke it.

## API and Component Plan

The public surface remains the seven operations in `reference/openapi.yaml`:

| Operation | Method and path | Owning module |
|---|---|---|
| Create draft specification | `POST /specifications` | specifications |
| Validate and lock specification | `POST /specifications/{specId}/lock` | specifications |
| Identify text or approved Part 1B image input | `POST /identify` | identification |
| Start generation run | `POST /runs` | generation/runs |
| Get run status and coverage | `GET /runs/{runId}` | runs |
| Append finding disposition | `POST /findings/{findingId}/disposition` | findings |
| Export releasable JSONL and manifest | `GET /runs/{runId}/export` | export |

Keep the existing JSON identify request for text. Extend the same operation's OpenAPI request content for a bounded multipart image request used by HC-059 in Part 1B; validate media type and size at the boundary and route image input only through the approved vision-capable Part 1B adapter. The endpoint count remains seven. Preserve standard status semantics: 200, 201, 202, 400, 404, 409, and 503 where applicable. Errors use `{ code, message, details? }` and never include record content, secrets, or stack traces.

## Tool Catalogue and Pattern Route Matrix

The locked Execution Specification assigns tools; execution never substitutes a tool. Part 1A uses deterministic tools only. The table follows `reference/tool-catalogue.md`, with the HC-059 Part 1B behavior resolved to the approved spec and user decision.

| ID | Tool | Responsibility |
|---|---|---|
| T01 | `regex-identifier` | Find structured format candidates for HC-004 and HC-009. |
| T02 | `rule-ner-identifier` | Find rule-based entities used in the deterministic routes. |
| T03 | `linkage-evaluator` | Apply each pattern's linkage requirement and return reasoned positive/negative result. |
| T04 | `seeded-template-generator` | Generate fixed-seed synthetic records for all eight patterns; HC-059 is text-description-only in Part 1A. |
| T05 | `schema-validator` | Validate request payloads and generated records against zod schemas. |
| T06 | `lifecycle-manager` | Apply record state transitions and route failures into human review. |
| T07 | `exporter` | Stream releasable records to JSONL and write manifest metadata. |
| T08 | `manifest-reconciler` | Recompute record count and SHA-256 and report restart mismatches. |
| T09 | `model-identify-adapter` | Run approved bounded Part 1B identification; HC-059 uses the vision-capable input path. |
| T10 | `model-generate-adapter` | Optional Part 1B model generation only if separately approved; not used for the fixed 65-record seeded demo. |

| Pattern | Workbook route | Part 1A identification | Part 1B identification | Demo generation |
|---|---|---|---|---|
| HC-004 | Regex + NER | T01–T03 | T01–T03; optional approved T09 | T04, 10 |
| HC-009 | Regex + NER | T01–T03 | T01–T03; optional approved T09 | T04, 10 |
| HC-015 | NER + SLM-Reasoning | `unsupported` | Approved T09 | T04, 5 |
| HC-025 | NER + SLM-Reasoning | `unsupported` | Approved T09 | T04, 10 |
| HC-046 | Specialized + SLM | `unsupported` | Approved T09 | T04, 5 |
| HC-049 | NER + SLM-Reasoning | `unsupported` | Approved T09 | T04, 10 |
| HC-058 | Regex + Specialized + SLM-Reasoning | `unsupported` | Approved T09 | T04, 10 |
| HC-059 | Vision + Specialized | `unsupported` | Approved vision-capable T09 | T04 text description, 5 |

T05–T08 support generation validation, lifecycle, export, and recovery across patterns. Explicitly unsupported Part 1A routes must not be reported as negative. HC-059 identification remains unsupported in Part 1A; only Part 1B may accept image input.

## Root npm Scripts

| Script | Purpose |
|---|---|
| `dev` | Start frontend and backend development servers with reload/watch behavior. |
| `build` | Build both workspace packages for production. |
| `start` | Start the built backend and serve the built frontend. |
| `test` | Run the complete Vitest suite once. |
| `test:watch` | Run Vitest in interactive watch mode for automatic local test reruns. |
| `lint` | Run ESLint across both workspaces. |
| `typecheck` | Run strict TypeScript checks across both workspaces. |
| `check` | Run `lint`, `typecheck`, and `test`; required before any task is complete. |
| `db:migrate` | Apply versioned SQLite migrations. |
| `db:seed` | Seed deterministic synthetic pattern/tool reference data. |
| `db:reset` | Recreate local demo state using migrations and synthetic seeds; never operate on user data. |
| `db:check` | Validate schema version, required tables, and database integrity. |
| `contract:check` | Verify OpenAPI validity and contract parity with API schemas and operation tests. |
| `secrets:scan` | Scan tracked files for credentials and prohibited secrets. |
| `docs:check` | Check documentation diffs for whitespace errors before the required documentation review. |

Husky invokes lint-staged before commits to run changed-file formatting/lint checks and applicable tests. Unit and integration tests also run through `npm run check`; do not rely on pre-commit hooks as the only full-suite gate.

## Configuration and Security

- Require Node.js `>=22` in root `engines`.
- Default `AI_ENABLED=false`; the Part 1A runtime must not instantiate or call a model adapter.
- Store credentials only in `backend/.env`; commit `backend/.env.example` with placeholders only.
- Ignore `data/`, SQLite database/WAL/SHM files, staging files, and generated JSONL output.
- Enforce fixed allowed CORS origin, Helmet headers, zod validation at request/response boundaries, and structured logs without payloads.
- Use typed errors and explicit errors; do not silently substitute tools or treat unavailable model services as negative detections.

## Incremental Delivery

1. **Foundation and Part 1A**: establish workspace packages, runtime/configuration, migrations, pattern/tool reference data, API modules, deterministic routes for HC-004 and HC-009, explicit unsupported results for the other six, seeded generation for all eight patterns at exactly 65 records, lifecycle/review/export, and UI screens. HC-059 generation is text-description-only.
2. **Part 1B**: after Part 1A is complete and verified, enable only approved bounded model routes for the remaining patterns. Add the image-capable HC-059 identification request on the existing `/identify` operation. Keep mock and live evidence separate. Align `reference/tool-catalogue.md` with the approved HC-059 behavior and run `contract:check`.

## Requirement-to-Component Traceability

| Requirements | Components and verification |
|---|---|
| FR-001–003 | Specifications module, immutable lock snapshot, draft/locked API tests and UI approval flow. |
| FR-004–007 | Pattern reference, deterministic identification/linkage modules; route and hard-negative tests. |
| FR-008, FR-018, SC-002 | Seeded-template generator, fixed seed/template version, JSONL records; assert all eight per-pattern counts total 65 and HC-059 is text-only in Part 1A. |
| FR-009–012, SC-003 | Lifecycle manager, check runner, append-only findings/review dispositions; transition and revalidation tests. |
| FR-013, SC-004 | Export module, JSONL writer and manifest reconciler; only releasable record export tests. |
| FR-014, SC-007 | Fixtures, logging and secrets handling; synthetic-data tests and `secrets:scan`. |
| FR-015–017, FR-020, SC-001 | Evaluation module/data, 100 independently reviewed held-out examples per supported pattern/route (50 positive, 50 negative), per-pattern/route results; abstention, timeout, unresolved, unsupported, mock/live separation tests. |
| FR-019 | Part 1B adapter and routes, including approved image-capable HC-059 path; adapter contract and timeout tests. |
| FR-021–022 | Explicitly deferred; no implementation or acceptance work in this plan. |
| SC-005–006 | Identification result matrix and role-based demo walkthrough spanning specification, review, run monitor, and export UI. |
| SC-008 | Root quality gates, documentation review, and conditional contract/database checks; final gate tests and review evidence. |

## Risks and Assumptions

| Risk or assumption | Mitigation / planning consequence |
|---|---|
| The OpenAPI identify schema currently accepts text only, and the tool catalogue conflicts with the approved HC-059 Part 1B route. | Keep seven operations; extend `/identify` with a Part 1B-only multipart request, maximum 5 MiB, JPEG/PNG/WebP; reject invalid or oversized input before adapter calls and do not persist or log image content. Reconcile the catalogue and contract before Part 1B implementation. |
| Model provider, credentials, cost budget, and timeout are not specified. | Keep adapter/provider details behind configuration; set and document budget and timeout before enabling live Part 1B. Tests use mocks only. |
| Exact-set accuracy >95% requires independently reviewed held-out labels; the workbook provides only illustrative examples. | Create 100 separate synthetic held-out examples per supported pattern/route, balanced as 50 positive and 50 negative, and independently review labels before scoring; do not claim the threshold until observed. |
| No user authentication or retention period is defined in the spec. | Do not invent authorization or retention policy in this plan; document as a product decision if required before release. |
| Export recovery must not expose partial or inconsistent output. | Stream to staging, finalize atomically, persist count/hash manifest, and exercise restart reconciliation and mismatch recovery tests. |

**Assumptions**: Pattern definitions, linkage requirements, action policies, and workbook routes come from the supplied workbook. The approved spec governs user-visible scope. All records and evaluation data are synthetic. Part 1A precedes Part 1B; Part 1B remains opt-in and model calls are isolated. No latency target beyond bounded Part 1B calls is currently defined.

## Complexity Tracking

No constitution violations or unjustified architectural complexity identified.
