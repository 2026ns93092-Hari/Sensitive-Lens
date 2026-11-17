# Local Qwen Evaluation Quickstart

The CLI and test-only integrations are implemented. The user confirmed benchmark review and approval by HN123; the separate approval record identifies the approved bytes. No three-reviewer locked Part 1B specification or scored local-model run is claimed yet. Use synthetic data only. Existing mock reports are separate and must not be overwritten.

## 1. Review and freeze the benchmark

Start PowerShell in `Part-1B` and inspect `evals/local-qwen-v1.json`. Review all 15 cases, expected outcomes, the shared and case-specific safety vocabulary and every semantic concept group. The reviewer must actually approve the exact file; this is not an SME-reviewed accuracy dataset.

The draft benchmark treats clinical information linked to a synthetic subject as in scope, including the historical and family-history examples. Review those decisions against the HC-025 definition before approval; they differ from the historical mock's active-diagnosis assumptions.

The initial approval record has been created. For a future benchmark version, after actual review, create its separate approval record once, adjusting the filenames:

```powershell
Set-Location -LiteralPath 'C:\Users\DELL\OneDrive\Desktop\Harish\Sensitive Lens\Part-1B'
notepad .\evals\local-qwen-v1.json
$reviewer = Read-Host 'Actual benchmark reviewer identifier'
if ([string]::IsNullOrWhiteSpace($reviewer)) { throw 'Reviewer identifier is required.' }
$hash = (Get-FileHash -LiteralPath .\evals\local-qwen-v1.json -Algorithm SHA256).Hash.ToLowerInvariant()
$approval = [ordered]@{ sha256 = $hash; reviewer = $reviewer; reviewedAt = (Get-Date -Format 'yyyy-MM-dd') }
New-Item -ItemType File -Path .\evals\local-qwen-v1.approval.json -Value ($approval | ConvertTo-Json) -ErrorAction Stop | Out-Null
```

Do not run these approval commands until the review has actually happened. The command refuses to overwrite an existing approval file. Changing the benchmark after approval invalidates its hash; create and review a new version instead of changing expected results to make a run pass. The initially drafted ambiguous case expects `unsupported`, which is unresolved and counts as not passed; the 15-case threshold remains 14.

## 2. Create and lock a Part 1B execution specification

Ollama must be running locally with `qwen2.5:1.5b`. Stop the Part 1A server first if it occupies the backend port. In a backend PowerShell terminal:

```powershell
Set-Location -LiteralPath 'C:\Users\DELL\OneDrive\Desktop\Harish\Sensitive Lens'
$env:AI_ENABLED = 'true'
$env:PART_1B_QWEN_ENABLED = 'true'
npm run dev --workspace backend
```

In another PowerShell terminal, create the draft:

```powershell
$body = @{ name = 'Synthetic HC-025 local evaluation'; part = '1B'; patterns = @('HC-025'); demoVolumes = @{ 'HC-025' = 0 }; toolAssignments = @{ 'HC-025' = @('T09') } } | ConvertTo-Json -Depth 8
$spec = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:3000/api/specifications' -ContentType 'application/json' -Body $body
$specId = $spec.id
$specId
```

Have three distinct actual reviewers in the domain/clinical, privacy and governance roles review and approve that draft. Only after each has genuinely approved, enter their identifiers:

```powershell
$domainReviewer = Read-Host 'Actual domain/clinical reviewer identifier'
$privacyReviewer = Read-Host 'Actual privacy reviewer identifier'
$governanceReviewer = Read-Host 'Actual governance approver identifier'
$reviews = @{ approvals = @(
  @{ role = 'domain_sme'; reviewerId = $domainReviewer; decision = 'approved' }
  @{ role = 'privacy_reviewer'; reviewerId = $privacyReviewer; decision = 'approved' }
  @{ role = 'governance_approver'; reviewerId = $governanceReviewer; decision = 'approved' }
) } | ConvertTo-Json -Depth 8
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/api/specifications/$specId/lock" -ContentType 'application/json' -Body $reviews
```

Do not invent reviewers or decisions. If a required reviewer is unavailable, stop before model execution. The locked application policy is `Review`; `Mask` is only a simulated benchmark rule and performs no record action.

## 3. Run the CLI

In a PowerShell terminal:

```powershell
Set-Location -LiteralPath 'C:\Users\DELL\OneDrive\Desktop\Harish\Sensitive Lens\Part-1B'
$env:AI_ENABLED = 'true'
$env:PART_1B_QWEN_ENABLED = 'true'
$specId = Read-Host 'Locked Part 1B specification ID'
npm run local -- list
npm run local -- run --spec $specId --case QWEN-001
npm run local -- eval --spec $specId
```

The CLI checks the approved benchmark hash and the locked SQLite route before each model call. Requests use the local loopback Ollama service with a 60-second timeout; there is no mock fallback. An unknown case, missing approval, wrong specification or disabled opt-in blocks execution. A generated response must pass the safety vocabulary before it is displayed or saved; unknown wording is suppressed and counted as not passed, even if harmless.

Each run saves a unique report in `Part-1B/evidence/local-model/reports/`. The report contains actual safe output or an error, all three layer outcomes, model settings and the pending human verdict. Failed, timed-out, unsupported and interrupted cases do not become passing classifications. The semantic check uses reviewed concept alternatives, not exact whole-response matching, but it is a limited heuristic and may reject valid paraphrases.

## 4. Test and review evidence

```powershell
npm test
npm run typecheck
```

These are deterministic tests with injected responses, not live model results. From the repository root, run `npm run check` and the separate `npm run sast` gate; a failing SAST scan is not a pass. Do **not** run `npm run check --prefix Part-1B`: its mock evaluation can overwrite historical mock evidence.

Latest implementation validation: root `npm run check` passed 59 test files and 163 tests; `npm run lint --prefix Part-1B` and `npm run typecheck --prefix Part-1B` passed; `npm test --prefix Part-1B` passed 8 files and 40 tests; `npm run secrets:scan` and `npm run docs:check` passed. The root check includes the backend control-plane tests. These results do not include a live Qwen run or a passing SAST gate.

The real benchmark is `Part-1B/evals/local-qwen-v1.json`; the old `Part-1B/evals/dataset.json` and `Part-1B/evidence/initial-generation/` and `final-generation/` remain mock evidence. Include both explicitly labelled locations in the submission. Preserve first-generation component sources and hashes, actual reports, and any exact safe agent feedback, actual fix and same-gate unchanged-benchmark rerun. Do not invent a failure or recreate unavailable history.

Review saved evidence for safety before submission. A real human records ACCEPT or REJECT, date, evidence reviewed, rationale, limitations, residual risks and a further production control in `Part-1B/evidence/local-model/harness-log.md`. A passing automated score is not a human decision or clinical validation.

## Requirement-to-test trace

| Requirement | Verification |
|---|---|
| FR-001–005, FR-017–019 | `src/local-cli.test.ts`, `src/ollama-adapter.test.ts`, `src/control-plane.test.ts` and backend lock/route tests |
| FR-006–010, FR-021 | `src/local-benchmark.test.ts` and `.harness/local-evaluation.test.ts`; benchmark approval is recorded, but actual model results remain pending |
| FR-011–015, FR-020 | `.harness/local-evidence.test.ts`, immutable source snapshots, actual reports and reviewer-owned log |
| FR-016 | This quickstart and the CLI contract |
