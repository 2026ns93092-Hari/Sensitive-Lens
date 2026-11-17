# Data Model: Part 1A Harness Evidence

Evidence belongs to the local development workflow, not to application findings or the Part 1A SQLite control plane. File structure and command behavior are specified in [contracts/README.md](./contracts/README.md).

## Curated Check Definition

- **Fields**: stable check ID, fixed selector, expected test identities, check-definition hash, simulation flag, and reviewed allowed synthetic diagnostic values.
- **Rules**: definitions are maintained in source, not supplied as arbitrary shell commands. A changed selector or test definition is a different verification basis. The registry must explicitly identify simulated checks.

## Check Run

- **Identity**: unique run ID, generated for each attempt.
- **Fields**: check ID and fixed selector, test identity, definition hash, start and completion times where available, outcome (`passed`, `failed`, `incomplete`), child exit status when available, approved actual failure output when available, and simulation flag.
- **Rules**: only an actual completed test execution can pass. A failure is retained only with a recognized actual synthetic diagnostic; unsafe, unexpected, missing, oversized, or unparseable output produces an explicit capture error without persisting or displaying that output. An abnormal or interrupted run is incomplete, not passed. A run file is exclusively created and never replaced.

## Issue and Fix Record

- **Identity**: unique record ID and reference to an existing failed run.
- **Fields**: timestamp, selected reviewed synthetic issue and fix descriptions, simulation flag inherited from the check, and check ID.
- **Rules**: descriptions must be explicitly supplied from the curated approved vocabulary, not inferred. Missing descriptions leave the trail incomplete. Unknown text is rejected without echoing it. No human approval is implied.

## Evidence Trail

- **Identity**: unique trail ID associated with an original failed run.
- **Relationships**: one original failed run, zero or more immutable issue/fix records and reruns, each linked to that failure.
- **Verification**: derived from a complete issue/fix record and a later, completed passing rerun of the same check with the same selector, definition hash, and expected executed tests. Any missing, changed, skipped, failed, or incomplete rerun cannot verify the fix.
- **Rules**: all reruns remain individually accessible. Each captured record identifies whether it is a simulation. The summary is a derived view and cannot change source records.

## Boundaries

- Unknown or unsafe child output never enters evidence files or console output. A safe, explicit error communicates that capture failed.
- Exclusive file creation prevents accidental replacement; it does not provide cryptographic tamper-proofing against a person with filesystem access.
- Local evidence is ignored by Git and is not automatically backed up, published, or shared.
- Evidence records cannot change the app's run, findings, lifecycle, database, or Part 1B state.
