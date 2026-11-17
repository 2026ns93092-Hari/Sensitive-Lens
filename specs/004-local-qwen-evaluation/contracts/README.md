# CLI and Evidence Contract

The CLI is implemented with injected-response tests. Run model actions only after benchmark review and a three-reviewer locked execution specification.

From `Part-1B`, the planned entry point is `npm run local -- <action>`.

| Action | Input | Behavior |
|---|---|---|
| `list` | none | List reviewed, frozen synthetic benchmark case IDs and categories. |
| `run --spec <locked-id> --case <id>` | locked Part 1B spec ID and one known curated case ID | Validate the locked approved T09 route before calling local Qwen; show only actual safe output and validated outcome. |
| `eval --spec <locked-id>` | locked Part 1B spec ID | Validate the same lock, run the approved frozen benchmark with Qwen, save a unique report and display the actual threshold result. |

The CLI always targets `http://127.0.0.1:11434` and model `qwen2.5:1.5b` by default. A future selection option, if added, must select an available local model only and must be specified and tested; no remote URL or mock fallback is accepted. A model request is aborted after 60 seconds.

Model actions require `AI_ENABLED=true` and `PART_1B_QWEN_ENABLED=true`. The same switches explicitly permit creation of the HC-025 T09 Part 1B draft through the backend; the default remains disabled. The exact approved benchmark bytes must match a separately recorded reviewer/date/hash approval.

The strict output contract is `{patternId: "HC-025", confidence: number in [0,1], reasoning: nonempty string, linkageFound: boolean, status: "positive" | "negative" | "unsupported"}` with no additional fields. Positive outputs below 0.85 or without linkage are not accepted. The fixed `Mask` policy is evaluated independently, not supplied by an untrusted model.

Case results report actual safe output or a distinct error, schema/invariant/semantic layer states, expected-handling status and independently derived review marker. Incomplete/failed cases remain in the score denominator. A 15-case benchmark requires 14 passing cases. A report is an automated result, not a human verdict or clinical accuracy claim.

The locked HC-025 application policy remains `Review`; `Mask` is a separate simulated benchmark invariant and no application record action is performed. Three actual distinct role approvals are required. Missing, draft, wrong-part or unapproved T09 specifications stop execution before a model call.

Reasoning must satisfy the bounded, pre-reviewed shared synthetic-safe vocabulary plus case-specific additions before it is displayed or saved. Unknown or prohibited text is suppressed with an explicit safe error; no raw output is written to a temporary file. The independently reviewed semantic rubric uses per-case concept groups with accepted alternatives, rather than matching one entire response. Both controls can conservatively reject harmless wording; a reviewed vocabulary alone cannot prove every combination safe.

Existing mock commands and evidence remain separately labelled and unchanged. Injected failures are test fixtures and not model-generated evidence. Runs use unique exclusive report files; storage errors are explicit.

Preserve the safe first-generation source and hashes of each component before its first harness assessment, then retain actual changes and same-gate reruns if a genuine failure occurs. Record actual safe feedback sent to the agent, never invented history. The reviewer-owned verdict includes evidence references, limitations, residual risk, rationale and a further production control.

Requirement-to-test mapping is in [quickstart.md](../quickstart.md). The benchmark approval is recorded separately; the real-model run and final verdict remain pending until performed.
