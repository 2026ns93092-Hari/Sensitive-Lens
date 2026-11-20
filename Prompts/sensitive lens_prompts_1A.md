Sensitive Lens -Speckit MVP

Sensitive Lens is a virtual screen that sits over real data and senses sensitive patterns. It is built and tested with policy-aware synthetic data. Objective is to define one hybrid application delivered in two increments and the prompts used to drive GitHub Spec Kit.

B.1. Phased Scope

Part 1A (deterministic): AI disabled. Rule-based NER and regex identification, seeded template generation, validation, human review and export.

Part 1B (bounded AI): One approved model adapter and two versioned prompt contracts (identify, generate), enabled only through approved configuration. Credentials stay server-side.

Out of scope for the MVP: scale testing of 100,000+ records (P2), vision-based generation, model fine-tuning and production hardening.

B.2.  Architecture and Persistence

React, TypeScript and Vite frontend; Node.js, Express and TypeScript backend; modular monolith; REST/JSON with an OpenAPI 3.0.0 contract.

SQLite (sensitive-lens.db) is the control-plane source of truth for specifications, locks, runs, findings, reviews and manifests.

Bulk records stream to JSONL files. The manifest count and hash are reconciled on restart; no database transaction is held open across a model call.

Control plane defines, validates and locks the Execution Specification. The execution plane runs only locked specifications with assigned tools and never re-plans or substitutes tools.

B.3. Inputs and Folder Layout

reference/Pattern library_samples.xlsx: versioned reference data for 8 healthcare patterns (HC-004, HC-009, HC-015, HC-025, HC-046, HC-049, HC-058, HC-059). Each has a definition, linkage requirement, action policy, detection approach, one positive example and one negative description. It does not contain a bulk labelled set.

reference/tool-catalogue.md: the deterministic tool list.

harness/harness-rules.md and harness/feedback-sensor.md: custom documents created through ordinary agent chat; Spec Kit has no command for them.

harness/style-guide.md: the coding and UI style guide, referenced by the harness rules and sensors.

prompts/: the prompts below, one file each.

B.4. Success Measures

Exact-set identification accuracy strictly greater than 95% on independently reviewed held-out labels, reported per pattern and per route, for every pattern whose identification is supported in the increment under test. Abstentions, timeouts and unresolved predictions count as not passed. Unsupported patterns return unsupported and carry no accuracy claim.

Demo set: 5 records for each rare pattern (HC-015, HC-046, HC-059) and 10 for each common pattern (HC-004, HC-009, HC-025, HC-049, HC-058): 65 records in total.

Every failed check goes to human review. Review does not make a failed record releasable; correction and revalidation does. Record states: generated, validated, quarantined, releasable.

Prompt 1: Constitution

Create the constitution for Sensitive Lens, a policy-aware virtual screen that senses sensitive healthcare patterns over real data and is built and tested with governed synthetic data. Write each principle as a numbered, testable statement. Principles:

Specification first: no code is written without an approved specification, plan and tasks. Only a locked Execution Specification is executed; the execution plane never re-plans or substitutes tools.

Phased delivery: Part 1A is deterministic with AI disabled (AI_ENABLED=false by default). Part 1B adds bounded AI only through approved configuration. Mock and live AI evidence are kept separate.

Honest results: an unsupported capability returns an explicit unsupported result, never no-match. Abstentions, timeouts and unresolved predictions count as not passed.

Governed data: only synthetic data is used in the repository, tests and logs. Findings are append-only. Failed records are quarantined and only releasable records can be exported. Human review never turns a failed record into a releasable one; correction and revalidation does.

Security: secrets live only in backend/.env (only .env.example is committed), never in the frontend, logs or repository. Validate every input at the API boundary with zod. Use security headers and a fixed CORS origin.

Quality: every requirement traces to at least one test. vitest is the only test tool. npm run check must pass before any task is done. Accessibility (WCAG 2.2 AA target) and responsive design are required.

Engineering: one repository named sensitive-lens with npm workspaces (frontend and backend), TypeScript strict mode, a modular monolith, kebab-case file and folder names, and conformance to harness/style-guide.md.

Persistence: SQLite through better-sqlite3 in WAL mode is the control-plane source of truth. Bulk records stream to JSONL. Never hold a database transaction open across a model call. Reconcile manifest count and hash on restart.

Stack: React, TypeScript and Vite; Node.js and Express; SQLite; REST/JSON described by an OpenAPI 3.0.0 contract.

Prompt 2: Specify

Specify Sensitive Lens in business language, without choosing technology. Use reference/Pattern library_samples.xlsx as the only pattern source (8 patterns: HC-004, HC-009, HC-015, HC-025, HC-046, HC-049, HC-058, HC-059). Include:

Users and roles: Project Lead, Domain/Clinical SME, Privacy/Regulatory reviewer, Governance Approver.

User journey: create specification, lock it, identify sensitive patterns, generate synthetic records, validate, review findings, export releasable records.

Prioritised requirements: mark each P1 (must-have for the December demo) or P2 (later). Scale testing at 100,000+ records, vision-based generation and model fine-tuning are P2 or out of scope.

Acceptance criteria: exact-set identification accuracy strictly greater than 95% on independently reviewed held-out labels, reported per pattern and per route; demo volumes per B.4; every failed check routed to human review; record lifecycle generated, validated, quarantined, releasable.

Part 1A and Part 1B: state which requirements apply to each increment. Part 1A has AI disabled.

Pattern routes from the workbook Detection Approach: HC-004 and HC-009 are Regex + NER and are the only patterns identified in Part 1A. HC-015, HC-025 and HC-049 are NER + SLM-Reasoning, HC-046 is Specialized + SLM, HC-058 is Regex + Specialized + SLM-Reasoning and HC-059 is Vision + Specialized. These return unsupported for identification until Part 1B. Generation by seeded templates covers all eight patterns in Part 1A; HC-059 is text descriptions only.

Pattern policies from the workbook: record each pattern Linkage Requirement and Action Policy (Mask, Review, Block, Redact or Encrypt). HC-004, HC-049 and HC-058 require a quasi-identifier combination, so a single occurrence on its own is a negative. HC-009 and HC-015 require an identifiable patient, so a generic or educational mention is a negative. For HC-009, a procedure code together with an identifiable patient name or member is a positive; a procedure code on its own is a negative.

Workbook limits: each pattern has one positive example and one negative description, not bulk labelled text. State how the labelled evaluation set is authored and independently reviewed. Two workbook examples (HC-058, HC-059) have an unmatched quotation mark; mark them [NEEDS CLARIFICATION].

Success evidence, edge cases and non-goals. Mark every unknown as [NEEDS CLARIFICATION] instead of guessing.

Prompt 3: Clarify

Review the Sensitive Lens specification and ask only the questions that block acceptance. For each question give a recommended default and record the answer in the specification. Start from the assumed defaults in B.13 and ask the user to confirm or change them. Cover:

Part 1B model budget and timeout (Part 1A has no model cost).

Do not ask about decisions already fixed in the constitution or confirmed in B.13.

Prompt 4: Plan

Plan Sensitive Lens using the approved specification. Follow harness/style-guide.md and harness/harness-rules.md for all conventions. The plan must contain:

Repository: one repository named sensitive-lens with an npm workspaces root and two packages, frontend and backend, plus reference/, harness/, prompts/ and data/ folders.

Frontend: React, TypeScript and Vite. Backend: Node.js, Express and TypeScript as a modular monolith, with zod validation, helmet, a fixed CORS origin and dotenv.

Persistence: better-sqlite3 in WAL mode at data/sensitive-lens.db for specifications, locks, runs, findings, reviews and manifests; streamed JSONL for bulk records; staged output with restart reconciliation of manifest count and hash.

API: the 7 REST endpoints (create specification, lock specification, identify, create generation run, get run, record finding disposition, export) described in openapi.yaml (OpenAPI 3.0.0) with responses 200, 201, 202, 400, 404, 409 and 503.

Pattern route matrix from the workbook Detection Approach: identification in Part 1A only for HC-004 and HC-009; every other pattern returns unsupported for identification until Part 1B. Seeded-template generation covers all eight patterns, with HC-059 as text descriptions only. Store Linkage Requirement and Action Policy per pattern as reference data.

Data model, the tool catalogue from reference/tool-catalogue.md, and a model adapter used only in Part 1B.

Test strategy: vitest only, with supertest for API tests and React Testing Library for the UI; tests run automatically in watch mode, on pre-commit through husky and lint-staged, and through npm run check.

Root npm scripts, each with its purpose: dev, build, start, test, test:watch, lint, typecheck, check, db:migrate, db:seed, db:reset, db:check, contract:check, secrets:scan. State that npm run check (lint, typecheck, tests) must pass before any task is complete.

Configuration: engines node >= 22; AI_ENABLED=false by default; credentials only in backend/.env; commit only .env.example; data/ is git-ignored.

Risks, assumptions and a requirement-to-component traceability table.

Prompt 5: Harness Rules (feedforward)

Write harness/harness-rules.md for Sensitive Lens. These are feedforward rules the coding agent must follow before it writes code. Treat harness/style-guide.md as the single source for code style, naming, TypeScript, API and UI conventions: link to its sections and do not duplicate its content. Include:

Schema and contract rules: request and response validation with zod; the API must match openapi.yaml.

Allowed and forbidden patterns: for example no secrets in code, no AI call when AI_ENABLED is false, no execution of an unlocked specification, no export of non-releasable records, no real or personal data in fixtures, and no accuracy claim for a pattern whose identification returns unsupported.

Folder and naming conventions: kebab-case files and folders; what belongs in frontend, backend, reference, harness, prompts and data.

Definition of done: npm run check passes; npm run contract:check when the API changes; npm run secrets:scan; npm run db:check after database changes; every requirement has a test; documentation is updated.

Every rule is numbered (R01 onwards, numbering kept stable), testable, cites the requirement it supports, and names the npm script or sensor (S-number) that verifies it.

Prompt 6: Feedback Sensors

Write harness/feedback-sensor.md for Sensitive Lens. These are feedback sensors that run after code is produced. Number them S01 onwards and keep the numbering stable. Each sensor states its trigger, exact command, pass criteria and the action on failure, and every failed check routes to human review. Include:

Command sensors, each calling a named npm script: lint (npm run lint), type check (npm run typecheck), unit and API tests (npm test), contract check (npm run contract:check), secret scan (npm run secrets:scan), database check (npm run db:check), and the combined gate (npm run check).

Behaviour sensors: pattern-correctness against independently reviewed held-out labels with per-pattern and per-route precision and recall, only for patterns whose identification is supported in that increment; a test per pattern that unsupported identification returns unsupported; a lifecycle check that failed records never reach export; an AI-off check that Part 1A makes no model call.

Style sensor: enforce every rule in harness/style-guide.md that lint can automate. List any rule that cannot be automated as a manual review item.

A table mapping each sensor to the harness rule (R-number) and requirement it verifies.

Prompt 7: Tasks

Generate tasks for Sensitive Lens in dependency order. Each task names its requirement, files to change, tests to add, and the sensors (S-numbers) that gate it. Mark Part 1B tasks separately and disabled by default. Include these phases:

Repository and tooling: root package.json with workspaces and every agreed npm script, frontend and backend packages, TypeScript, ESLint, Prettier, vitest, husky and lint-staged, .env.example, .gitignore.

Harness: create harness/style-guide.md, harness/harness-rules.md and harness/feedback-sensor.md, and implement each sensor as an npm script or test.

Database: schema, db:migrate, db:seed from the pattern library (Pattern ID, Pattern Name, Definition, Linkage Requirement, Action Policy, Detection Approach, positive and negative examples), db:reset, db:check.

Evaluation set: author the labelled records and have them independently reviewed (B.13); keep them separate from the data used to write rules.

Features in order: specification and lock, tool catalogue, identification, generation, validation and findings, review, export.

API contract: openapi.yaml and contract:check.

Frontend screens: specification, run monitor, findings review, export.

Part 1B (disabled by default): model adapter, identify and generate prompt contracts, budgets and timeouts, mock versus live evidence.

Finish with an end-to-end demo task and a final npm run check.

Prompt 8: Analyze

Analyze the Sensitive Lens specification, plan and tasks for gaps and conflicts. Also review harness/harness-rules.md, harness/feedback-sensor.md and harness/style-guide.md explicitly, because the analyze command may not cover custom files. Check that:

every npm script named in the plan exists in the tasks and in package.json;

every sensor maps to an npm script, a harness rule and a requirement;

harness rules cite style-guide sections that exist;

every requirement has a task and a test, and Part 1A tasks never depend on AI;

the pattern route matrix matches the workbook Detection Approach column, and no accuracy claim exists for an unsupported pattern;

no old name or placeholder remains (Sensitive Context Guard, Policy-Aware Retrieval Initiative, [App Name], [NEEDS CLARIFICATION]).

Report findings in a table with severity and a recommended fix.

B.13 Assumed Defaults to Confirm

These defaults come from the pattern workbook and your answers. Confirm or change each one.

Rare patterns: HC-015, HC-046 and HC-059 (confirmed). Common patterns: HC-004, HC-009, HC-025, HC-049 and HC-058 (confirmed). Demo volumes: 5 records per rare pattern and 10 per common pattern, 65 in total (confirmed).

Evaluation set: the workbook cannot supply a held-out set. Author labelled records separately: at least 40 per pattern (20 positive, 20 negative including hard negatives) for HC-004 and HC-009, the Part 1A identification patterns. Someone other than the rule writer authors and reviews them, and they are not seen while writing rules. Owner: Process SME.

Part 1B identification: at least 40 labelled records for each common pattern in scope and 20 for rare patterns (HC-015, HC-046), reported as indicative. HC-059 identification stays unsupported because vision is deferred (confirmed).

Pass limits when the target is strictly above 95%: 20 records allow 0 errors, 40 allow 1, 60 allow 2 (confirmed).

Rule-only subset: not approved in Part 1A. Identification of HC-058 (regex part) and HC-015 (keyword part) stays unsupported until Part 1B (confirmed).

Part 1A has no model cost; the Part 1B budget and timeout are to be set.

HC-009 identification rule: a procedure code combined with an identifiable patient name or member is a positive; a procedure code on its own is a negative (confirmed).

Retention: demo data is synthetic. npm run db:reset clears the database and reloads the pattern library; demo records are regenerated only when a new generation run is started (confirmed).

Run Order in Spec Kit

Create the folders, place the pattern library and tool catalogue in reference/, and place openapi.yaml in the repository root.

Run the constitution, specify, clarify and plan prompts in that order (B.5 to B.8). Confirm the B.13 defaults during clarify.

Place harness/style-guide.md in the repository, then use B.9 and B.10 in ordinary agent chat to create harness/harness-rules.md and harness/feedback-sensor.md.

Run the tasks prompt (B.11), then the analyze prompt (B.12). Fix the findings, then implement.
