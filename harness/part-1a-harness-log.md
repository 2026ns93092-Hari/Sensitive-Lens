# Part 1A Harness Evidence

## Scope and status

Part 1A uses synthetic data and deterministic processing. The user clarified that the specification, plan and tasks were approved before Part 1A coding began; the approval date was not recorded. This corrects the earlier description that approval occurred during implementation. The independently reviewed held-out evaluation of 100 synthetic examples per supported pattern and route is deferred because an SME is unavailable, not passed. The application and deterministic tests demonstrate synthetic processing, but the specified accuracy target has not been verified and no held-out accuracy is claimed.

## Genuine harness-test portability issue

During implementation of the Part 1A evidence workflow, the following Vitest check reported one failure and four passes:

```powershell
npx vitest run scripts/harness-evidence.test.ts scripts/harness-evidence-demo.test.ts --no-color
```

The test expected a baseline with LF line endings, but the copied fixture contained CRLF. This was a real portability problem in the evidence workflow's **test**, not a defect found in Part 1A application behavior. The test output was returned to the coding agent. The agent changed the baseline comparison in `scripts/harness-evidence.test.ts` to normalize CRLF to LF; the test continued to verify the baseline subject rather than accepting arbitrary content.

The following are brief verbatim excerpts of the recorded Vitest results, not complete logs:

```text
Test Files  1 failed | 1 passed (2)
Tests  1 failed | 4 passed (5)
```

After the change, the same command was rerun:

```text
Test Files  2 passed (2)
Tests  5 passed (5)
```

The line-ending diagnosis and repair description above are summaries of the actual recorded failure and patch. They do not establish that the assignment assessor will accept a harness-test issue as an application issue.

## Separately labelled simulation

The [simulation records](./evidence/part-1a-simulation/) retain the original failed check, recorded issue/fix and later passing check. They describe a deliberately changed **test-only** subject, not a historical application defect. The simulated failure has diagnostic `SIMULATED: draft specification was accepted`; the rerun passed the same registered check after restoration. Neither this simulation nor the genuine portability issue proves that all lock-related sensors passed.

## Quality gates and limitations

The implementation quickstart records historical test, lint, type-check and secret-scan outcomes. The secret-pattern scan is not a security static-analysis gate.

The approved [SAST addendum](../specs/001-sensitive-pattern-screening/sast-addendum.md) introduced `npm run sast`, which uses the recommended `eslint-plugin-security` rules against backend source, frontend source and harness scripts. Its first run exited 1 with **107 warnings and no errors**. Findings included non-literal filesystem paths, computed property access and regular expressions reported as potentially unsafe. These are scanner findings, not individually verified vulnerabilities. No SAST pass or individual finding dispositions are claimed.

A subsequent scan also exited 1 with 107 warnings. Its [sanitized finding report](./evidence/sast-report-20261116162410549-cejncfha.json) retains rule IDs and file locations without source snippets: 77 non-literal filesystem paths, 26 computed-property warnings and four potentially unsafe regular expressions.

On 2026-11-17, the user stated that HN123 assessed the findings. Individual decisions, remediation details and an overall ACCEPT/REJECT were not supplied, so this statement is not a recorded disposition of each warning or a final verdict.

The security gate was then rerun as `npm run sast -- --format json`. It exited 1 with **107 warnings and no errors**. The [new sanitized report](./evidence/sast-report-20261117024105526-6fcb4d09.json) preserves the actual rerun results separately from the earlier report. The rerun demonstrates that the configured zero-warning gate still fails; it does not demonstrate a security pass or establish that any warning is a vulnerability.

On 2026-11-17, HN123 accepted the remaining scanner warnings as a disclosed limitation for the assignment demonstration. This is not a finding-by-finding disposition, a determination that the warnings are safe, or approval for production. The SAST gate remains failed.

The first attempted focused sensor test did not run any tests because the Vitest worker failed to start before its timeout. A later focused run initially timed out while starting the scanner subprocess; after increasing that test's timeout, `npx vitest run scripts/sast.test.ts scripts/harness-rules.test.ts --pool=threads --maxWorkers=1` passed: two files, six tests. This verifies the sensor's representative detection and safe-example behavior, not a pass of the 107-warning application scan.

The original first-generated Part 1A source snapshot has not been established. Do not present current files as that snapshot. The Part 1A held-out labels and accuracy assessment remain incomplete.

## Human verdict

**ACCEPT for demonstration only** — HN123, 2026-11-17. HN123's stated rationale is that this is a demonstration of the controls, not an effort to fix everything.

The decision acknowledges that the SAST gate still fails with 107 warnings, individual finding dispositions have not been supplied, the original generated source snapshot is not established, and the genuine repair concerns a harness test rather than an application, prompt, parser or guardrail. Independently reviewed held-out evaluation is deferred; HN123 proposed 100 held-out samples as a future evaluation control. That evaluation would not resolve the SAST findings.

Evidence referenced: this harness log, including the genuine test failure and rerun, and the [SAST rerun report](./evidence/sast-report-20261117024105526-6fcb4d09.json). For production, HN123 selected two additional controls: individually review and document SAST findings, fix confirmed issues and require a passing gate before release; and obtain an independent security review and penetration test, tracking findings to resolution. These controls are proposed, not completed. This human decision does not change the automated SAST outcome.
