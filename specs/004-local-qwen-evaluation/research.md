# Research: Local Qwen HC-025 Evaluation

## Runtime and timeout

**Decision**: Use the existing local Ollama HTTP service at `127.0.0.1:11434`, default model `qwen2.5:1.5b` and a user-approved 60-second per-request timeout. Use the existing Node runtime rather than adding a Python service.

**Evidence**: The local tags endpoint returned HTTP 200 and listed the requested model. Three short synthetic generation probes returned valid JSON: first 12.9 seconds, then 1.9 and 2.0 seconds. A three-call probe is not a worst-case benchmark; the original mock's 5 seconds would have failed the measured first call.

**Alternative**: Cloud provider or silent mock fallback. Rejected: the user selected local inference and actual model output.

## Separate real-model cases

**Decision**: Draft a separate 15-case synthetic dataset, obtain real human review of expected outcomes and rubric, and freeze its content hash before the first scored run. Maintain the existing mock dataset and historical reports.

**Rationale**: The existing mock dataset includes `responseMode: malformed`, which intentionally causes a mock error; treating it as an actual Qwen response would fabricate evidence. Test injected faults separately and document legitimate benchmark revisions.

**Alternative**: Replay every mock case unchanged. Rejected because mock-specific behavior does not describe the actual model.

## Evaluation and evidence

**Decision**: Use structural, deterministic invariant and task-specific semantic checks with a predeclared >=14/15 threshold. Keep model-generated outputs, model/configuration and per-layer results in unique real-model reports. Review status must come from observed behavior, not from a case's expected answer.

**Rationale**: The current evaluator is typed as `local-mock`, uses mock-specific request modes and derives some human-review state from expected labels. New real-model results require honest independent interpretation. Reuse shared pieces only where doing so does not change mock history or tests.

**Alternative**: Rely only on model-provided confidence or self-evaluation. Rejected: confidence is not calibrated and cannot replace independent validation.

## Local input boundary

**Decision**: Offer curated synthetic case IDs only; no arbitrary user text or configurable remote endpoint in this feature.

**Rationale**: Arbitrary data cannot be reliably classified as free of real personal information. Local-only execution still requires responsible input/output review.

## Locked control-plane and policy

**Decision**: The user chose the existing SQLite-backed lock with three actual distinct reviewers. A narrow, explicitly enabled Part 1B T09 assignment must be added without weakening Part 1A. Every model call must check the locked Part 1B HC-025 assignment.

**Evidence**: The existing assignment resolver currently returns `PART_1B_DISABLED` for all Part 1B specifications. The existing lock requires three distinct roles and reviewer IDs; these may not be fabricated.

**Policy**: HC-025's locked application policy is `Review`. The existing mock evaluator's `Mask` is a separate simulated benchmark invariant, not an executed application action or an override of the locked policy.

## Output safety and semantic rubrics

**Decision**: Apply bounded strict schema validation and a frozen, reviewed shared synthetic-safe vocabulary with case-specific additions before printing or persisting model text; fail closed on unknown output. Keep safety validation separate from pre-reviewed per-case semantic concept groups with alternative phrases rather than model self-judgment. The shared vocabulary permits more ordinary wording than a case-only list, but both controls can cause false rejections and a vocabulary alone cannot prove all combinations safe. Review evidence before submission and never change the rubric or vocabulary merely to improve a result.
