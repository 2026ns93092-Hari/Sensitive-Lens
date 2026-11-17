# Part 1A: Deterministic Application

This folder is an entry point to Part 1A. The existing npm workspace remains
at the repository root; the links below point to the actual files rather than
copies. Use only synthetic data.

## Specification to evidence

| Stage | Artifact |
|---|---|
| Shared constitution | [Constitution](../.specify/memory/constitution.md) |
| Specification and clarifications | [Part 1A specification](../specs/001-sensitive-pattern-screening/spec.md) |
| Plan and tasks | [Plan](../specs/001-sensitive-pattern-screening/plan.md), [tasks](../specs/001-sensitive-pattern-screening/tasks.md) |
| Implementation and tests | [Backend](../backend/src/), [frontend](../frontend/src/) and [repository scripts and tests](../scripts/) |
| Feedforward and sensors | [Harness rules](../harness/harness-rules.md), [feedback sensors](../harness/feedback-sensor.md), [SAST configuration](../eslint.sast.config.js) |
| Results and human decision | [Part 1A harness log](../harness/part-1a-harness-log.md), [simulated records](../harness/evidence/part-1a-simulation/), [SAST rerun report](../harness/evidence/sast-report-20261117024105526-6fcb4d09.json) |

The specification records the user's clarification that the specification,
plan and tasks were approved before coding; the date was not recorded. The
separate [harness-evidence feature](../specs/003-part1a-harness-evidence/)
documents the evidence workflow.

## Run and validate

Follow the [root setup](../README.md#setup-and-checks), then start the app
from the repository root:

```powershell
$env:AI_ENABLED = 'false'
npm run dev
```

Open `http://127.0.0.1:5173`. The [recording guide](../demo-video-steps-revised.txt)
describes draft creation, lock, generation and findings. Demonstration reviewer
IDs are not actual governance approvals; label simulated approvals as such.

From the repository root, `npm run check` runs lint, type-checking and tests;
`npm run contract:check` checks the API contract; and `npm run sast` runs the
separate security gate. The last recorded SAST run failed with 107 warnings,
and HN123 accepted that failure as a demonstration limitation, not a pass.

## Evidence boundaries

- The genuine CRLF/LF failure and repair concern a harness **test**, not an
  established application defect. The separately retained lock failure is a
  labelled simulation, not historical defect evidence.
- The original generated Part 1A source and complete harness-run history have
  not been established. A new demonstration does not recreate them.
- The independently reviewed held-out evaluation of 100 synthetic examples
  per supported pattern and route is deferred; no accuracy target is claimed.
- Local application outputs under `data/` are ignored by Git. The linked
  simulation records are separate copies intended for review and submission.
