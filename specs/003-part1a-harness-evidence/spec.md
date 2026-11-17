# Feature Specification: Part 1A Harness Evidence

**Feature Branch**: Not specified; feature directory is independent of the current branch.

**Created**: 2026-11-14

**Status**: Approved for implementation.

**Input**: User description: "Add a minimal Part 1A harness-evidence workflow. Record an actual failing check, its output, the issue and fix, and the result of the rerun. Preserve both failure and passing evidence for review. Use existing synthetic data and Vitest tooling; do not create a separate application or environment. If demonstrating an intentionally introduced issue, label it as a simulation. Do not invent historical evidence. Keep Part 1B unchanged."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Capture a failing check (Priority: P1)

A developer runs a Part 1A harness check and retains the actual outcome and relevant
failure output. A reviewer can identify what was checked, when it ran, and why it
failed without relying on the developer's recollection.

**Why this priority**: An actual, attributable failure is the starting point for
credible evidence of harness value.

**Independent Test**: Run a check that fails for a known reason, then inspect the
retained evidence and compare its outcome and failure details with the observed run.

**Acceptance Scenarios**:

1. **Given** a Part 1A check that fails, **When** its run finishes, **Then** the
   evidence identifies the check, run time, failed outcome, and relevant failure output.
2. **Given** a check that passes, **When** its run finishes, **Then** its outcome is
   recorded as passed and is not presented as evidence of a prior failure.
3. **Given** a run whose evidence cannot be saved, **When** the user inspects the
   outcome, **Then** the recording failure is explicit and is not represented as a
   successfully retained record.

---

### User Story 2 - Explain a fix and verify the rerun (Priority: P1)

After investigating a failed check, a developer or coding agent records the observed
issue and the change made to address it. The developer runs the relevant check again,
and a reviewer can follow the connection from the original failure to the fix and
rerun result.

**Why this priority**: A failure alone does not demonstrate that an issue was fixed.

**Independent Test**: Capture a real failing check, record a description of its issue
and fix, rerun the same relevant check, and inspect both outcomes and their connection.

**Acceptance Scenarios**:

1. **Given** retained failure evidence, **When** the developer records an issue and
   a fix, **Then** the explanation is linked to that failure.
2. **Given** a recorded fix, **When** the relevant check is rerun, **Then** the rerun
   outcome is linked to the failure and the original evidence remains available.
3. **Given** a rerun that still fails or does not complete, **When** the evidence is
   reviewed, **Then** its actual outcome is visible and the issue is not described as
   verified fixed.

---

### User Story 3 - Review and demonstrate evidence honestly (Priority: P2)

A project lead or reviewer examines an evidence trail to explain how the harness
identified an issue, how a developer or coding agent addressed it, and whether a rerun
passed. If an issue was deliberately introduced for a demonstration, the evidence
clearly identifies it as simulated.

**Why this priority**: A concise, honest trail supports the requested demonstration
without presenting a simulation as a historical defect.

**Independent Test**: Review one complete evidence trail, including a labelled
demonstration when applicable, and identify the failure, fix, rerun, and origin.

**Acceptance Scenarios**:

1. **Given** a complete trail, **When** a reviewer opens its summary, **Then** the
   failure, fix, rerun outcome, and links to supporting evidence are distinguishable.
2. **Given** an intentionally introduced demonstration issue, **When** its evidence
   is recorded or displayed, **Then** it is labelled as a simulation.
3. **Given** no recorded historical failure, **When** a reviewer views the evidence,
   **Then** no past failure, fix, or human approval is invented or implied.

### Edge Cases

- A check is interrupted, cannot start, or produces no usable output: record or report
  the actual outcome and do not describe it as a pass.
- The same check fails again after a fix: preserve every captured outcome and keep the
  issue unverified until a relevant rerun passes.
- Multiple failures or reruns exist: each explanation and rerun must identify the
  failure it relates to, without overwriting earlier evidence.
- A rerun uses a different check: it must not be presented as verification of the
  original failed check.
- Check output contains secrets, real personal data, or other prohibited content:
  do not retain or display that content; report the recording problem explicitly.
- An issue or fix description is missing: show the trail as incomplete rather than
  inferring the missing information.
- Existing application data or previous evidence is present: the workflow must not
  overwrite it as a side effect of capturing a new result.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The workflow MUST capture the actual outcome of a selected Part 1A
  harness check, including the check identity, run time, outcome, and relevant output.
- **FR-002**: The workflow MUST distinguish passed, failed, and incomplete or
  interrupted checks; it MUST NOT represent missing or incomplete evidence as a pass.
- **FR-003**: The workflow MUST preserve each captured failure and rerun so that a
  subsequent capture cannot overwrite an earlier outcome.
- **FR-004**: A developer or coding agent MUST be able to record an issue description
  and the change made to address it, linked to the specific captured failure.
- **FR-005**: The workflow MUST link each rerun to the specific failure being
  investigated and identify the check that was rerun.
- **FR-006**: The workflow MUST show a fix as verified only when a completed rerun of
  the relevant failed check passes; a failed, interrupted, unrelated, or missing rerun
  MUST NOT be shown as verification.
- **FR-007**: A reviewer MUST be able to inspect a readable summary of the original
  failure, issue, fix, and rerun outcome, with access to the supporting check evidence.
- **FR-008**: Intentionally introduced demonstration issues and their evidence MUST be
  clearly labelled as simulations; they MUST NOT be represented as historical defects.
- **FR-009**: The workflow MUST NOT invent historical results, fix descriptions, or
  human approval. A missing explanation or decision MUST remain visibly incomplete.
- **FR-010**: Captured evidence and summaries MUST contain synthetic data only and MUST
  NOT retain or expose credentials or other prohibited sensitive content. An unsafe or
  unsaveable result MUST be reported explicitly rather than silently discarded.
- **FR-011**: The workflow MUST reuse the existing Part 1A testing workflow and MUST
  NOT require a separate application or environment for the demonstration.
- **FR-012**: The workflow MUST NOT change Part 1B behavior or evidence, and MUST NOT
  alter normal Part 1A application records as a side effect of evidence capture.
- **FR-013**: Directly affected harness guidance and demonstration instructions MUST
  explain how to capture, link, and review the evidence and distinguish simulation
  from an actual issue.

### Key Entities

- **Check run**: An identifiable execution of a Part 1A harness check, with its time,
  actual outcome, and safe supporting output.
- **Issue and fix record**: A developer- or agent-supplied description of the issue and
  corrective change, associated with a specific failed check run.
- **Evidence trail**: A linked collection of a failed run, issue and fix record, and
  subsequent relevant rerun outcomes, including whether the issue is simulated.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In an end-to-end demonstration, a reviewer can identify the check, time,
  outcome, and failure details for the captured failing run.
- **SC-002**: For every demonstrated failure-to-fix trail, the original failure and
  all captured reruns remain individually accessible after a passing rerun.
- **SC-003**: In all tested incomplete, failed, interrupted, or unrelated rerun
  scenarios, the trail does not claim the fix is verified.
- **SC-004**: In every demonstrated simulation, the evidence identifies the issue as
  simulated and does not claim it was a historical defect.
- **SC-005**: A reviewer can follow a complete trail from failure through the stated
  fix to the relevant passing rerun using the evidence summary.
- **SC-006**: In all tested unsafe-output or evidence-save failure scenarios, the
  problem is reported explicitly and prohibited content is not retained.
- **SC-007**: Existing Part 1A behavior and Part 1B behavior remain unchanged by the
  evidence workflow, as verified by their applicable regression checks.

## Assumptions

- A developer or coding agent performs the corrective work; the harness detects and
  verifies outcomes but does not automatically repair the application.
- The developer or coding agent supplies the issue and fix descriptions. The workflow
  does not infer a fix from a passing check.
- The existing Part 1A Vitest tooling and synthetic data are available. No separate
  application or environment is required.
- A simulation may be used for demonstration, but a genuine historical issue can only
  be claimed when its actual evidence exists.
- Human review is a separate decision; no notification channel or automatic human
  approval is included in this feature.
- Existing governance, security, and quality requirements in the constitution and
  harness continue to apply.
