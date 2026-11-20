# Sensitive Lens

Sensitive Lens demonstrates specification-driven development and harness
controls with synthetic data. Part 1A is a deterministic application; Part 1B
adds a local Qwen CLI and a separate evaluation harness. Neither is a clinical
or production system.

## Submission navigation

| Area | Start here | Source and evidence |
|---|---|---|
| Part 1A | [Part 1A guide](./Part-1A/README.md) | [Backend](./backend/), [frontend](./frontend/), [harness](./harness/) and [evidence log](./harness/part-1a-harness-log.md) |
| Part 1B | [Part 1B guide](./Part-1B/README.md) | [Local-model source](./Part-1B/src/), [evaluation harness](./Part-1B/.harness/) and [local-model log](./Part-1B/evidence/local-model/harness-log.md) |
| Shared governance | [Constitution](./.specify/memory/constitution.md) | [Specifications and plans](./specs/) and [harness rules](./harness/harness-rules.md) |

Part 1A is not physically contained in the `Part-1A` directory: its guide
links to the existing shared source, tests, harness and evidence. Part 1B
also uses the shared backend. This preserves the working npm workspace rather
than duplicating or moving code.

## Setup and checks

Prerequisites: Node.js 22 or later, npm, and a working local build environment
for the SQLite dependency. From the repository root:

```powershell
npm ci
npm ci --prefix Part-1B
npm run check
npm run contract:check
npm run secrets:scan
```

`npm run check` runs root lint, type-checking and tests. Part 1B's separate
deterministic code checks can be run with:

```powershell
npm run lint --prefix Part-1B
npm run typecheck --prefix Part-1B
npm test --prefix Part-1B
```

Part 1B has two distinct evaluation paths, with different evidence status:

- **Synthetic mock calibration (completed):** the seeded 15-case run scored
  13/15 before calibration and 15/15 afterward. These are deterministic
  expected-handling results, not Qwen or clinical-accuracy results. See the
  [initial report](./Part-1B/evidence/initial-generation/eval-results.json),
  [final report](./Part-1B/evidence/final-generation/eval-results.json) and
  [mock harness log](./Part-1B/evidence/harness-log.md).
- **Local Qwen model:** Before running `demo-qwen`, a separate Part 1B
  HC-025/T09 execution specification must already be locked after approval by
  three distinct actual reviewers. The lock process is shown in the Part 1A
  demo; `demo-qwen` reuses the already locked Part 1B specification and does
  not repeat the lock steps. It then runs all 15 reviewed synthetic cases
  against local `qwen2.5:1.5b` through Ollama and saves a unique report. No
  scored real-model benchmark run is currently recorded; the mock scores must
  not be presented as Qwen results. See the
  [local-model harness log](./Part-1B/evidence/local-model/harness-log.md).

The separate Part 1A static-security gate is `npm run sast`. The recorded
2026-11-17 run **failed** with 107 warnings; see the [SAST report](./harness/evidence/sast-report-20261117024105526-6fcb4d09.json).
Warnings are not individually established vulnerabilities or confirmed safe.
The secret-pattern scan is not a substitute for SAST or human security review.

Do not run `npm run check --prefix Part-1B` or the mock evaluation commands
when preserving the historical mock reports: they can overwrite those reports.

## Run the applications

For Part 1A, from the repository root:

```powershell
$env:AI_ENABLED = 'false'
npm run dev
```

Open `http://127.0.0.1:5173`. See the [Part 1A guide](./Part-1A/README.md)
for the specification, run and findings workflow.

The real Part 1B CLI additionally requires a local Ollama service,
`qwen2.5:1.5b`, the reviewed benchmark and a locked Part 1B execution
specification approved by three distinct actual reviewers. Follow the
[Part 1B guide](./Part-1B/README.md) and its linked quickstart; do not invent
reviews or treat the mock as a live-model result.

## Current limitations

- Part 1A's independently reviewed held-out evaluation is deferred; its
  specified accuracy target is not verified. The original generated source
  and complete historical harness-run record have not been established.
- HN123 accepted the Part 1A evidence for demonstration only. The genuine
  repaired issue was a harness-test portability issue; the separate
  failure-and-repair demonstration is explicitly simulated.
- Part 1B's real-model benchmark approval is recorded, but the three-reviewer
  execution lock, real-model evaluation and final human verdict remain pending.
  Its historical mock reports are not Qwen results.
- `data/`, including the local SQLite database and generated runs, is
  Git-ignored. New demo records or a locally created draft do not automatically
  appear in a shared repository. Review any synthetic evidence before sharing;
  never commit credentials, real patient data or local `.env` files.

These are current project limitations, not a claim that every assignment or
application acceptance criterion has been met.
