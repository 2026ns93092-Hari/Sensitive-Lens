# Data Model: Local Qwen Evaluation

## Reviewed Benchmark

- Version, reviewer identity and actual review date, review state, SHA-256 of exact frozen dataset bytes stored in a separate approval record.
- At least 15 unique synthetic cases; initial version has 15. Each case has an ID, category, synthetic input, expected handling and a task-specific semantic rubric.
- The benchmark is draft until a human reviews it. A modified benchmark requires a new version, justification and review; no silent post-result edits.

## Local Model Request and Result

- Request: fixed model identity and generation settings, task instructions and selected curated input. Expected output and rubric are evaluator-only.
- Actual result: model identity, safe response, elapsed time, strict HC-025 fields, layer results and explicit review-required status.
- Errors: service unavailable, model missing, timeout, malformed envelope/output and validation failure are distinct from a passing classification; abort the underlying request on timeout where supported.

## Evaluation Run

- Unique run ID and timestamp, dataset version and exact hash, model name and available digest, parameters, timeout, case results and aggregate score.
- Each case records actual safe output or explicit error, three layer statuses including skipped-with-reason, expected-handling result and review status.
- A completed 15-case run passes only at 14 or more expected-handling cases. For N greater than 15, pass requires `ceil(0.9 * N)`. Missing or errored cases remain in N.
- Exclusive report creation; a write failure or interrupted execution cannot be displayed as a retained passing report.
- Include the locked Part 1B specification ID and immutable HC-025 T09/policy snapshot. The application policy is `Review`; the benchmark-only `Mask` rule is not a record action.

## Output Safety and Rubric

- The frozen benchmark contains a bounded reviewed shared synthetic-safe vocabulary, optional case-specific additions and independent per-case semantic concept groups with accepted alternatives.
- Unknown, prohibited or over-limit model text is neither displayed nor stored; record only a generic non-passing safety error.
- The rubric and vocabulary are not supplied as model input; tests cover harmless synonyms and incorrect rationales.

## Human Evidence Review

- Human verdict starts pending; reviewer records actual ACCEPT/REJECT, date, limitations, residual risk, rationale, reports reviewed and an additional production control.
- Preserve safe first-generation component sources and hashes before their first harness assessment. An actual failure may link to retained evidence, exact safe agent feedback, a real corrective change and a later same-gate, unchanged-benchmark rerun. Injected test output is never labelled model output.
