/speckit-clarify Clarify the reduced Part 1B MVP for Sensitive Lens. Scope is only a UI preview screen for future model-provider settings. The screen must be visibly disabled and display static, obviously fake placeholder text such as “Example provider (not connected)” and “Placeholder only — no credential configured.” Do not accept, save, or transmit credentials. Review the Part 1B specification for Sensitive Lens (HC-025 focus) and confirm all operational bounds:

1. Model Adapter Mode: Configurable local mock adapter (AI_ENABLED=true, USE_MOCK_AI=true) to avoid external LLM API cost while demonstrating non-deterministic reasoning variation.

2. Model Timeout: 5000 ms limit per request.

3. Scoring Method: Layer 1 (Schema Zod pass) + Layer 2 (Invariant checks: confidence >= 0.85, policy=Mask) + Layer 3 (Semantic keyword & ground truth match). Aggregate pass score >= 90%.

4. Part 1A Reusability: Part 1B imports SQLite control plane, lifecycle manager, and export tools directly from Part 1A workspace.

Confirm these defaults as fixed assumptions in spec.md.

/speckit-specify Specify Part 1B of Sensitive Lens in business language for a single non-deterministic AI pattern (HC-025: Patient Diagnosis / Clinical Finding). Build on the existing Part 1A architecture without changing Part 1A behavior.

Include:

- Users & Roles: Project Lead, Clinical SME, Regulatory Reviewer, Governance Approver.

- Scope: Enable bounded AI only for pattern HC-025 (NER + SLM-Reasoning route). All other non-Part 1A patterns (HC-015, HC-046, HC-049, HC-058, HC-059) return explicit "unsupported".

- Schema Contract: Define JSON schema for model adapter output containing patternId, confidence (float 0.0-1.0), reasoning (string), linkageFound (boolean), and status (positive | negative | unsupported).

- Invariants & Guardrails:

1. Confidence threshold must be >= 0.85 for a positive finding.

2. Action policy is strictly "Mask".

3. No real patient data allowed; synthetic clinical context only.

4. Timeouts (>5000ms) or malformed payloads count as NOT PASSED and trigger human review.

- Evaluation Dataset: 15 structured cases in evals/dataset.json (5 normal clinical diagnoses, 3 historical vs active boundaries, 3 ambiguous abbreviations, 2 missing patient linkage, 2 malformed/guardrail prompt injections).

- Acceptance Criteria: Evaluation harness score >= 90% across the 15 dataset cases. /speckit-plan Update the Sensitive Lens plan for the approved reduced Part 1B MVP. Limit implementation to a disabled UI preview screen with static, clearly fake provider and credential placeholders; no input, persistence, network transmission, authentication, or model call. Reuse the existing frontend structure and conventions. Preserve Part 1A and its API/backend behavior. Keep all other Part 1B capabilities out of scope and disabled. Record T016 as deferred, not passed. Update architecture, risks, UI navigation, and requirement traceability only as needed for this scope.

/speckit-plan Plan Part 1B for Sensitive Lens in the folder Part-1B/. Maintain strict folder alignment:

Repository Structure:

- Part-1B/evals/dataset.json (15 structured test cases)

- Part-1B/src/mock-adapter.ts (HC-025 mock non-deterministic adapter)

- Part-1B/.harness/eval-pipeline.ts (3-layer evaluation harness runner)

- Part-1B/evidence/ (initial-generation/, final-generation/, harness-log.md)

Harness Pipeline (Single Evaluation Harness):

- Layer 1: Structural Zod Schema validation.

- Layer 2: Deterministic property & invariant validation (confidence score >= 0.85, UNSUPPORTED for non-HC-025, Mask action policy enforcement).

- Layer 3: Semantic/quality evaluation (ground-truth label match + reasoning keywords check).

Scripts to define in Part-1B/package.json:

- npm run eval (runs eval-pipeline.ts against evals/dataset.json)

- npm run check (runs lint, typecheck, and eval)

/speckit-tasks Generate sequential implementation tasks for Part-1B:

Task 1: Setup Part-1B workspace dependencies linking to Part-1A modules.

Task 2: Author Part-1B/evals/dataset.json containing the 15 mandatory test cases for HC-025.

Task 3: Implement Part-1B/src/mock-adapter.ts supporting normal non-deterministic reasoning outputs, low-confidence edge cases, and malformed modes.

Task 4: Implement Part-1B/.harness/eval-pipeline.ts enforcing Layer 1 (Schema), Layer 2 (Invariants), and Layer 3 (Semantic Quality) checks.

Task 5: Execute initial evaluation run with uncalibrated mock settings, record failure evidence in Part-1B/evidence/initial-generation/eval-results.json.

Task 6: Adjust mock adapter configuration to pass all cases, rerun harness, and record passing results in Part-1B/evidence/final-generation/eval-results.json.

Task 7: Generate Part-1B/evidence/harness-log.md documenting initial failure, repair actions, and human ACCEPT verdict.

/speckit-analyze Analyze Part-1B specification, plan, and tasks for completeness:

1. Verify evals/dataset.json has exactly 15 cases covering normal, boundary, ambiguous, missing info, malformed, and guardrail prompts.

2. Confirm Layer 1, Layer 2, and Layer 3 checks exist in eval-pipeline.ts.

3. Confirm no external LLM API keys are required (mock adapter enabled).

4. Verify all output paths map directly to Part-1B/evidence/.

Report any gaps in a structured findings table.

/speckit-checklist Generate the evaluation checklist for Part-1B:

- [ ] Spec Kit artifacts present in Part-1B/

- [ ] evals/dataset.json contains 15 valid cases

- [ ] eval-pipeline.ts runs 3-layer checks without crashing

- [ ] Initial failure recorded in evidence/initial-generation/

- [ ] Repair verified and recorded in evidence/final-generation/

- [ ] harness-log.md complete with human ACCEPT decision

/speckit-implement Execute all approved tasks for Part-1B in dependency order. Ensure all generated code and evidence files are saved under Part-1B/ as specified in the plan.
