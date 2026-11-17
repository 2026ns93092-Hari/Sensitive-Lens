# Developer Workflow Contract

This is a local developer command and evidence contract, not an application API.

## Commands

From the repository root, use `npm run --silent harness:evidence -- <action> ...`. The `--silent` flag prevents npm itself from echoing command arguments. Never put sensitive information in command arguments.

| Action | Required inputs | Result |
|---|---|---|
| `capture` | `--check <registered-check-id>`; optional `--trail <trail-id>` for a rerun | Execute the fixed check, record its actual safe result, and print the run ID plus safe status. A captured failure also starts a new trail unless a trail is supplied; a standalone pass is retained without inventing a failure. |
| `record-fix` | `--trail <trail-id>`, `--issue <approved-issue-id>`, `--fix <approved-fix-id>` | Append an explicitly supplied issue/fix record linked to the original failure. IDs resolve to reviewed synthetic descriptions; arbitrary free text is rejected. |
| `show` | `--trail <trail-id>` | Show a safe readable summary, original and rerun references, simulation label, and derived verification state. |

Registered checks include `s02-lock` for the existing lock test and `simulation-lock` for the synthetic demonstration. The simulation's approved issue and fix IDs are `simulated-draft-allowed` and `simulated-draft-rejected`. For `s02-lock`, the reviewed diagnostic covers only a lock accepting an AI-enabled Part 1A configuration; its issue/fix IDs are `ai-enabled-lock-accepted` and `ai-enabled-lock-rejected`. Other failures, issues or corrective changes require review and a registry update rather than an invented description. A developer must select descriptions that truthfully match the observed issue and corrective change; simulation IDs cannot be used to claim a real historical defect.

## Command Outcomes

- Completed passing check and successful evidence capture: exit 0.
- Completed failing check and successful evidence capture: non-zero; output includes safe IDs and the failure status.
- Interrupted/incomplete execution, unsupported selection, changed check, unrecognized diagnostic, unsafe input, or persistence failure: non-zero with a generic safe error; no unsafe output is displayed or saved.
- A rerun for a different check or changed check definition is rejected for verification and cannot overwrite earlier records.
- A zero-test, skipped, malformed, conflicting, or unexpectedly terminated run is incomplete, not passed.
- A recognizable but incomplete report is retained as incomplete. A spawn error, interruption, unsafe output, or unreadable report is reported as a capture error and cannot verify a fix.

## Evidence and Safety

Evidence lives below `data/harness-evidence/<trail-id>/`. Unique run and issue/fix records are created exclusively, with stable references, actual safe outcomes, timestamps, check identity and simulation marker. A summary is derived from these records. The exact serialization is an internal implementation detail, but records must validate against [data-model.md](../data-model.md).

Only curated check selectors, known test identities, reviewed literal synthetic diagnostics, and approved issue/fix phrases may be emitted or saved. The wrapper captures child output in memory and rejects any unrecognized or prohibited content before it reaches disk or the console. It must not merely run a best-effort credential scan on arbitrary raw output. Test messages that cannot be safely represented result in an explicit capture error.

The workflow does not make an automated repair, record a human verdict, notify a reviewer, or certify an entire sensor from a targeted test.
