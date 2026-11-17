# Research: Part 1A Harness Evidence

## Decisions

### Check scope and output safety

- **Decision**: Capture only a small curated registry of reviewed Part 1A Vitest checks and exact synthetic diagnostics. Suppress raw child output, reject unknown content, and store only approved values derived from the actual run.
- **Rationale**: The user selected curated checks. Existing tests can emit arbitrary diagnostics; neither the existing credential scanner nor a general regular expression can establish that arbitrary text contains no real personal data or secret. Refusal is safer than retaining or displaying unknown content.
- **Alternatives considered**: Capture every test's full output or rely solely on secret-pattern scanning. Rejected because neither guarantees the specification's output-safety boundary.

### Test result capture

- **Decision**: Use the installed Vitest runner with a dedicated structured reporter, captured through a bounded in-memory pipe, with no inherited raw output or intermediate raw report file. Check exit status, completion, expected executed tests, and reporter results together.
- **Rationale**: This preserves actual check behavior and reports failures and skipped or incomplete execution honestly. Local inspection verified the existing Vitest version supports targeted runs and structured reporting. The standard JSON reporter's output-file option writes a file; it must not be used for unreviewed raw output.
- **Alternatives considered**: Save raw stdout or standard JSON reports, then scan them. Rejected because unsafe content would already have been written.

### Evidence persistence

- **Decision**: Keep uniquely named, exclusively created per-run and issue/fix records under ignored `data/harness-evidence/`, with a derived summary and references between records.
- **Rationale**: The existing layout reserves `data/` for ignored runtime outputs; separate files prevent later reruns from overwriting failure evidence and do not modify application SQLite or Part 1B results.
- **Alternatives considered**: Reuse application findings or Part 1B logs; overwrite one summary file as the sole evidence. Rejected because these represent different workflows or lose history.

### Fix verification

- **Decision**: A developer or coding agent explicitly records the issue and fix; a later completed pass of the same curated check, with unchanged check definition and all expected tests executed, verifies that check only.
- **Rationale**: The harness does not repair software, and a passing, different, skipped, or changed check is not sufficient proof that the original failure was resolved.
- **Alternatives considered**: Infer a fix from a pass or accept any subsequent successful test. Rejected as success-shaped evidence.

### Demonstration

- **Decision**: Use an intentionally broken, test-only synthetic subject exercised by a stable curated Vitest check, then correct only that subject and rerun the same check. Label both outcomes simulated and restore the subject before ending the walkthrough.
- **Rationale**: Demonstrates the capture-and-fix process without changing production behavior or representing the scenario as an actual historic defect.
- **Alternatives considered**: Break a production safeguard or fabricate a failing report. Rejected due to operational risk and evidence integrity.

### Human review and sharing

- **Decision**: Provide a locally readable summary and explicit incomplete status. Do not create a notification channel, automatic approval, or a claim that ignored local files are shared.
- **Rationale**: The feature specification excludes notification and automatic approval. A human must review and explicitly share safe evidence where required.
