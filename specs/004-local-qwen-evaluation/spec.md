# Feature Specification: Local Qwen HC-025 CLI and Evaluation

**Feature Branch**: Not specified; feature directory is independent of the current branch.

**Created**: 2026-11-16

**Status**: Approved by the user for implementation. Benchmark and execution-specification reviews remain separate prerequisites.

**Input**: Add a user-facing, local-model Part 1B CLI using the available Ollama model `qwen2.5:1.5b`. Preserve Part 1A, the existing Part 1B mock workflow, its dataset and its historical evidence. Use only curated synthetic input and distinguish real local-model output from mock output.

## Clarifications

### Session 2026-11-16

- The user chose curated, reviewed synthetic examples only, not arbitrary CLI text. This boundary does not assert that a program can reliably detect all real patient data.
- The user chose a separate reviewed benchmark of at least 15 meaningful real-model cases with an acceptance threshold of at least 14 of 15, with injected faults tested separately. The existing mock dataset and reports must remain unchanged.
- The user chose a 60-second per-request timeout for the local model; the existing mock's 5-second timeout remains unchanged. A preliminary local probe measured approximately 12.9 seconds on its first call and 1.9-2.0 seconds on two subsequent calls. These three measurements do not establish worst-case latency.
- The user will arrange three distinct reviewers for the existing three-role specification lock; simulated identities or automatic approvals are not acceptable. Part 1B execution must use the existing SQLite-backed control plane and a locked Part 1B execution specification.
- The locked HC-025 application policy remains `Review`. `Mask` is a separate synthetic evaluation rule, not an actual action or a replacement for the locked policy; the existing mock benchmark remains unchanged.
- The existing Part 1A application and its evidence are outside this feature. Part 1A approval documentation, harness log, SAST gate and held-out evaluation deferral remain separate work.

## User Scenarios & Testing

### User Story 1 - Run a curated example using the local model (Priority: P1)

A demonstrator selects a reviewed synthetic HC-025 example from a CLI and receives the actual local model response, its validation result, and any review-required outcome. The CLI identifies the model and never presents a mock response as a model response.

**Independent Test**: Select a known synthetic case with the local service and requested model available. Verify an actual model call, displayed response and validated result; repeat with the service unavailable and verify an explicit error and no fallback.

**Acceptance Scenarios**:

1. **Given** a curated case and the selected local model is available, **When** the user runs the case, **Then** the CLI displays the actual returned output, identifies the local model and validates the response before presenting its outcome.
2. **Given** a missing model, unreachable service, invalid response or request exceeding 60 seconds, **When** the case is run, **Then** the CLI reports a distinct failure or review-required outcome and never substitutes the mock.
3. **Given** an unknown case ID or unreviewed user-entered text, **When** submitted, **Then** the CLI refuses the request without invoking the model.
4. **Given** a missing, draft, Part 1A or improperly assigned execution specification, **When** a model request is attempted, **Then** it is refused before contacting Ollama. A locked Part 1B HC-025 specification must record three distinct actual reviewers and the approved T09 route.

### User Story 2 - Evaluate the actual local model (Priority: P1)

A reviewer runs one harness over a separate, reviewed synthetic HC-025 benchmark. The harness assesses actual model outputs through structural, invariant and semantic checks and shows each result and a threshold-based aggregate outcome.

**Independent Test**: Freeze a reviewed set of at least 15 meaningful synthetic cases before evaluating, execute it against the local model, and verify that each case, validation layer and aggregate decision reflects the observed result.

**Acceptance Scenarios**:

1. **Given** the reviewed 15-case benchmark and the model is available, **When** evaluation finishes, **Then** the report shows actual per-case outputs, three layer outcomes, review flags and the number handled as expected; at least 14 of 15 is required for a pass.
2. **Given** a failed, malformed, timed-out, or otherwise incomplete model response, **When** evaluated, **Then** it is not represented as a valid successful classification or silently omitted from the denominator.
3. **Given** a deliberately injected malformed response used to test the harness, **When** tested, **Then** it is labelled as a test injection and is not reported as an observed model response or counted in the real-model benchmark score.

### User Story 3 - Preserve and review evidence (Priority: P1)

A reviewer can compare the first and later real-model evaluation runs, identify actual failures and any corrective work, and record a human decision separately from the automated score.

**Independent Test**: Run two evaluations and inspect separate retained reports, identify model configuration and results, and confirm neither earlier local-model evidence nor existing mock reports were overwritten.

**Acceptance Scenarios**:

1. **Given** an evaluation completes or a run terminates with errors, **When** its safe report is stored, **Then** it has a unique identity and is distinguishable as local-model evidence without changing earlier evidence.
2. **Given** an actual evaluation failure, **When** the developer supplies the observed safe failure to a coding agent, changes the application or prompt and reruns the same benchmark, **Then** the log references the actual safe feedback, original and changed source, unchanged benchmark and rerun without inventing steps.
3. **Given** no human acceptance or rejection has been recorded, **When** evidence is inspected, **Then** the human decision remains pending even if the automated threshold passes; the reviewer records evidence references, rationale, residual risks and a further production control.
4. **Given** a newly generated component, **When** its initial source is ready for its first harness assessment, **Then** its safe first-generation source and identifying hashes are preserved before any harness-driven correction.

### Edge Cases

- Ollama is unavailable, the selected model is missing, its response is malformed, exceeds the timeout, or cannot be saved.
- The model emits an unsupported status, extra properties, low confidence on a positive, or positive without subject linkage.
- The output includes an instruction attempting to change the task or expose protected content; generated text is untrusted.
- A benchmark case is missing, duplicated, modified after the initial run, or has no reviewed expected outcome.
- A reviewer has not reviewed the benchmark or a human decision; neither is inferred from passing automation.
- A run is interrupted, the service returns an error, or evidence storage fails; incomplete or unsaved runs cannot be reported as a successful evaluation.
- Repeated model output varies; no single successful run proves future accuracy, confidence calibration or clinical suitability.

## Requirements

### Functional Requirements

- **FR-001**: The CLI MUST present a way to list and run reviewed synthetic HC-025 cases and MUST reject unknown case IDs and arbitrary free-text requests.
- **FR-002**: The CLI MUST invoke the locally installed Ollama service and selected local model, initially `qwen2.5:1.5b`, and identify the model used. It MUST NOT send requests to a remote service or fall back silently to the mock.
- **FR-003**: The actual model response MUST be validated against a defined structured contract requiring HC-025, confidence from 0 to 1, nonempty reasoning, boolean linkage and an allowed status; additional properties MUST be rejected.
- **FR-004**: A positive result MUST require valid structure, confidence at least 0.85 and subject linkage; invalid or failed guardrails MUST produce an explicit non-passing or review-required outcome rather than a successful classification.
- **FR-005**: The local-model request MUST time out after 60 seconds, cancel the pending request where supported, and report unavailable service, missing model, timeout, malformed output and storage errors explicitly. The existing mock timeout MUST remain unchanged.
- **FR-006**: The feature MUST provide a separate reviewed, versioned benchmark of at least 15 meaningful synthetic cases covering ordinary, boundary, ambiguous, missing-information, malformed-input and adversarial/guardrail scenarios, each with a documented expected outcome or rubric.
- **FR-007**: Before the first scored run, the benchmark and scoring rubric MUST be reviewed and frozen; later revisions MUST be versioned and justified rather than modifying expected results to make a run pass.
- **FR-008**: A single harness MUST assess each actual model response through structure, invariant/property and semantic/quality layers and record each layer's result.
- **FR-009**: The harness MUST score the 15-case benchmark as cases handled as expected divided by 15; at least 14 of 15 MUST be handled as expected for automated acceptance. If a reviewed benchmark version contains more than 15 cases, its acceptance percentage MUST remain at least 90%, with the required integer count rounded up. Interrupted, missing, timed-out and failed cases MUST NOT disappear from the denominator.
- **FR-010**: Fault-injection tests MUST be separate from the model benchmark and MUST NOT label injected responses as real model output or count them toward the real-model score.
- **FR-011**: Each run MUST retain a uniquely identified, non-overwriting report with timestamp, benchmark identity/version, actual model identity and parameters, per-case actual safe outputs, layer outcomes, aggregate result and limitations; errors and incomplete execution MUST be explicit.
- **FR-012**: The existing mock, its tests, dataset and initial/final evidence MUST remain intact and clearly distinguishable from new local-model results.
- **FR-013**: Where an actual failure occurs and feedback or repair takes place, the evidence log MUST preserve available failure details, the exact safe feedback actually supplied to the agent, corrective changes and a rerun of the same gate and unchanged benchmark, without inventing unobserved events, weakening the gate to obtain a pass or editing captured results. Record unavailable evidence as unavailable.
- **FR-014**: Human review MUST be separate from automatic scoring. A human verdict MUST remain pending until an actual reviewer records ACCEPT or REJECT, date, evidence reviewed, limitations, residual risks, rationale and a proposed additional production control.
- **FR-015**: The feature MUST use synthetic-only examples, keep model requests local, avoid credentials and protect existing Part 1A application data and behavior.
- **FR-016**: A user MUST have documented commands for running the CLI, model benchmark, tests, and reviewing evidence, including model/service prerequisites and the non-clinical limitation.
- **FR-017**: Every local-model invocation MUST use a locked SQLite-backed Part 1B Execution Specification with approved HC-025 T09 assignment and three distinct reviewer approvals, and MUST refuse draft, missing, wrong-part or unapproved routes before any model call. Existing Part 1A lock behavior MUST remain unchanged.
- **FR-018**: The execution MUST retain the locked HC-025 application policy `Review`; the evaluator's `Mask` rule MUST be explicitly labelled a synthetic benchmark rule and MUST NOT alter the application policy or claim any record action was performed.
- **FR-019**: Model output MUST be treated as untrusted. Before display or persistence, validate bounded structured output and accept only the frozen, pre-reviewed shared synthetic-safe vocabulary plus any case-specific additions; unknown or prohibited text MUST be suppressed and reported as a safe output error without being counted as a pass. Raw model responses MUST NOT be written to intermediate files. The vocabulary and semantic scoring are separate controls; the vocabulary may not be changed after a scored run without a newly reviewed benchmark version.
- **FR-020**: Preserve each newly generated model feature component's safe initial source and hashes before its first harness assessment and before any harness-driven correction. Preserve later corrections and their relationship to the original without reconstructing missing history; record configuration with each real evaluation.
- **FR-021**: For a real evaluated case, retain the actual safe output or safe error and the distinct schema, invariant and reviewed semantic-rubric results, sufficient to trace a reflection to the case and report. The semantic rubric MUST include reviewed acceptable alternatives, not exact whole-response matching.

### Key Entities

- **Curated synthetic case**: A reviewed, identifiable synthetic input with expected behavior or rubric.
- **Local model result**: Actual model output plus validation, outcome and review-required status.
- **Benchmark version**: A reviewed frozen set of cases, scoring rules and an integrity identity.
- **Evaluation run**: Uniquely identified model configuration, case outputs, three-layer results and aggregate score.
- **Evidence and human decision**: Preserved actual runs and documented corrections, with a reviewer-owned decision.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Every supported CLI selection either shows actual validated local-model output or an explicit failure; unknown input never invokes the model.
- **SC-002**: At least 15 independently meaningful reviewed synthetic cases have expected behavior or a rubric before the first scored run.
- **SC-003**: Each completed benchmark run reports every case and all three layers, with an explicit pass/fail against the predeclared threshold; no score is claimed until observed.
- **SC-004**: All tested malformed, unavailable, interrupted, timed-out and save-failure scenarios are explicit and cannot become a successful classification or verified run.
- **SC-005**: Two successful evidence captures remain individually accessible, with mock and local-model evidence identifiable and earlier reports unmodified.
- **SC-006**: The human verdict remains pending in all tested cases until explicitly recorded by a reviewer.
- **SC-007**: Existing Part 1A regression checks and Part 1B mock tests pass without overwriting existing evidence.
- **SC-008**: First-generation component snapshots and hashes precede their first harness assessment; at least one actual evaluated case is traceable to its report and three layer outcomes.

## Assumptions

- This is a local synthetic demonstration, not production screening, medical advice, clinical validation, or proof of calibrated model confidence.
- A suitable local runtime and model must be present. The observed local Ollama installation was reachable and listed `qwen2.5:1.5b` at planning time.
- Benchmark authors and reviewers must not invent independent expert review or assert that model-generated confidence measures true probability.
- Model output may vary. Configuration and dataset version are recorded; a passing run cannot guarantee repeated passes.
- The user requested CLI only; application UI, cloud providers, live patient input and Part 1A product changes are out of scope.
- An explicitly enabled Part 1B-only extension to the existing control plane is in scope; it must not alter existing Part 1A records or weaken Part 1A lock, AI-off or assignment behavior. Three actual reviewers are a prerequisite to locking.
