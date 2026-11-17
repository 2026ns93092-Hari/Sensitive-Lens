# Sensitive Lens Style Guide

Single source for code style, naming, TypeScript, API and UI conventions.
harness-rules.md and feedback-sensor.md link to these sections and must not duplicate them.
Rules marked [lint] are enforced by `npm run lint` or `npm run typecheck`.
Rules marked [manual] need human review.

## 1. General
1.1 One repository named `sensitive-lens` with npm workspaces: `frontend` and `backend`. [manual]
1.2 Modular monolith. Each backend module owns its routes, service, repository and schemas. [manual]
1.3 Prefer small, single-purpose files and functions. Aim for functions under about 40 lines. [manual]
1.4 No dead code, no commented-out code, no TODO without a requirement ID. [lint] [manual]
1.5 Only synthetic data in code, fixtures, tests and logs. [manual]

## 2. Naming and Layout
2.1 Files and folders use kebab-case, for example `pattern-catalogue.service.ts`. [lint]
2.2 Types, interfaces, classes and React components use PascalCase. [lint]
2.3 Variables and functions use camelCase. Constants use UPPER_SNAKE_CASE. [lint]
2.4 Pattern IDs keep the workbook format, for example `HC-004`.
2.5 Record states are exactly: generated, validated, quarantined, releasable.
2.6 Root folders: `frontend/`, `backend/`, `reference/`, `harness/`, `prompts/`, `data/` (git-ignored).
2.7 Tests sit beside the code as `*.test.ts` or `*.test.tsx`. [lint]

## 3. TypeScript
3.1 `strict` mode is on in every package. No `any`; use `unknown` and narrow it. [lint]
3.2 No non-null assertions (`!`) and no `@ts-ignore` without a written reason. [lint]
3.3 Validate all external input with zod and infer types from the schemas. [lint] [manual]
3.4 Prefer `type` for unions and `interface` for object contracts. Export types explicitly. [manual]
3.5 Use ES modules and named exports. Avoid default exports except where a tool requires one. [lint]
3.6 Handle errors with typed error classes. Never swallow errors silently. [manual]

## 4. Formatting and Tooling
4.1 Prettier owns formatting. ESLint owns correctness. They must not conflict. [lint]
4.2 Node >= 22. [lint]
4.3 Pre-commit runs husky and lint-staged on changed files. [lint]
4.4 `npm run check` (lint, typecheck, tests) must pass before any task is done.

## 5. Backend and API
5.1 REST over JSON. The contract is `openapi.yaml` (OpenAPI 3.0.0). Code and contract must match (`npm run contract:check`).
5.2 Endpoints: create specification, lock specification, identify, create generation run, get run, record finding disposition, export.
5.3 Standard responses: 200, 201, 202, 400, 404, 409, 503. Use 202 for accepted asynchronous runs and 409 for state conflicts, for example an unlocked specification. 503 means a dependency is unavailable.
5.4 Error body shape: `{ code, message, details? }`. Never leak stack traces, secrets or record content.
5.5 Validate every request and response at the API boundary with zod.
5.6 An unsupported capability returns an explicit `unsupported` result, never "no match".
5.7 Only a locked Execution Specification can be executed. The execution plane never re-plans or substitutes tools.
5.8 Only releasable records can be exported.
5.9 Security: helmet security headers, fixed CORS origin, secrets only in `backend/.env`, commit only `.env.example`.
5.10 No AI call when `AI_ENABLED=false` (the default). Part 1B model access goes only through the approved adapter.

## 6. Persistence
6.1 SQLite via better-sqlite3 in WAL mode at `data/sensitive-lens.db` is the control-plane source of truth.
6.2 Findings are append-only.
6.3 Bulk records stream to JSONL. Reconcile manifest count and hash on restart.
6.4 Never hold a database transaction open across a model call.
6.5 Schema changes go through `db:migrate`, never manual edits. Verify with `db:check`.

## 7. Frontend and UI
7.1 React, TypeScript and Vite. Function components and hooks only.
7.2 Screens: specification, run monitor, findings review, export.
7.3 Accessibility target is WCAG 2.2 AA. Use semantic HTML, keyboard operation, visible focus, labels on all inputs and sufficient contrast. [manual]
7.4 Responsive layouts. Nothing may depend on a fixed desktop width. [manual]
7.5 Show business-facing language. Do not expose internal schemas, prompts or engine mechanics.
7.6 Every failed check is visibly routed to human review. Review never marks a failed record releasable; correction and revalidation does.
7.7 Never display real or personal data. Demo data is synthetic and labelled as such.

## 8. Testing
8.1 vitest is the only test tool. Use supertest for the API and React Testing Library for the UI.
8.2 Every requirement traces to at least one test.
8.3 Each pattern has a test that unsupported identification returns `unsupported`.
8.4 Accuracy is reported per pattern and per route, only for patterns whose identification is supported in that increment.
8.5 Evaluation records are kept separate from the data used to write rules.
8.6 Tests must not call a live model. Mock and live AI evidence are kept separate.

## 9. Logging and Errors
9.1 Structured logs without secrets or record content.
9.2 Log IDs, states and counts instead of payloads.

## 10. Commits and Review
10.1 Small commits that reference a requirement or task ID.
10.2 Definition of done: `npm run check`; `contract:check` if the API changed; `secrets:scan`; `db:check` after database changes; tests added; docs updated.
10.3 Evidence Logging Structure [manual]
Part-1B/evidence/harness-log.md must be automatically generated/updated upon harness execution. It must conform to the standard structure defined in harness/harness-rules.md (including Model Config, Initial Failure Trace, Repair Details, Final Run Score, and Human ACCEPT/REJECT decision).
