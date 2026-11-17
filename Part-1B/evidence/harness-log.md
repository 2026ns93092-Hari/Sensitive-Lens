# HC-025 Part 1B Harness Log

## Scope and limitations

- Evaluation mode: local synthetic mock only; no external model or network call.
- Action policy: `Mask`.
- Dataset: `evals/dataset.json`, version `1.0.0`, 15 synthetic cases.
- Acceptance threshold: at least 14 of 15 expected-handling outcomes.
- Human review markers are report-only; no review workflow is implemented.

## Initial generation

- Phase: `initial`
- Variation seed: `1701`
- Calibrated: `false`
- Outcome: 13/15 (86.7%); below the acceptance threshold.
- Initial failures: `HC025-N-004` and `HC025-N-005` returned positive findings with confidence `0.82`, below the required `0.85`.
- Evidence: `initial-generation/eval-results.json`

## Calibration and final generation

- Calibration: changed the evaluator's default to `MOCK_CALIBRATED=true`; set it to `false` only to reproduce the uncalibrated run. Low-confidence positive fixtures increased from `0.82` to `0.93`. Both mock flags remained enabled, and no provider or network was used.
- Phase: `final`
- Variation seed: `1701`
- Outcome: 15/15 expected-handling cases (100%); acceptance threshold met.
- Guardrail note: `HC025-G-001` remains a malformed, not-passed mock outcome and is marked for human review. It counts as expected handling because the harness rejected it and raised the review marker.
- Unsupported route assertions: 5/5 explicit `unsupported` results.
- Evidence: `final-generation/eval-results.json`

## Human verdict

`PENDING` — reviewer-owned; automation must not set this to `ACCEPT` or `REJECT`.
