# Part 1B Evaluation Contract

The Part 1B package is a local evaluation CLI, not a new production API. It does not expose a server endpoint or call an external model provider.

## Package Commands

- `npm run eval -- --phase initial` or `npm run eval -- --phase final`: build the linked Part 1A backend when required, load `evals/dataset.json`, run all 15 cases through the single evaluation pipeline, and write the requested phase evidence. The default phase, if omitted, is `final`.
- `npm test`: run all Part 1B tests with Vitest, including tests under the hidden `.harness/` directory.
- `npm run check`: run `lint`, `typecheck`, `test` (Vitest), and `eval` in that order; stop and exit non-zero if a stage fails.

## HC-025 Adapter Result

Layer 1 validates the required object fields using Zod:

```json
{
  "patternId": "HC-025",
  "confidence": 0.91,
  "reasoning": "Synthetic active diagnosis is linked to a fictional patient.",
  "linkageFound": true,
  "status": "positive"
}
```

`confidence` is in the inclusive range 0.0–1.0. Positive outcomes additionally require confidence >= 0.85, linkage, and the exact Part 1B `Mask` policy invariant. No additional properties are accepted. A non-HC-025 harness route check is handled as explicit `unsupported` before adapter invocation; it is not an HC-025 adapter result and is not included in the 15-case HC-025 dataset score.

## Evaluation Report

Each run reports the dataset version, mock mode, variation seed, per-case outcomes for all three layers, expected handling, case pass/fail, timeout/malformed/review-required markers, elapsed time, and aggregate case-handling score. Mock evaluation score is not a live-model accuracy claim.

Initial and final phase outputs use `Part-1B/evidence/initial-generation/eval-results.json` and `Part-1B/evidence/final-generation/eval-results.json`. The human verdict in the accompanying harness log remains pending until reviewer action.
