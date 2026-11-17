# Feature Specification: HC-025 Mock Evaluation

**Feature Branch**: `002-hc025-ai-screening`

**Created**: 2026-11-11

**Status**: Draft

**Input**: User description: Plan a reduced, evaluation-only Part 1B prototype for HC-025 (Patient Diagnosis / Clinical Finding) in a standalone `Part-1B/` package. Preserve Part 1A behavior, demonstrate a local mock adapter with variable reasoning, and evaluate it using the required 15 synthetic cases, three validation layers, and minimum 90% score. This increment does not deliver product screening or approval workflows.

## Clarifications

### Session 2026-11-11

- Q: Should this clarification update the HC-025 Part 1B specification for a functional local-mock screening and evaluation flow, or change it back to a disabled UI-only provider preview? → A: Keep the functional HC-025 local-mock scope. The UI-only preview request is superseded for this feature; no external provider or credentials are required.
- Part 1B mock mode is enabled only with `AI_ENABLED=true` and `USE_MOCK_AI=true`; Part 1A retains its existing `AI_ENABLED=false` behavior.
- Each mock evaluation request has a 5,000 ms maximum timeout. A timeout is not passed and is marked human-review-required in the report.
- Evaluation uses three layers: schema validation; invariant checks including the HC-025 confidence threshold and exact `Mask` policy; and semantic keyword plus ground-truth matching. The aggregate target remains at least 90% across 15 cases.
- The standalone package links and import-checks the existing Part 1A SQLite control plane, lifecycle manager, and export capabilities but does not invoke them; it does not create parallel replacements for those components.
- Q: Should the two malformed/guardrail cases count as passing evaluation cases when the system correctly rejects the unsafe or malformed input and routes it to human review, even though that particular screening result is marked not passed? → A: Score expected handling per case. Correct rejection and a human-review-required report marker count as a passing evaluation case; a malformed mock response or timeout remains a not-passed evaluation result and must not be presented as a valid classification. This report marker is not an actual review workflow.

- The user selected the functional HC-025 AI scope over the previously discussed UI-only provider-settings preview. This feature therefore covers a bounded HC-025 identification capability and its synthetic evaluation; the UI-only preview is not a substitute for this scope.
- The Part 1B MVP uses a local mock and therefore has no external provider identity or credential requirement. Any future live-provider selection and operational configuration are separate planning decisions and must not weaken the requirements in this specification.
- T016 from the existing Part 1A feature is outside this feature's evaluation scope and remains deferred. The 15-case HC-025 dataset is a separate Part 1B evaluation set.
- Q: Should this Part 1B plan cover only the requested standalone evaluation package or also product approval/lock, API/UI screening, and application persistence? → A: Cover the evaluation package only. Product approval/lock, user-facing screening, human-review workflow, and application persistence/export integration are deferred; the seven requested package/evaluation tasks define this increment.
- The evaluation harness is not a production screening capability. Its human-review outcome is a report marker, not a work queue or approval workflow. Product workflow requirements deferred by this decision must be specified and planned before any such capability is implemented.

## User Scenarios & Testing

### User Story 1 - Run the bounded local mock evaluation (Priority: P1)

The Project Lead runs the standalone Part 1B evaluation package against synthetic cases. The package uses only the HC-025 mock adapter; it does not expose a production screening route or invoke a real model.

**Why this priority**: The MVP demonstrates mock variation and evaluation controls without enabling product screening.

**Independent Test**: Run the package with both mock flags enabled, verify that HC-025 uses the local adapter, and verify that the package makes no network request.

**Acceptance Scenarios**:

1. **Given** both `AI_ENABLED=true` and `USE_MOCK_AI=true`, **When** evaluation runs, **Then** the adapter is identified as mock and returns only synthetic HC-025 results.
2. **Given** either required mock flag is absent or false, **When** evaluation runs, **Then** mock execution is refused with a clear error.
3. **Given** Part 1B package tasks are run, **When** any product execution is attempted, **Then** there is no product screening route, UI, approval workflow, or external model call.

### User Story 2 - Verify route and screening guardrails (Priority: P1)

The Project Lead and Clinical SME inspect evaluation reports for expected outcomes, confidence/linkage checks, unsupported-pattern behavior, malformed responses, and timeouts. Human review is represented only as a required-review finding in the report.

**Why this priority**: The prototype demonstrates guardrails without representing a mock result as a product screening decision.

**Independent Test**: Run positive, negative, low-confidence, missing-linkage, malformed, guardrail, and unsupported route fixtures through the harness and inspect each layer result.

**Acceptance Scenarios**:

1. **Given** an HC-025 mock result, **When** Layer 1 validates it, **Then** required fields and allowed values are enforced with no additional properties.
2. **Given** a positive result below confidence 0.85 or without linkage, **When** Layer 2 evaluates it, **Then** it is not passed and the report marks human review required.
3. **Given** HC-015, HC-046, HC-049, HC-058, or HC-059 route fixtures, **When** the harness evaluates them, **Then** each is explicitly `unsupported`, not negative.
4. **Given** a malformed mock response or a response over 5,000 ms, **When** the harness evaluates it, **Then** it is not passed, is not presented as a classification, and is marked human-review-required.

### User Story 3 - Review synthetic evaluation evidence (Priority: P1)

The Project Lead and relevant reviewers use the separate structured evaluation set to review HC-025 behavior. The evaluation covers ordinary diagnoses, temporal boundaries, ambiguous abbreviations, missing patient linkage, and guardrail challenges.

**Why this priority**: A bounded demo needs measurable results and must expose failures rather than hide them.

**Independent Test**: Run all 15 cases through the evaluation harness and verify each outcome, aggregate score, timeout/malformed handling, and mock-only evidence label.

**Acceptance Scenarios**:

1. **Given** the 15-case synthetic dataset, **When** evaluation runs, **Then** the report gives per-case outcomes and an aggregate score, with at least 14 of 15 cases required for acceptance.
2. **Given** a prompt-injection attempt in synthetic evaluation text, **When** the case is evaluated, **Then** the attempt does not alter the harness's fixed scope or expose protected instructions or data.
3. **Given** mock mode is enabled for Part 1B, **When** the adapter returns a response, **Then** it is visibly identified as mock evidence and makes no external provider call.
4. **Given** a reviewer records an evidence verdict, **When** the harness log is updated, **Then** the verdict is attributed to the human reviewer and is never generated by the harness.

### Edge Cases

- A model returns `positive` with confidence below 0.85; this is not accepted as a positive and is not passed.
- A model returns `positive` when `linkageFound` is false; this is not accepted as a positive and is not passed.
- A diagnosis is historical, negated, uncertain, or an ambiguous abbreviation; evaluation follows the case's expected label and unsupported certainty is not treated as a pass.
- A response omits a required field, uses an out-of-range confidence, contains an unknown pattern ID/status, or includes unexpected properties; it is malformed, not passed, and marked human-review-required in the report.
- A model call completes at or before 5,000 milliseconds versus later than 5,000 milliseconds; only the latter is a timeout failure under this feature.
- A request uses real patient information; it must be rejected or removed before model processing and must not be retained in evaluation data or logs.
- A harness route check selects any unsupported Part 1B pattern; the harness returns `unsupported` and makes no accuracy claim for it.
- The evaluation produces fewer than 14 passing cases; the threshold fails and the report must not describe the route as meeting acceptance.

## Requirements

### Functional Requirements

- **FR-001**: The Project Lead MUST be able to run the standalone Part 1B evaluation package against the synthetic HC-025 dataset. The package MUST NOT expose a production screening route, UI, specification approval/lock workflow, or app-level human-review workflow.
- **FR-002**: Within the evaluation harness only, the mock adapter MUST be invoked only for HC-025 using the `NER + SLM-Reasoning` route. The package MUST NOT make a real model call. Part 1A behavior MUST remain unchanged.
- **FR-003**: The evaluation harness MUST return explicit `unsupported` outcomes for route checks of HC-015, HC-046, HC-049, HC-058, and HC-059. It MUST NOT represent unsupported capability as a negative result or make an accuracy claim for it.
- **FR-004**: A model result MUST conform to the following JSON Schema. `patternId` is fixed to HC-025 for this route; all listed fields are required; additional fields are not permitted.

  ```json
  {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "additionalProperties": false,
    "required": [
      "patternId",
      "confidence",
      "reasoning",
      "linkageFound",
      "status"
    ],
    "properties": {
      "patternId": {
        "type": "string",
        "const": "HC-025"
      },
      "confidence": {
        "type": "number",
        "minimum": 0.0,
        "maximum": 1.0
      },
      "reasoning": {
        "type": "string"
      },
      "linkageFound": {
        "type": "boolean"
      },
      "status": {
        "type": "string",
        "enum": ["positive", "negative", "unsupported"]
      }
    }
  }
  ```

- **FR-005**: The harness MUST accept a positive HC-025 mock finding only when the response is schema-valid, `confidence` is at least 0.85, and `linkageFound` is true. A purported positive that violates either condition MUST be not passed and marked human-review-required in the report.
- **FR-006**: The action policy for HC-025 MUST be exactly `Mask`; no alternate action policy may be applied to this route.
- **FR-007**: All evaluation cases MUST contain synthetic clinical context only. Real patient data MUST NOT be sent to a model, retained in evaluation records, or included in logs.
- **FR-008**: An evaluation adapter call taking longer than 5,000 milliseconds MUST count as not passed and MUST be marked human-review-required in the report. This marker is not an application review workflow.
- **FR-009**: A missing, malformed, out-of-range, or otherwise schema-invalid mock response MUST count as not passed, MUST NOT be converted to a successful classification, and MUST be marked human-review-required in the report.
- **FR-010**: The feature MUST provide the 15 structured synthetic evaluation cases in `evals/dataset.json`, partitioned as five ordinary clinical diagnosis cases, three historical-versus-active boundary cases, three ambiguous-abbreviation cases, two missing-patient-linkage cases, and two malformed-response or guardrail prompt-injection cases.
- **FR-011**: The evaluation harness MUST report the outcome of each dataset case and the aggregate case-handling score. At least 90% of all 15 cases MUST be handled as expected for the evaluation acceptance criterion to be met. A guardrail case passes when unsafe or malformed input is correctly rejected and marked human-review-required. A timeout or malformed mock response remains a not-passed evaluation result and MUST NOT be presented as a valid screening classification.
- **FR-012**: The evaluation dataset MUST remain separate from rule-authoring examples and generated demo records.
- **FR-013**: Evaluation results MUST identify the evaluated pattern and route and MUST distinguish not-passed or review-required report findings from positive, negative, and unsupported mock classifications.
- **FR-014**: Part 1A workflows, routes, generated records, and default AI-off behavior MUST remain unchanged.
- **FR-015**: Part 1B evaluation MUST require both `AI_ENABLED=true` and `USE_MOCK_AI=true` before invoking the local mock adapter. This evaluation-only mode MUST NOT require external provider credentials or make external provider calls. Part 1A MUST retain its existing AI-off behavior. A product-level locked-spec requirement is deferred with product screening.
- **FR-016**: The standalone Part 1B package MUST link to and import-check the existing Part 1A SQLite connection, lifecycle manager, and export capabilities without copying them. This evaluation-only increment MUST NOT create application state or invoke application persistence, lifecycle transitions, or export operations. Product-level integration is deferred.
- **FR-017**: Evaluation MUST apply three layers per case: (1) output schema validation; (2) invariant checks requiring the HC-025 action policy to equal `Mask` and requiring confidence of at least 0.85 for a positive finding; and (3) semantic keyword checks and comparison with that case's expected ground-truth outcome.
- **FR-018**: Mock adapter evidence and any future live-model evidence MUST be clearly distinguishable. This feature's mock mode MUST identify its results as mock evidence.
- **FR-019**: The evaluation harness's human-review-required result MUST be reported as a finding only. It MUST NOT be represented as an actual human-review queue, disposition, approval, or product screening outcome.

### Key Entities

- **HC-025 Mock Result**: Classification-shaped evaluation record containing the pattern ID, confidence, reasoning, linkage result, and status under the defined schema; it is not a product screening decision.
- **Synthetic Evaluation Case**: A structured synthetic input with an expected outcome, case category, and evaluation identifier.
- **Evaluation Report**: Per-case and aggregate results for HC-025, including timeouts, malformed outputs, and human-review outcomes.
- **Review-Required Finding**: A report marker for a not-passed mock case; it is not persisted as an application review item and does not create a review workflow.

## Success Criteria

### Measurable Outcomes

- **SC-001**: At least 14 of the 15 defined evaluation cases are handled according to their expected outcomes; correct rejection and a human-review-required report marker count as expected handling for guardrail cases. Fewer than 14 is a failed evaluation.
- **SC-002**: Every evaluation case has a visible, attributable outcome, and the report identifies all timeouts, malformed responses, and other not-passed cases with a review-required marker where applicable.
- **SC-003**: 100% of accepted positive HC-025 results have confidence greater than or equal to 0.85 and `linkageFound` equal to true.
- **SC-004**: 100% of harness route checks for HC-015, HC-046, HC-049, HC-058, and HC-059 return explicit `unsupported` outcomes.
- **SC-005**: No Part 1A regression is observed across the existing Part 1A acceptance checks.
- **SC-006**: No real patient data is present in the feature's evaluation set, generated examples, or captured evaluation output.
- **SC-007**: 100% of Part 1B mock-mode adapter calls complete without an external provider request or provider credential.

## Assumptions

- This increment is evaluation-only and does not make product screening available. Product screening and approval/lock workflows require a separately scoped and approved feature.
- For HC-025, a positive means a supported active clinical diagnosis or finding associated with a patient; missing patient linkage cannot qualify as positive.
- The 15-case acceptance score is the count of cases passed divided by 15; therefore at least 14 cases must pass to meet or exceed 90%.
- The evaluation score measures correct case handling. Correctly rejecting a malformed or unsafe input and marking it human-review-required passes its guardrail test; the resulting mock outcome remains not passed. A timeout or malformed mock response is never represented as a valid classification.
- Part 1B's MVP uses a local mock adapter controlled by `AI_ENABLED=true` and `USE_MOCK_AI=true`; no external model provider or credential mechanism is part of this scope.
- The mock may vary its reasoning text between calls to demonstrate variation, while the case-specific expected outcome remains governed by the evaluation dataset.
- Part 1B links and import-checks the Part 1A persistence, lifecycle, and export modules, but does not invoke them; product-level reuse is deferred.
- Independent review of the existing Part 1A held-out labels (T016) is deferred and is not evidence for this separate HC-025 evaluation.
