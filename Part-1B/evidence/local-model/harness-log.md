# Part 1B Local-Model Harness Log

## Status

Implementation and deterministic tests are complete, but live evaluation and human verdict remain pending. The user confirmed that reviewer HN123 reviewed and approved the benchmark as written; the separate approval record identifies the exact benchmark hash and records the local date of confirmation, 2026-11-16. No Part 1B execution specification has been locked by three real reviewers, and no real-model benchmark result is claimed. First-generation component snapshots and hashes are under `initial-source/`; actual source diffs are under `source-changes/`. The existing mock reports are separate.

The draft benchmark was revised before review or any scored run: a note explicitly lacking clinical detail is a negative case, and the malformed-input example now contains enough information to classify despite an unmatched bracket. An ambiguous case remains unsupported and must count as not passed. These changes avoid treating unresolved responses as passes under the constitution; they are not based on a model result.

## Genuine development failures

### Source snapshots collected as tests

The initial focused foundation test command also discovered a preserved source-snapshot test under `initial-source/` and failed because its copied imports could not resolve. Ten selected tests passed, but the overall run failed. The agent excluded evidence snapshots from root Vitest and ESLint collection. The same focused command then passed: three files, eight tests. The snapshot contents were not changed.

### Adapter-test mock typing

The first adapter Vitest run passed its three tests, but `npm run typecheck --prefix Part-1B` failed. The actual diagnostic summary returned to the coding agent was:

```text
src/ollama-adapter.test.ts(20,12): error TS2493: Tuple type '[]' of length '0' has no element at index '0'.
src/ollama-adapter.test.ts(20,17): error TS2493: Tuple type '[]' of length '0' has no element at index '1'.
src/ollama-adapter.test.ts(22,45): error TS2339: Property 'body' does not exist on type 'never'.
```

The agent changed the test mock to `vi.fn<typeof fetch>` so its recorded calls retain the actual fetch signature. This corrects the test's TypeScript inference; no model result or scoring threshold was changed. The same type-check command then passed, and the adapter Vitest rerun passed three tests.

### CLI evaluation score typing

The initial focused CLI, evaluator and evidence tests passed nine tests, but `npm run typecheck --prefix Part-1B` failed with five `TS18046` diagnostics because `run.score` was inferred as `unknown` in `src/local-cli.ts`. The diagnostic summary was returned to the coding agent. The agent changed the CLI to compute the score from the retained results using the same `scoreResults` function. No case, rubric or threshold was changed. The same type-check command then passed; the focused test rerun passed nine tests.

### Contradictory positive reasoning

A focused evaluator test exposed a real semantic-guard defect: a positive result with the reasoning `The diagnosis is not linked to the subject.` was incorrectly marked handled as expected. The three-file run reported 12 passed and one failed test; the diagnostic said expected `false` but received `true`. This test result was returned to the coding agent.

```powershell
npx vitest run Part-1B\.harness\local-evaluation.test.ts Part-1B\.harness\local-evidence.test.ts Part-1B\src\local-cli.test.ts --pool=threads --maxWorkers=1
```

The agent added a conservative check for common explicit negations of positive linkage or clinical detail and allowed its fixed diagnostic in safe reports. This does not change benchmark labels, the threshold, or the safety boundary. It is still a limited heuristic, not general natural-language understanding. The same three-file test command then passed all 13 tests, and the Part 1B type-check passed.

## Real-model failures and repairs

None recorded. Preserve the actual safe feedback, source change and same-gate rerun against the unchanged benchmark here only if they occur.

## Human verdict

**PENDING.** After reviewing actual reports, a real reviewer must record ACCEPT or REJECT, date, evidence reviewed, rationale, limitations, residual risks and a further production control. Automation must not make this decision.
