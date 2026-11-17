# Quickstart: Part 1A Harness Evidence

This guide demonstrates a deliberately introduced **simulation**, not a historical application defect. Evidence files are ignored local artifacts; nothing is automatically shared or approved.

## Prerequisites

- Node.js >=22 and installed root workspace dependencies.
- An approved specification, plan, and task list before implementation.
- Only reviewed synthetic check output and descriptions. Never insert secrets or real/personal data.
- The demonstration uses the existing repository and Vitest workflow, not a separate application or environment.

## Capture a Labelled Demonstration

1. In `scripts/harness-evidence-demo-subject.ts`, change only `return false;` to `return true;`. This deliberately makes the test-only subject accept a draft. Do not modify production application code, the test, or normal app records.
2. Run:

   ```powershell
   npm run --silent harness:evidence -- capture --check simulation-lock
   ```

   Expect a non-zero result, a safe failed-check explanation, a trail ID, and a prominent `SIMULATED` label. Save the trail ID; the failure is intentional and is not a historical app defect.
3. Correct the test-only subject by restoring `return false;`, then enter the
   trail ID printed by the failed run and explicitly record the issue and fix:

   ```powershell
   $trailId = Read-Host "Enter the trail ID"
   npm run --silent harness:evidence -- record-fix --trail $trailId --issue simulated-draft-allowed --fix simulated-draft-rejected
   ```

4. Run the same check against the same trail:

   ```powershell
   npm run --silent harness:evidence -- capture --check simulation-lock --trail $trailId
   npm run --silent harness:evidence -- show --trail $trailId
   ```

   Expect the original failure and passing rerun to remain separately accessible, the stated fix to be linked, and verification to refer only to this check. Both runs must remain labelled simulated.
5. Confirm the test-only subject is in its normal passing state. Do not delete existing evidence or app data.

## Check Boundaries

- Use `--silent` as shown: ordinary npm output can echo command arguments before the workflow runs. Never put sensitive information in command arguments.
- `capture --check s02-lock` runs only the curated existing lock check; it does not certify every S02 requirement. A passing run without a prior failure is not a historical issue.
- `s02-lock` accepts only its reviewed synthetic diagnostic for an AI-enabled Part 1A configuration being accepted for locking; the corresponding issue/fix IDs are documented in the [contract](./contracts/README.md). Other failures produce a safe capture error rather than saving arbitrary output; review and extend the registry before capturing another scenario.
- An unexpected or unsafe diagnostic, storage error, changed test, skipped test, or interrupted run must not become a verified fix. Unknown output must not be written or displayed.
- Check the summary contains no invented human verdict; review and sharing are manual.
- If an eligible genuine issue is later supported, use its actual recorded failure and a truthful, approved issue/fix description. A simulation must never be relabelled as a genuine historical issue.
- Evidence is stored under ignored `data/harness-evidence/<trail-id>/`. Share or back up only reviewed synthetic records manually. The workflow does not notify a reviewer, perform the fix, or record human approval.

## Verification Gates

Run `npm test -- scripts/harness-evidence.test.ts scripts/harness-evidence-demo.test.ts scripts/harness-rules.test.ts`, then `npm run check`, `npm run secrets:scan`, and `npm run docs:check`. Verify Part 1B and normal application data are not changed. The repository secret scan does not establish that arbitrary output is safe; the evidence workflow instead accepts only reviewed literal output.

### Results recorded during implementation

- Focused evidence, harness-rule and specification-lock tests: 4 files, 15 tests passed.
- `npm run check`: passed; 52 files, 135 tests passed, including lint and workspace type checks.
- Strict standalone type checking for the new scripts: passed.
- `npm run secrets:scan` and `npm run docs:check`: passed. Because the feature documents are untracked, their whitespace was also checked separately using `git diff --no-index --check`.
- `npm test --prefix Part-1B`: 2 files, 16 tests passed. The Part 1B evaluation command was not run, to avoid overwriting its evidence.
- During the actual simulated walkthrough, hashes of Part 1B files (excluding dependencies) and normal application data were unchanged. The test-only subject was restored byte-for-byte.
- The resulting local simulated trail is `5a0bce14-a6f4-464a-8406-5f93ce02fb60`. Its ignored evidence is local and can be lost unless explicitly backed up or shared.

## Requirement-to-test trace

| Requirement | Automated evidence |
|---|---|
| FR-001–003 | `scripts/harness-evidence.test.ts`: actual simulated failure, standalone pass, repeated runs and unchanged original record |
| FR-004–006 | `scripts/harness-evidence.test.ts`: explicit fix, pre-fix pass, repeated failure, matching passing rerun and changed-check rejection |
| FR-007–009 | `scripts/harness-evidence.test.ts`: summaries, record references, simulation label and missing failure/fix |
| FR-010 | `scripts/harness-evidence.test.ts`: unknown output and records rejected, output limit and save error |
| FR-011–012 | `scripts/harness-evidence.test.ts` and `scripts/harness-evidence-demo.test.ts`: existing Vitest runner and test-only subject; existing application regression tests run under `npm run check` |
| FR-013 | `scripts/harness-rules.test.ts`: R19/S16 and command references; documentation also requires human review |
