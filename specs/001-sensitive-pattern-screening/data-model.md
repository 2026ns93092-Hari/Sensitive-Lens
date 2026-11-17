# Data Model: Sensitive Pattern Screening

Control-plane entities reside in SQLite at `data/sensitive-lens.db` in WAL mode. Bulk synthetic records are streamed as JSONL and are not accumulated in unbounded in-memory arrays. Names below describe logical entities; migrations should use kebab-case SQL identifiers consistently with the project conventions.

## Entities

### Execution Specification

- **Identity**: stable string `id`.
- **Fields**: `name`, `part` (`1A` or `1B`), `status` (`draft` or `locked`), `createdAt`, nullable `lockedAt`, optional integer `seed`, selected patterns, `demoVolumes`, per-pattern `linkageRequirement`, `actionPolicy`, and tool assignments.
- **Relationships**: owns selected Pattern Reference entries and may be referenced by many Generation Runs.
- **Rules**:
  - Drafts may be edited and validated.
  - Locking requires valid pattern/policy/tool assignments; locked execution choices are immutable.
  - Changes after lock require a new draft.
  - Only a locked specification may be used for identification or generation.
  - Part 1A must keep AI disabled.

### Pattern Reference

- **Identity**: workbook `patternId` (`HC-004`, `HC-009`, `HC-015`, `HC-025`, `HC-046`, `HC-049`, `HC-058`, `HC-059`).
- **Fields**: canonical name, definition, `linkageRequirement`, `actionPolicy`, workbook `detectionApproach`, supported identification parts, and generation representation constraints.
- **Relationships**: referenced by specifications, tool assignments, generated records, and evaluation labels.
- **Rules**: seed data mirrors the workbook; specification snapshots preserve the selected values at lock time. HC-059 Part 1A generation is a text description; its approved Part 1B identification route requires vision-capable input.

### Tool Assignment

- **Identity**: specification ID plus pattern ID and assignment key.
- **Fields**: tool ID, tool version, configuration reference (never credentials), increment, and approval status.
- **Relationships**: belongs to a locked Execution Specification and Pattern Reference.
- **Rules**: execution uses only approved locked assignments and never silently substitutes a tool. Part 1A assignments are deterministic. Part 1B model calls go through the approved adapter.

### Generation Run

- **Identity**: stable string `id`.
- **Fields**: `specId`, status (`queued`, `running`, `completed`, `failed`), requested/generated counts, per-pattern requested volumes, seed, timestamps, state counts, and manifest reference.
- **Relationships**: references one locked Execution Specification; owns Synthetic Records and Findings.
- **Rules**: requested Part 1A demo set totals 65 (HC-015/046/059: 5 each; HC-004/009/025/049/058: 10 each). Run state and counts must reconcile to output records and manifest.

### Synthetic Record

- **Storage**: streamed JSONL record; may be indexed by identity and run in control-plane tables as needed, but full bulk payload remains stream-oriented.
- **Fields**: stable `recordId`, `runId`, `patternId`, seed/template version, synthetic payload, validation summary, and lifecycle state.
- **Lifecycle**: `generated` → `validated` → `releasable`; any failed check transitions to `quarantined`. A quarantined record can become releasable only after correction and successful revalidation.
- **Rules**: synthetic-only; Part 1A HC-059 records contain text descriptions and no vision artifact. Export includes releasable records only.

### Finding

- **Identity**: stable string `id`.
- **Fields**: `runId`, `recordId`, check identifier, failure/result details safe for the permitted synthetic context, creation timestamp, and current review summary.
- **Relationships**: belongs to a run/record and has append-only Review Dispositions.
- **Rules**: findings are append-only; recording a disposition does not itself alter a failed record into a releasable record.

### Review Disposition

- **Identity**: stable string `id`.
- **Fields**: `findingId`, reviewer, disposition (`accepted`, `rejected`, or `corrected`), optional note, timestamp.
- **Relationships**: references one Finding; multiple disposition events may be appended over time.
- **Rules**: append-only audit history. `corrected` records an action, not successful validation; a separate successful revalidation is required for release.

### Evaluation Label and Evaluation Result

- **Evaluation Label fields**: stable ID, synthetic example reference, expected pattern set, author/reviewer identities or roles, label status.
- **Evaluation Result fields**: evaluation-set version, increment, pattern, route, evidence type (`mock` or `live`), expected and predicted sets, pass/fail, and outcome reason.
- **Rules**: author and independent reviewer are distinct; unresolved label disagreements are excluded. Held-out items are separate from examples used to write rules. Abstentions, timeouts, unresolved predictions, or mismatches fail; unsupported patterns are reported as unsupported and carry no accuracy claim. Report accuracy per supported pattern and route.

### Export Manifest

- **Identity**: stable manifest ID associated with a run/export version.
- **Fields**: `recordCount`, SHA-256 digest, tool versions, completion timestamp, JSONL location, and reconciliation status.
- **Relationships**: belongs to one Generation Run.
- **Rules**: output is staged and finalized only after successful write; restart recovery recomputes count and digest and records mismatch explicitly.

## Storage and State Integrity

- SQLite is the source of truth for specifications, locks, runs, findings, dispositions, reference data, evaluation metadata, and manifest metadata.
- Every table uses stable identifiers and explicit foreign-key relationships; migrations are versioned and run via `db:migrate`.
- Record content and export JSONL remain synthetic. Logs record identifiers, states, and counts, not content.
- No SQLite transaction remains open while a model adapter is called.
- Detailed authentication, retention, and audit retention duration remain unspecified by the approved requirements.
