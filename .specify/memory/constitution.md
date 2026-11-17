<!--
Sync Impact Report
- Version change: uninitialized template -> 1.0.0 (initial constitution)
- Modified principles: none; established Principles 1-9 from the approved project inputs
- Added sections: Required Architecture; Delivery and Compliance
- Removed sections: unresolved template placeholders and example guidance
- Follow-up TODOs: confirm the original ratification date; add harness/style-guide.md
-->

# Sensitive Lens Constitution

## Core Principles

### 1. Specification-First Execution
No implementation task may begin without an approved specification, plan, and task list.
Execution MUST use only a locked Execution Specification. The execution plane MUST NOT
re-plan work or substitute tools.

### 2. Phased AI Delivery
Part 1A MUST be deterministic, with `AI_ENABLED=false` by default. Part 1B MAY add bounded
AI only through approved configuration. Mock AI evidence and live AI evidence MUST be
identified and stored separately.

### 3. Honest Results
Unsupported capabilities MUST return an explicit `unsupported` result and MUST NOT be
reported as a no-match. Abstentions, timeouts, and unresolved predictions MUST count as
not passed.

### 4. Governed Data and Release Control
Only synthetic data may be stored in the repository, used in tests, or written to logs.
Findings MUST be append-only. Failed records MUST be quarantined, and exports MUST contain
only releasable records. Human review MUST NOT make a failed record releasable; correction
followed by revalidation is required.

### 5. Security at the Boundary
Secrets MUST be stored only in `backend/.env`; only `backend/.env.example` may be committed.
Secrets MUST NOT appear in frontend code, logs, or other repository files. Every API input
MUST be validated with zod at the API boundary. The backend MUST set security headers and
allow only a fixed CORS origin.

### 6. Verifiable Quality and Accessibility
Every requirement MUST trace to at least one test, and Vitest MUST be the only test tool.
`npm run check` MUST pass before a task is considered complete. The user interface MUST
target WCAG 2.2 AA accessibility and work responsively across supported viewport sizes.

### 7. Consistent Engineering
The repository MUST be named `sensitive-lens` and use npm workspaces for `frontend` and
`backend`. TypeScript strict mode and a modular-monolith architecture are required. File
and folder names MUST use kebab-case, and implementation MUST conform to
`harness/style-guide.md`.

### 8. Reliable Persistence and Export
SQLite through `better-sqlite3` in WAL mode MUST be the control-plane source of truth.
Bulk records MUST be streamed to JSONL. A database transaction MUST NOT remain open across
a model call. On restart, the system MUST reconcile the export manifest's record count and
hash.

### 9. Contract-Driven Stack
The application MUST use React, TypeScript, and Vite for the frontend; Node.js and Express
for the backend; and REST/JSON APIs described by an OpenAPI 3.0.0 contract.

## Required Architecture

The frontend and backend MUST remain workspace packages in the single `sensitive-lens`
repository. The backend owns secrets, API-boundary validation, control-plane persistence,
and enforcement of the locked Execution Specification. The API implementation and its
clients MUST conform to the checked-in OpenAPI 3.0.0 contract.

SQLite is authoritative for control-plane state; JSONL is the streaming format for bulk
records. The manifest count and hash MUST be reconciled against exported records during
restart recovery. No database transaction may span an external or model call.

## Delivery and Compliance

Each feature MUST follow the specification-first sequence: approve the specification,
produce and approve a plan, create tasks, then implement against a locked Execution
Specification. Part 1A remains deterministic with AI disabled; Part 1B behavior requires
approved configuration and separately identifiable mock and live evidence.

Tests MUST trace to requirements and run through Vitest. Before closing any task, run
`npm run check` and require it to pass. Reviews MUST verify synthetic-data handling,
quarantine and release rules, security boundaries, API contract conformance, responsive
behavior, and WCAG 2.2 AA accessibility targeting.

## Governance

This constitution governs project specifications, plans, implementation, tests, and
reviews. An amendment MUST be proposed as a change to this document, include its rationale
and impact, and receive project approval before implementation work relies on it.
Constitution versions use semantic versioning: MAJOR for incompatible governance changes,
MINOR for new principles or materially expanded requirements, and PATCH for clarifications
that do not change requirements.

Every specification, plan, task list, and code review MUST check applicable principles.
Nonconforming work MUST NOT be marked complete until it is corrected or an approved
constitution amendment changes the governing requirement. `npm run check` passing does not
replace this compliance review.

**Version**: 1.0.0 | **Ratified**: TODO(RATIFICATION_DATE): original ratification date not supplied | **Last Amended**: 2026-11-09
