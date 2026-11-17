# Implementation Plan: Part 1A Harness Evidence

**Branch**: `main` | **Feature**: `003-part1a-harness-evidence` | **Date**: 2026-11-14 | **Spec**: [spec.md](./spec.md)

**Input**: Approved feature specification and the user's choice of curated, reviewed Part 1A checks with controlled synthetic output.

## Summary

Provide an opt-in, local developer workflow that runs a curated Part 1A Vitest check and records safe, actual outcomes. Preserve immutable evidence for the original failure and each rerun, link a developer-supplied issue and fix to the failure, and produce a human-readable summary. Provide a clearly labelled simulation using a test-only synthetic subject; no Part 1A production data, Part 1B files, or live application behavior are changed. Do not claim a historical defect, automatic repair, or human approval.

## Technical Context

**Language/Version**: Node.js >=22 and TypeScript or existing Node ES modules, matching the root tooling.

**Primary Dependencies**: Existing Vitest, Node.js built-ins, and existing repository validation helpers where appropriate; no new test framework or workspace.

**Storage**: Per-trail append-only evidence files beneath ignored `data/harness-evidence/`; no changes to application SQLite, JSONL records, or Part 1B evidence. The directory is local, so users must explicitly preserve it if they need to share it.

**Testing**: Vitest tests beside the new scripts; targeted tests followed by the required root `npm run check`. Tests use synthetic inputs and temporary directories.

**Target Platform**: Local Node-supported development environments, including Windows PowerShell.

**Project Type**: An opt-in repository developer workflow, not an app API, service, or new application.

**Performance Goals**: No specified latency target. A check must finish and evidence writes must fail explicitly on errors; do not impose an arbitrary test timeout that changes existing test behavior.

**Constraints**: Capture only curated check identities and approved synthetic diagnostics; never write, print, or persist unknown raw output. Reject unsafe/unrecognized output explicitly. Treat all generated evidence as synthetic-only and no secrets. A check's result is determined by the actual Vitest run, not by a user-provided status. Original and subsequent runs are preserved, and only a completed relevant rerun can verify a fix.

**Scale/Scope**: One explicitly selected curated check per capture, multiple independently identified trails and reruns. Initial scope includes an S02-related lock check and a labelled test-only demonstration. The S02 sensor as a whole is not claimed to pass from a single targeted check.

## Constitution Check

| Principle | Planning assessment |
|---|---|
| 1. Specification-first | The user approved the specification, plan, and tasks. This developer check workflow does not bypass the application's locked-specification execution boundary. |
| 2. Phased AI | No AI or model calls; Part 1A remains deterministic and Part 1B remains unchanged. |
| 3. Honest results | Preserve actual failure, pass, incomplete, and capture-error outcomes; simulation is explicitly labelled. |
| 4. Governed data | Only controlled synthetic output is allowed; evidence files are separate from application findings and do not change lifecycle or release. |
| 5. Security | Suppress raw child output and reject unknown or unsafe output before file or console display; no secrets, real/personal data, or external service. No API inputs are added. |
| 6. Quality | Use Vitest only, map each requirement to focused tests, and run `npm run check` before implementation tasks are considered complete. No UI is added. |
| 7. Engineering | Preserve existing workspaces and conventions; use a small opt-in script under `scripts/`, not a new application or service. |
| 8. Persistence | Existing application control-plane SQLite and manifest logic remain untouched. Local developer evidence is not application control-plane state or bulk record export. No database/model calls are added. |
| 9. Contract | No REST/API or OpenAPI changes. The proposed developer command contract is documented separately. |

**Before research**: No planned constitution violation; feature approval was a prerequisite to implementation.

**After design**: Same assessment. Tests must verify fail-closed output handling and unchanged application/Part 1B behavior; passing tests alone cannot establish that arbitrary text is safe.

## Project Structure

### Documentation (this feature)

```text
specs/003-part1a-harness-evidence/
  spec.md
  plan.md
  research.md
  data-model.md
  contracts/README.md
  quickstart.md
  tasks.md                 # generated later
```

### Source Code (repository root)

```text
scripts/
  harness-evidence.ts              # proposed opt-in command
  harness-evidence.test.ts         # proposed focused tests
  harness-evidence-demo.test.ts    # proposed curated synthetic check
  harness-evidence-demo-subject.ts # proposed test-only subject
backend/src/modules/specifications/specification-lock.test.ts
harness/harness-rules.md
harness/feedback-sensor.md
data/harness-evidence/             # ignored local runtime evidence
```

**Structure Decision**: Keep the wrapper and its tests in existing `scripts/`; use the existing root Vitest configuration and existing lock test. The test-only demonstration subject is never imported by the application. Update harness documents without renumbering existing rules or sensors. No application database, route, frontend, or Part 1B changes.

## Design and Verification

1. Define a small registry of permitted checks. Each has a stable check ID, fixed Vitest selector, expected test identities, and a reviewed set of exact, synthetic diagnostic strings. Include a relevant existing S02 lock test and a dedicated simulation check. Unknown checks or output fail closed.
2. Execute the selected check as a child using the installed Vitest runner and a dedicated reporter that emits structured results on a captured pipe. Do not inherit raw stdout/stderr, write an unreviewed report file, or echo child output. Capture in memory with a bounded limit; overflow, malformed reports, child spawn failure, abnormal termination, and interruption yield an explicit incomplete/capture error, never a pass.
3. Before any evidence file or displayed detail is written, accept only the fixed registry identifiers, known-safe diagnostic strings exactly matching the observed result, bounded numeric values and timestamps. Do not assume the existing credential scanner detects all personal data or all secrets. An unrecognized diagnostic is rejected with a generic safe error, not reproduced. Capture an actual safe failure message rather than inventing or substituting one. Manual issue/fix explanations use pre-reviewed synthetic phrases selected from the curated scenario's approved vocabulary; unrecognized input is rejected without echoing it. This initial scope deliberately does not support arbitrary free-text failure capture.
4. Record a unique run ID, timestamp, check ID and selector, test identity, actual completed status, safe failure detail, exit status, simulation flag, and a hash of the check definition. Create files exclusively; never overwrite existing run or issue records. A successful child exit is insufficient: require the expected test identities to execute without skips, valid structured results, and consistent exit/report status.
5. Link a rerun to a failed run only for the same registered check and unchanged check definition; changing the test or selector does not count as a fix. The issue/fix record is separately supplied and linked to that failure. A passing rerun verifies the check only when it was captured after that record, all expected tests ran, and all checks for safe evidence storage succeeded. Repeated failed or incomplete runs remain visible. The verification is evidence of that check, not proof of overall correctness.
6. Generate the reviewer summary from stored records; show missing information as incomplete, simulation status prominently, and no fabricated human verdict. Derive verification from the linked records, not an editable flag. The summary references immutable run/issue files and does not overwrite or modify them.
7. For the demo, the user or agent changes only a dedicated synthetic test subject from its intentionally broken behavior to its corrected behavior; the same unchanged check fails then passes. Mark both runs simulated. Do not deliberately introduce a defect into production code, use the app database, or leave the demo fixture broken after the walkthrough.
8. Add a new stable feedforward rule and sensor using the next unused IDs after inspecting the current documents; preserve Part 1B's R18 and all existing identifiers. Document how to use the workflow and that `data/` is ignored. Add focused tests covering capture, safe output, no overwrite, interruption, repeated failures, check mismatch, skipped/zero tests, verification, simulation label, and failure-to-save behavior.

### Requirement Trace

| Requirement | Planned verification |
|---|---|
| FR-001-003 | Captured real Vitest run with actual safe failure output, pass/fail/incomplete, exclusive writes and rerun preservation tests. |
| FR-004-006 | Issue/fix record, same-check identity and unchanged-definition guard, chronological linkage, failed/aborted/skipped/unrelated rerun tests. |
| FR-007-009 | Summary rendering, explicit missing state, honest simulation labels, no invented approval or history. |
| FR-010 | Synthetic allowlist, no inherited output, unknown/prohibited data rejection, save failure, resource limits and cleanup tests; manual review of approved diagnostics. |
| FR-011-013 | Existing Vitest and curated Part 1A check, unchanged application/Part 1B regression evidence, harness and quickstart documentation review. |

## Risks and Decisions

- Safety is fail-closed: a changed or unexpected failure message stops capture until reviewed. A generic scanner cannot prove arbitrary output contains no sensitive information.
- A modified test could make an unrelated passing run appear to verify a fix. Require the same selector, expected test identities, and check-definition hash across the linked runs; never claim full product correctness.
- A simulated problem is not an independently discovered historic app defect. The demo flag is immutable and visible in each summary.
- The root test glob discovers `*.test.ts`; the demonstration test must pass by default and the intentionally broken synthetic subject must be restored after the walkthrough.
- `data/` is ignored and local. The reviewer must explicitly copy or share only reviewed synthetic evidence when persistence outside the local workspace is needed.
- The specification, plan, and tasks were approved by the user before implementation.

## Complexity Tracking

No constitution violations are planned. The additional reporter and narrowly controlled diagnostics are necessary to retain observed test outcomes without persisting or displaying arbitrary unsafe output.
