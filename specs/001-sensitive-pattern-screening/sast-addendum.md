# Proposed Part 1A Security Static-Analysis Gate

**Status: Approved by the user for implementation; security results pending.** This addendum is separate from the already approved Part 1A implementation. It does not change the existing held-out evaluation requirements or represent a passed security review.

## Specification

Add a repeatable, language-appropriate static security check for the Part 1A TypeScript and JavaScript source. Scan the backend and frontend source and repository-owned harness scripts, without sending source to a remote service. The check must exit unsuccessfully on configured findings or scanner errors, preserve a safe result for human review, and remain distinct from the existing credential-pattern scan. A clean run is not proof that the application is secure.

## Plan

Use the existing ESLint infrastructure with the security-focused `eslint-plugin-security`, a separate explicit configuration and an `npm run sast` command. Pin the installed version through the package lock. Enable and document the plugin's security rules and exact scanned paths; do not silently disable findings to obtain a pass. Review any false positive or proposed exception with its justification. Include a focused Vitest check using a synthetic unsafe snippet and a safe counterpart to verify that the configured command can detect a representative issue. Use local temporary test files and never run a live model.

## Tasks

- [X] After approval, add the dependency, dedicated SAST configuration and `sast` script to `package.json`, `package-lock.json` and the appropriate ESLint configuration.
- [X] Add a focused positive/negative sensor test and document its command, scope and limitations in the harness rules and feedback sensors.
- [ ] Run the gate and relevant existing quality checks; investigate findings rather than silently suppressing them. Record the actual commands and outcomes in [the Part 1A harness log](../../harness/part-1a-harness-log.md). Leave failures and review items open.

The original first-generated Part 1A implementation has not been independently recovered; do not recreate or label the current tree as that original snapshot.
