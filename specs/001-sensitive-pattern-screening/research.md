# Research: Sensitive Pattern Screening

**Date**: 2026-11-10  
**Branch**: `001-sensitive-pattern-screening`

This feature's stack and architecture are explicitly specified by the approved project constitution, `harness/style-guide.md`, and the user's plan prompt. No external technology selection is needed. Research therefore resolves repository-local contract and sequencing decisions and records the sources used.

## Decisions

### Repository and runtime

- **Decision**: Use a single `sensitive-lens` npm-workspaces repository with `frontend` and `backend` packages; use strict TypeScript and Node.js >= 22.
- **Rationale**: Required by constitution and style guide; a modular monolith makes the API, control-plane persistence, and approval boundary one deployable application.
- **Alternatives considered**: Separate frontend/backend repositories or additional workspaces. Rejected because both conflict with the approved single-repository/two-workspace requirement.
- **Sources**: `.specify/memory/constitution.md` Principles 7 and 9; `harness/style-guide.md` 1.1–1.2, 2.6, 3.1, 4.2.

### API contract

- **Decision**: Keep `reference/openapi.yaml` as the canonical seven-operation OpenAPI 3.0.0 API. Extend the existing identify operation with a bounded image-input content type for Part 1B instead of adding an eighth endpoint.
- **Rationale**: The checked-in contract and request require seven REST operations. HC-059 is specified for Part 1B through the workbook's Vision + Specialized route, while the current identify schema accepts only text.
- **Alternatives considered**: Leave HC-059 unsupported, or create a separate image endpoint. The user explicitly chose the approved spec's HC-059 Part 1B behavior; an additional endpoint would violate the requested seven-endpoint surface.
- **Sources**: `reference/openapi.yaml`; `reference/Pattern library_samples.xlsx` Detection Approach row for HC-059; approved `spec.md` FR-019 and pattern table; user's explicit decision in planning clarification.

### Part 1A and Part 1B execution

- **Decision**: Part 1A uses only deterministic tools and cannot call the model adapter. Part 1B may use a separately configured adapter; mock tests never call a live model. Keep mock and live evidence separate.
- **Rationale**: Phased AI delivery and honest-result requirements are governance constraints. The catalogue's T01–T08 are deterministic; T09 is the model identification adapter, T10 is model generation.
- **Alternatives considered**: Enable AI globally or allow fallback to another route. Rejected because it could activate AI in Part 1A or misrepresent unsupported results.
- **Sources**: Constitution Principles 2 and 3; `reference/tool-catalogue.md`; style guide 5.6–5.10 and 8.6.

### HC-059 catalogue mismatch

- **Decision**: The plan follows the approved specification and user's explicit choice: design HC-059 identification for Part 1B using bounded image input and a vision-capable adapter. Reconcile `reference/tool-catalogue.md` so it no longer says the Part 1B identification route is unsupported.
- **Rationale**: The workbook route is Vision + Specialized, and the spec lists HC-059 as available in Part 1B. The catalogue currently contradicts both by stating HC-059 identification remains unsupported.
- **Alternatives considered**: Keep HC-059 unsupported and change the spec. Rejected by the user's selection to follow the spec.
- **Sources**: `reference/Pattern library_samples.xlsx`; `reference/tool-catalogue.md`; approved `spec.md`; user's planning clarification.

### Control-plane storage and bulk output

- **Decision**: Use SQLite via better-sqlite3 in WAL mode for control-plane entities and state transitions. Stream bulk records to staged JSONL, then publish with a count/SHA-256 manifest; reconcile those values after restart.
- **Rationale**: This separates transactional specifications, runs, findings, reviews, and manifests from bulk record streaming. It follows the explicit persistence requirement and avoids holding a transaction during a model request.
- **Alternatives considered**: Store every bulk record as an unbounded SQLite payload or write directly to the final export path. Rejected due to streaming and partial-export recovery requirements.
- **Sources**: Constitution Principle 8; style guide 6.1–6.5; `reference/tool-catalogue.md` T07–T08.

### Demo volume and verification

- **Decision**: Generate 65 seeded records with fixed per-pattern quantities from the approved clarification. Evaluate detection on a separate independently reviewed held-out set; do not use the generated demo set as a substitute for evaluation labels.
- **Rationale**: The spec requires 65 demo records and separately defines exact-set accuracy; the workbook is illustrative, not a bulk labelled dataset.
- **Alternatives considered**: Derive counts from the workbook examples or reuse generated demo records for evaluation. Rejected because neither satisfies the clarified counts or held-out evaluation requirement.
- **Sources**: Approved `spec.md` FR-017–018, SC-001–002, and clarification session; style guide 8.4–8.5.

### Held-out evaluation size

- **Decision**: Use 100 independently reviewed held-out synthetic examples for each supported pattern and route, balanced as 50 positive and 50 negative. Keep them separate from rule-authoring examples and generated demo records; maintain separate evaluation sets when Part 1A and Part 1B routes differ.
- **Rationale**: This establishes a measurable evaluation workload and allows per-route reporting without reusing the 65 demo records.
- **Sources**: Approved `spec.md` FR-017 and SC-001; user clarification on 2026-11-10.

### HC-059 image input

- **Decision**: Part 1B `/identify` accepts one multipart image of at most 5 MiB in JPEG, PNG, or WebP format. Reject unsupported formats and oversized inputs before adapter invocation. Do not persist or log image content.
- **Rationale**: HC-059's approved workbook route includes Vision; a constrained input path supports the route without creating an additional endpoint or uncontrolled image handling.
- **Sources**: Approved `spec.md` FR-019; `reference/Pattern library_samples.xlsx`; user clarification on 2026-11-10.

## Open Repository Inputs

- The live model provider, cost budget, and timeout remain unspecified. Keep provider details behind the Part 1B adapter and require approved budget/timeout configuration before enabling live calls. Tests use mocks only.
