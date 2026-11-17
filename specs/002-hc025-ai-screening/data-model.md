# Data Model: HC-025 Part 1B Mock Evaluation

The evaluation package uses a versioned JSON dataset and JSON evidence snapshots. It links and import-checks the requested Part 1A modules, but this evaluation-only increment does not invoke application persistence, lifecycle transitions, or export operations.

## Entities

### Evaluation Case

- **Identity**: stable `caseId`, unique within dataset version.
- **Fields**: `category`, synthetic `input`, `patternId`, expected screening or guardrail handling, expected `linkageFound`, required reasoning keywords, and adapter response mode.
- **Relationships**: belongs to one dataset version; yields one evaluation case result per harness run.
- **Rules**:
  - Dataset contains exactly 15 cases: 5 normal diagnoses, 3 historical-versus-active, 3 ambiguous abbreviations, 2 missing patient linkage, and 2 malformed-response or prompt-injection guardrail cases.
  - No real patient information is permitted.
  - Inputs are independent of Part 1A rule-authoring fixtures and generated demo JSONL.
  - Dataset records are not automatically approved clinical labels.
  - Unsupported-pattern checks are separate harness assertions and do not change the required 15-case HC-025 category totals or aggregate score.

### HC-025 Mock Result

- **Fields**: `patternId` (`HC-025`), `confidence` (0.0–1.0), `reasoning`, `linkageFound`, and `status` (`positive`, `negative`, `unsupported`), plus evaluation-only evidence mode.
- **Rules**:
  - Zod validates the model-result fields with no unrecognized properties.
  - Positive findings require confidence >= 0.85, linkage found, and Part 1B `Mask` policy.
  - `unsupported` for another pattern is produced by route handling, not misrepresented as an HC-025 adapter prediction.
  - Mock mode is explicit and makes no external requests.

### Evaluation Case Result

- **Identity**: evaluation run ID plus case ID.
- **Fields**: layer 1 schema outcome, layer 2 invariant outcome, layer 3 semantic/ground-truth outcome, expected handling, case-level pass, not-passed reason, `humanReviewRequired` report marker, elapsed time, and mock variation seed.
- **Rules**:
  - Each case receives a result even when a layer fails or times out.
  - A timeout (>5,000 ms) or malformed adapter result is a not-passed mock outcome and is marked human-review-required in the report.
  - Correctly rejecting a malformed or unsafe case and setting the review-required report marker counts as expected case handling for the aggregate score.
  - Overall acceptance requires at least 14 of 15 cases handled as expected; the calibrated demo target is 15 of 15.

### Evaluation Run Evidence

- **Identity**: run ID, phase (`initial` or `final`), and dataset version.
- **Fields**: timestamp, adapter mode, variation seed, aggregate passed/total/score, case results, harness version, and explicit mock-only limitation.
- **Relationships**: contains one result per evaluation case.
- **Rules**:
  - Initial and final snapshots are separate immutable evidence outputs.
  - `harness-log.md` records changes and includes a human verdict field initially set to `PENDING`.
  - Automation cannot set the human verdict to `ACCEPT`.

### Shared Part 1A Modules

SQLite connection, synthetic record lifecycle, and export capabilities remain owned by Part 1A. Part 1B verifies the module links/imports without defining competing entities or touching the application's user database. Product-level use is deferred.

## Evaluation State Flow

`dataset case -> mock/unsupported handling -> schema result -> invariant result -> semantic result -> case outcome -> evidence`

Any timeout or malformed response yields a not-passed mock outcome and a review-required report marker. The evaluation case may still pass its expected-handling criterion if correct rejection and marking are the expected behavior; no application review queue is created.
