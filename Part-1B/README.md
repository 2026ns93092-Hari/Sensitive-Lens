# Part 1B: Local Model and Evaluation

Part 1B provides a curated synthetic-case CLI that calls local Ollama with
`qwen2.5:1.5b`. Its evaluation checks model outputs using structural, invariant
and semantic layers. It has no silent mock fallback.

## Specification to evidence

| Stage | Artifact |
|---|---|
| Shared constitution | [Constitution](../.specify/memory/constitution.md) |
| Real-model specification and clarifications | [Specification](../specs/004-local-qwen-evaluation/spec.md) |
| Plan and tasks | [Plan](../specs/004-local-qwen-evaluation/plan.md), [tasks](../specs/004-local-qwen-evaluation/tasks.md) |
| CLI, model request and prompt | [CLI](./src/local-cli.ts), [Ollama adapter and prompt](./src/ollama-adapter.ts) |
| Benchmark and review | [15-case local benchmark](./evals/local-qwen-v1.json), [approval record](./evals/local-qwen-v1.approval.json) |
| Harness and tests | [Evaluation and evidence code](./.harness/), [source and tests](./src/) |
| Real-model evidence and decision | [Local-model harness log](./evidence/local-model/harness-log.md), [initial source snapshots](./evidence/local-model/initial-source/), [source changes](./evidence/local-model/source-changes/) |
| Historical mock only | [Mock log](./evidence/harness-log.md), [mock dataset](./evals/dataset.json), [initial report](./evidence/initial-generation/eval-results.json), [final report](./evidence/final-generation/eval-results.json) |

The Qwen specification, plan and tasks are approved for implementation. The
benchmark approval by HN123 is separate from the required three-reviewer
execution-specification lock.

## Run and validate

Install dependencies as described in the [root guide](../README.md#setup-and-checks).
From the repository root, run deterministic tests without invoking a model:

```powershell
npm run lint --prefix Part-1B
npm run typecheck --prefix Part-1B
npm test --prefix Part-1B
npm run local --prefix Part-1B -- list
```

For a real model run, use the [local Qwen quickstart](../specs/004-local-qwen-evaluation/quickstart.md)
or [recording guide](../demo-video-steps-revised.txt). They require Ollama,
the reviewed benchmark, explicit opt-in flags and a locked HC-025/T09 Part 1B
specification approved by three distinct actual reviewers. The quickstart and
recording guide include local Windows paths; adjust them on another machine.

The CLI stores a unique safe report for each real run under
`evidence/local-model/reports/`. Unknown or unsafe model text is suppressed;
the safety vocabulary and semantic heuristics can reject harmless wording.
The application policy is `Review`; `Mask` is a separate simulated benchmark
rule and does not perform an application record action.

Do not run `npm run check --prefix Part-1B` or the mock evaluation merely to
view historical results: these can overwrite the existing mock reports.

## Evidence boundaries

- The historical 13/15 and 15/15 scores are **mock** expected-handling
  results, not Qwen or clinical accuracy results.
- The real-model execution lock, scored model run and human verdict are
  pending. The locally created draft is in the Git-ignored SQLite database;
  it is not itself a reviewer approval or a shared report.
- A model score does not establish clinical validity, calibrated confidence,
  safety in production or human acceptance.
