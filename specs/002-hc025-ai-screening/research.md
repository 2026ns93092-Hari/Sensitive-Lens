# Research: HC-025 Part 1B Mock Evaluation

**Date**: 2026-11-11  
**Branch**: `002-hc025-ai-screening`

## Decisions

### Standalone package boundary

- **Decision**: Add the requested `Part-1B/` package with its own scripts, but do not add it to the root npm workspaces. Link to `@sensitive-lens/backend` through a local file dependency and expose only the Part 1A modules required by the evaluation.
- **Rationale**: The repository's package contract explicitly has two workspaces (`frontend` and `backend`), while the new requirement asks for a distinct `Part-1B/package.json`. Keeping it standalone satisfies both without changing the existing workspace graph.
- **Alternatives considered**: Add a third root workspace; rejected because it violates the repository's two-workspace constraint. Duplicate the database/lifecycle/export code; rejected because shared behavior would drift.
- **Sources**: root `package.json`; backend `package.json` and `tsconfig.json`; Constitution Principles 7–9.

### Part 1B test runner

- **Decision**: Declare Vitest as a Part 1B development dependency, expose `npm test`, and configure `Part-1B/vitest.config.ts` to discover both `src/**/*.test.ts` and `.harness/**/*.test.ts`. Include `test` in `npm run check` before evaluation.
- **Rationale**: The constitution mandates Vitest as the only test runner and requires `npm run check` before completion. Because `.harness/` is hidden, an explicit include makes harness tests discoverable rather than relying on default glob behavior.
- **Alternatives considered**: Rely on root-level Vitest installation/configuration; rejected because Part 1B is a standalone package. Keep tests outside `.harness/`; rejected because the requested harness tests belong beside the harness code.
- **Sources**: Constitution Principle 6 and Delivery and Compliance; root `package.json` Vitest version; requested Part 1B test layout.

### Local mock behavior and evidence

- **Decision**: The adapter is local-only, requires `AI_ENABLED=true` and `USE_MOCK_AI=true`, never calls a network provider, and marks evidence as mock. Vary reasoning text by a recorded seed so alternate outputs are demonstrable and replayable.
- **Rationale**: The user wants to demonstrate non-deterministic-looking reasoning without external LLM cost or credentials while retaining repeatable evidence.
- **Alternatives considered**: Live provider integration; rejected for this increment. Unseeded randomness only; rejected because failures/evidence would be difficult to reproduce.
- **Sources**: clarified feature specification FR-015, FR-018; Constitution Principles 2 and 3.

### Evaluation scoring

- **Decision**: Use one case-level pass score. A case passes only when the expected handling succeeds through all applicable layers. For malformed or injection guardrail cases, correct rejection and human-review routing are expected success for the evaluation case, while the screening result itself remains not passed.
- **Rationale**: This preserves the explicit 90% threshold without misrepresenting unsafe outcomes as valid classifications.
- **Alternatives considered**: Count every malformed/timeout response as an evaluation case failure regardless of expected handling; rejected because two such cases cap the maximum score below 90%.
- **Sources**: clarified spec FR-008–013 and acceptance criteria.

### Reuse of Part 1A modules

- **Decision**: Export narrow backend package subpaths for the existing SQLite connection, lifecycle manager, and export service. Part 1B links and import-checks these modules through `file:../backend` but does not invoke them in this evaluation-only increment.
- **Rationale**: This provides the requested direct package linkage without copies or invasive Part 1A workflow changes. Backend packaging changes only expose shared compiled modules and do not alter runtime routes; product-level use is deferred.
- **Alternatives considered**: Relative imports into backend source; rejected because the Part 1B package would depend on backend internal paths and duplicate TypeScript build configuration. Full database copies; rejected due to consistency and safety risks.
- **Sources**: backend `src/db/connection.mjs`, `src/modules/generation/lifecycle-manager.ts`, `src/modules/export/export.service.ts`; backend TypeScript `rootDir` and `outDir`.

### HC-025 Mask policy

- **Decision**: Treat `Mask` as a Layer 2 evaluation invariant. Do not change the existing shared HC-025 reference seed (`Review`).
- **Rationale**: The evaluation specification explicitly mandates `Mask`, while the existing Part 1A reference row contains `Review`. Applying `Mask` only within the standalone harness preserves Part 1A and its seed data; product-level policy enforcement is deferred.
- **Alternatives considered**: Change the shared reference seed to `Mask`; rejected because it would alter existing Part 1A reference behavior and blur the Part 1B-specific policy decision.
- **Sources**: feature spec FR-006; backend `src/db/seed/patterns.ts`.

### Initial and final evidence

- **Decision**: Capture actual initial and final evaluation results in separate JSON files. The harness log records the actual calibration changes and maintains a reviewer verdict of `PENDING` until a human records a decision.
- **Rationale**: Evidence must remain honest and reproducible; an automated task must not fabricate a human acceptance.
- **Alternatives considered**: Prepopulate a human `ACCEPT`; rejected because only the reviewer can make that decision.
- **Sources**: user-requested evidence layout; Constitution Principles 3 and 6.

## Known Constraint

The 15-case final score measures the configured mock and its harness behavior. It is not independent held-out evidence and cannot support an accuracy claim about a live model or clinical use. Part 1A T016 remains separately deferred.
