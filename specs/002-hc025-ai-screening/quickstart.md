# Quickstart: HC-025 Part 1B Mock Evaluation

This guide validates the local mock adapter and its evaluation guardrails. This is an evaluation-only prototype: it does not provide production screening, a UI/API route, approval/lock workflow, application review queue, or live model call, and it does not establish clinical accuracy.

## Prerequisites

- Node.js >= 22 and npm.
- Root repository dependencies installed.
- Part 1A backend and its SQLite/lifecycle/export modules available locally.
- No model-provider credentials are needed.

## Run Evaluation

From the repository root, run the final calibrated evaluation:

```powershell
.\Part-1B\run-evaluation.ps1
```

For a fresh checkout, install Part 1B dependencies once before running the script:

```powershell
Push-Location Part-1B
npm install
Pop-Location
```

Use `.\Part-1B\run-evaluation.ps1 -Phase initial` to reproduce the uncalibrated initial run, or `.\Part-1B\run-evaluation.ps1 -Phase both` to run initial and final in sequence. The script enables the required mock flags for the run and restores their prior values afterward.

Expected: all 15 case results are printed or summarized; aggregate score is reported. Each result identifies mock evidence. Timeouts, malformed mock responses, and invariant failures are not passed and carry a human-review-required report marker.

Run the Part 1B combined check:

```powershell
Push-Location Part-1B
npm run check
Pop-Location
```

The check runs lint, strict typecheck, Vitest tests (including `.harness/`), and the evaluation in that order. To run just the Part 1B tests, use `npm test` from `Part-1B/`.

Evaluation refuses to call the adapter if either flag is disabled. It uses synthetic content only and makes no outbound network requests. A report's human-review-required marker is not an actual review workflow.

## Evidence and Variation

- Initial run evidence: `Part-1B/evidence/initial-generation/eval-results.json`
- Final calibrated run evidence: `Part-1B/evidence/final-generation/eval-results.json`
- Human review log: `Part-1B/evidence/harness-log.md`

The evidence records the mock variation seed. Reusing the same seed reproduces the same reasoning variation; a different seed selects another mock reasoning variation while preserving the expected outcome. The harness log's human verdict remains `PENDING` until a human reviewer records a verdict.

The initial and final runs use the same dataset. The initial result records the actual pre-calibration behavior; the final result records the actual post-calibration behavior. Only a human reviewer may enter `ACCEPT` or `REJECT` in the harness log.

`MOCK_CALIBRATED` defaults to `true`; set it to `false` only to reproduce the uncalibrated initial run. After adapter calibration, rerun with `npm run eval -- --phase final` from `Part-1B/`. Do not describe a passing mock score as live-model or clinical accuracy.

## Part 1A Regression Check

From the repository root, run:

```powershell
npm run check
npm run contract:check
npm run db:check
```

Expected: existing Part 1A tests and contracts continue to pass. Part 1B evaluation import-checks shared modules but does not reset or write the application database, invoke lifecycle/export operations, or alter Part 1A routes/defaults.
