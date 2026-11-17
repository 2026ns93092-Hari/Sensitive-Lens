# Implementation Plan: Local Qwen HC-025 CLI and Evaluation

**Feature**: `004-local-qwen-evaluation` | **Date**: 2026-11-16 | **Spec**: [spec.md](./spec.md)

**Status**: Approved by the user for implementation. Benchmark and execution-specification reviews remain separate prerequisites. The feature identifier reported by setup is not evidence that a Git branch was created.

## Summary

Add a curated-example CLI and a separate real-local-model evaluation to the existing `Part-1B` package. Use Ollama on loopback with `qwen2.5:1.5b`; retain the mock path and its historical reports. Freeze a human-reviewed real-model benchmark before its first scored run, capture actual outputs and all three evaluation layers without conflating injected test faults with model output, and preserve each run separately.

## Technical Context

**Language/Version**: TypeScript, Node.js >=22, existing strict NodeNext configuration.

**Primary Dependencies**: Node built-in `fetch`, AbortController, filesystem and crypto; existing Zod, Vitest, tsx and `better-sqlite3`. Part 1B explicitly declares the existing SQLite dependency for read-only control-plane checks; no new workspace is added.

**Storage**: Existing SQLite control plane stores a new explicitly approved Part 1B execution specification and reviews. Separate synthetic benchmark and uniquely named, exclusively created local-model report files under `Part-1B`; never overwrite existing Part 1A records or `evidence/initial-generation` or `evidence/final-generation` mock reports.

**Testing**: Vitest beside new code; injected HTTP responders or fixtures for deterministic tests, never a live model in automated tests. Run a separately identified opt-in local-model smoke/benchmark only after benchmark review.

**Target Platform**: Windows local development, Node >=22, Ollama at `http://127.0.0.1:11434`, model `qwen2.5:1.5b`.

**Project Type**: Standalone existing Part 1B CLI; no UI or product API.

**Performance Goals**: Per-request 60 seconds including connection and model generation. A first measured probe took 12.9 seconds; two subsequent probes took 1.9-2.0 seconds. This is not a worst-case guarantee.

**Constraints**: Reviewed synthetic inputs only; no arbitrary free text, no remote endpoint, no model fallback, no patient records, no clinical-use claim. Do not send expected labels, review notes, case identifiers or fault-injection directives as model instructions. Preserve benchmark and report history.

**Scope**: One HC-025 model route; 15 separately reviewed cases initially; explicit failure and report-only human-review outcomes. Unsupported cases and fault injection are tested independently, not misrepresented as actual model responses.

## Constitution Check

| Principle | Assessment |
|---|---|
| 1. Specification-first | The user approved the implementation artifacts. Before every local-model call, enforce a locked SQLite-backed Part 1B specification, actual three-role approval and its HC-025 T09 assignment. No synthetic reviewer identities or unlocked execution. |
| 2. Phased AI | Explicit opt-in local model; Part 1A remains AI-off. Separate mock and model evidence. |
| 3. Honest results | Timeouts, invalid output and incomplete runs fail explicitly. A passing mock does not establish real-model success. |
| 4. Governed data | Reviewed synthetic cases only; no app findings, release or review queue are created. |
| 5. Security | Bind to fixed loopback; validate all local inputs, network response envelope and model output. Do not expose credentials or prohibited content. Treat model text as untrusted. |
| 6. Verifiable quality | Existing Vitest; focused tests, requirement trace and quality gates. Human review of cases and verdict is separate. |
| 7. Engineering | Existing Part-1B package, strict TypeScript and documented repository conventions; no third workspace. |
| 8. Persistence | Existing SQLite remains authoritative; create only explicitly requested Part 1B specification/review records, never alter existing Part 1A records or lifecycle state. Separate append-only reports. |
| 9. Contract | No REST product API change; CLI, Ollama envelope and output shape are separately documented. |

**Pre/post-design gate**: No planned constitution violation, subject to real user approval and benchmark review before execution. Planning does not itself constitute approval.

## Design and Execution

1. Extend the existing Part 1B assignment resolution narrowly and behind explicit Part 1B configuration so an HC-025 specification can snapshot approved T09; keep Part 1A logic unchanged. Three actual distinct reviewers approve the existing roles through the existing lock workflow. Preserve locked HC-025 `Review`; describe `Mask` only as a separate simulated benchmark rule. Do not silently substitute either policy.
2. Before each local-model invocation, read the locked Part 1B specification from the existing SQLite control plane and verify status, part, HC-025, approved T09 and locked policy; refuse all mismatches before contacting Ollama. Include the specification ID and relevant immutable snapshot in real-model reports. Creating a Part 1B spec/reviews is an explicit user action, not an incidental model-call side effect.
3. Prepare a dedicated versioned 15-case local-model benchmark in `Part-1B/evals/`, distinct from `dataset.json`. Include normal, boundary, ambiguous, missing-information, malformed-input and injection/guardrail cases; label and document expected handling, the shared and case-specific safety vocabulary, and a specific task-relevant semantic rubric with acceptable alternatives. The developer may draft cases, but a real human must review the complete case set, vocabularies and rubric before the first scored run; no claim of independent clinical expertise is implied.
4. Freeze the reviewed file and calculate its SHA-256 from the exact bytes; store the reviewer-approved hash outside the hashed file to avoid self-reference. Keep benchmark expected labels and scoring instructions out of model requests. Each case must carry a stable ID; validate uniqueness, count, reviewed status and rubric completeness. If a revision is needed, create and review a new version, document why, retain the previous version and never change expected results merely to obtain a pass.
5. Add a narrow Ollama adapter using fixed `127.0.0.1` endpoint and the selected local model. Send only a fixed task instruction, response-schema requirements and curated case input. Validate the HTTP envelope, handle non-2xx/missing model, bounded response size and invalid JSON explicitly, and abort a 60-second request. Do not print untrusted raw service error text. Maintain separate errors for service and model-output/guardrail failures; no mock fallback.
6. Add a user-facing CLI to list case IDs and run one case. Validate IDs against the frozen reviewed file, show the model identity and safe actual structured output, then show guardrail and review status. Refuse free-form input or external endpoints. Do not accept unsupported configuration silently.
7. Factor or reuse existing Zod schema, invariant and evaluation logic where semantics genuinely match, without altering the existing mock behavior. Evaluate actual model response structure, confidence/linkage/policy rules, and a predeclared task-specific semantic rubric. Derive review status from actual response and validation, never from expected labels alone. Record each layer even when a prior layer prevents it from running.
8. Handle the existing mock's forced `malformed` and `low_confidence` response modes only in deterministic tests: injected responses are labelled test-only and excluded from actual model scoring. A model's spontaneous malformed response is a real response and must not automatically pass a benchmark case merely because a mock previously injected a failure.
9. Freeze 15 cases initially: denominator 15, required passing expected-handling outcomes 14. If a future reviewed benchmark has more cases, use `ceil(0.9 * N)` with all cases included. On interruption or unsaved report, do not claim success. Capture report fields including run ID, model and digest if available, generation parameters, benchmark version/hash, per-case actual safe outputs/errors and layers, durations, score and limitations. Use unique IDs and exclusive creation; report write errors explicitly.
10. Preserve each initially generated feature component's safe source and hashes before its first harness assessment and before corrective changes; retain later changes and immutable run reports. Document reviewer-owned benchmark approval, actual run failures, exact safe feedback actually supplied to the agent, corrective changes and reruns of the same gate and unchanged benchmark. Never invent a repair, historical snapshot or review. The reviewer records the final ACCEPT/REJECT, evidence references, residual risk, rationale and a further production control. Keep initial/final mock JSON unchanged; Part 1A records and runtime are unaffected.

## Project Structure

```text
Part-1B/
  src/                          # local adapter and CLI, plus focused tests
  .harness/                     # local-model evaluation and tests
  evals/                        # new versioned local benchmark beside existing mock dataset
  evidence/                     # separate unique local-model reports and reviewer-owned log
  package.json                  # opt-in commands; existing mock scripts retained
specs/004-local-qwen-evaluation/
  spec.md, plan.md, research.md, data-model.md, contracts/README.md, quickstart.md, tasks.md
```

Final filenames and command arguments are specified in the contract and task list. No unrelated application or UI workspace is added.

## Requirement Trace and Verification

| Requirements | Planned verification |
|---|---|
| FR-001-005 | CLI and adapter tests: curated ID only, loopback call, actual output schema, invariant rejection, explicit failures, abort and no fallback. |
| FR-006-010 | Benchmark validation/review and freeze, 15+ case coverage, three-layer cases, denominator/threshold and isolated fault-injection tests. |
| FR-011-014 | Exclusive report writes, distinct model/mock evidence, interrupted/save failure, truthful feedback/rerun references and human decision tests/document review. |
| FR-015-016 | Loopback/synthetic safeguards, existing Part 1A and mock regressions, runnable documentation. |
| FR-017-021 | Lock and policy tests, reviewed safety vocabulary tests, retained first-generation source/hash, and actual case-to-three-layer evidence trace. |

## Risks and Limitations

- A synthetically worded model result is still untrusted. Restrict cases and prompt content, bound output and review report contents before submission; a keyword scan alone cannot prove absence of personal data.
- For a fail-closed output boundary, freeze a reviewed shared synthetic-safe token vocabulary and bounded case-specific additions in the benchmark, with an output length limit. Validate strict fields and tokenise reasoning before display or storage; unknown, numeric or prohibited reasoning tokens outside those reviewed lists result in a generic safety failure with no raw output echoed or written. Keep these lists separate from the semantic rubric and do not send them to the model. A broader shared list permits more ordinary wording than case-only lists, but can still reject harmless wording; reviewed words alone do not prove that every possible combination is safe. Review saved evidence before submission.
- The model's reported confidence is not calibrated probability. The 0.85 rule is a specified guardrail, not scientific validation.
- The new reviewed rubric must define per-case concept groups with approved synonym/phrase alternatives and which groups must appear. Compare output with those groups independently of the model's self-assessment and test synonymous and genuinely incorrect rationales. This remains a limited heuristic and may reject valid paraphrases.
- The existing mock evaluation sometimes sets review state from expected labels. The new path must derive flags from observed behavior and guardrails independently.
- Local hardware, model startup and nondeterminism can change latency and scores. Record actual outcomes and configuration; do not promise 14/15.
