# Feature Specification: Sensitive Pattern Screening

**Feature Branch**: `001-sensitive-pattern-screening`

**Created**: 2026-11-09

**Status**: The user clarified that the Part 1A specification, plan and tasks were approved before coding began (approval date not recorded). This corrects the earlier description of approval during implementation and does not establish approval or completion of all Part 1B scope.

**Input**: User description: Specify Sensitive Lens in business language using the eight patterns in `reference/Pattern library_samples.xlsx`, with prioritized requirements, two increments, acceptance criteria, evidence, edge cases, and non-goals.

## Clarifications

### Session 2026-11-10

- Q: Is Part 1B part of the demo, or is it a later increment? → A: Both Part 1A and Part 1B are in demo scope; develop them sequentially, starting with Part 1A and then moving to Part 1B.
- Q: Are the unmatched trailing quotation marks in the HC-058 and HC-059 workbook examples accidental? → A: Yes; remove the unmatched trailing quotation marks.
- Q: Where are the per-pattern generation volumes for B.4 recorded? → A: The volumes will be provided directly in chat.
- Q: What generation count should the spec require for each of the eight patterns? → A: Generate 5 records each for HC-015, HC-046, and HC-059, and 10 records each for HC-004, HC-009, HC-025, HC-049, and HC-058, for 65 total. Exact-set accuracy must be strictly greater than 95% on independently reviewed held-out labels, reported per supported pattern and route for each increment under test; abstentions, timeouts, and unresolved predictions fail, and unsupported patterns have no accuracy claim.

### Later scope decision

- The user confirmed that the independently SME-reviewed held-out evaluation is deferred because an SME is not currently available. The synthetic generation demo can still be demonstrated, but T016 remains incomplete and no held-out accuracy or completion of SC-001 is claimed. This deferral does not waive the original acceptance criteria.
- The additional security static-analysis gate is described in [sast-addendum.md](./sast-addendum.md); its implementation and results are tracked separately.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Govern and lock a specification (Priority: P1)

The Project Lead prepares a specification for the demo. The Domain/Clinical SME confirms
the selected patterns and policies, the Privacy/Regulatory reviewer reviews the privacy
implications, and the Governance Approver approves and locks the specification. Only a
locked specification can be used for identification or generation.

**Why this priority**: Every later activity depends on an approved, governed specification.

**Independent Test**: Create a draft, review its contents and approvals, lock it, and
confirm that an unlocked draft cannot start identification or generation.

**Acceptance Scenarios**:

1. **Given** a draft with selected supported patterns and approved policies, **When** the
   Governance Approver locks it, **Then** it becomes the immutable execution basis.
2. **Given** a draft that is not locked, **When** a user tries to identify or generate,
   **Then** the action is refused and no work is represented as completed.
3. **Given** a locked specification, **When** a user attempts to change its execution
   choices, **Then** the locked version remains unchanged and a new draft is required.

---

### User Story 2 - Identify supported patterns and disclose unsupported ones (Priority: P1)

The Project Lead submits synthetic text for screening against the locked specification.
In Part 1A, the system identifies HC-004 and HC-009. For the other six patterns it
explicitly reports `unsupported`; it never presents unsupported capability as a negative
or no-match. In Part 1B, the approved routes extend identification to those patterns.

**Why this priority**: The demo must make both detection results and capability limits
clear to users.

**Independent Test**: Submit held-out synthetic examples for all eight patterns in each
increment and verify positive, negative, or explicit unsupported outcomes as applicable.

**Acceptance Scenarios**:

1. **Given** a locked Part 1A specification, **When** text is submitted for HC-004 or
   HC-009, **Then** the result reflects the applicable linkage requirement.
2. **Given** a locked Part 1A specification, **When** text is submitted for HC-015,
   HC-025, HC-046, HC-049, HC-058, or HC-059, **Then** the result is explicitly
   `unsupported`, not a no-match.
3. **Given** a Part 1B specification with an approved route, **When** text is submitted
   for a newly supported pattern, **Then** the result is reported for that pattern and
   route; abstentions, timeouts, and unresolved predictions do not count as passed.

---

### User Story 3 - Generate and validate governed synthetic records (Priority: P1)

The Project Lead requests the approved demo volume from the locked specification. The
system generates synthetic records for all eight patterns, including text descriptions
only for HC-059 in Part 1A, and validates each record against the applicable checks.
Records move through generated, validated, quarantined, and releasable states.

**Why this priority**: The demo needs governed test records across the complete pattern
catalogue, including patterns not yet identifiable in Part 1A.

**Independent Test**: Generate a seed-controlled demo batch, verify that it contains only
synthetic records for the requested patterns, and confirm the resulting lifecycle states
and validation findings.

**Acceptance Scenarios**:

1. **Given** a locked specification and agreed demo volumes, **When** generation is
   requested, **Then** seeded templates produce records for all eight patterns, with
   HC-059 represented only by text descriptions in Part 1A.
2. **Given** a record that passes every required check, **When** validation completes,
   **Then** it can proceed to releasable status.
3. **Given** any failed check, **When** validation completes, **Then** the record is
   quarantined and routed to human review.
4. **Given** a generation request with an unresolved or unsupported configuration,
   **When** the request is evaluated, **Then** the limitation is explicit and no
   unsupported result is represented as successful generation or identification.

---

### User Story 4 - Review findings and export only releasable records (Priority: P1)

The Domain/Clinical SME and Privacy/Regulatory reviewer examine findings routed to human
review and record their dispositions. The Governance Approver reviews export readiness.
Human review does not itself make a failed record releasable; correction and successful
revalidation are required before export.

**Why this priority**: Review and controlled release are essential safeguards for the
demo.

**Independent Test**: Cause a validation failure, verify that it appears in the review
queue, record a decision, then prove it remains excluded from export until corrected and
revalidated.

**Acceptance Scenarios**:

1. **Given** a failed check, **When** a reviewer opens the findings queue, **Then** the
   finding and affected record are available for human review.
2. **Given** a reviewer accepts or rejects a finding, **When** the disposition is saved,
   **Then** the history is retained and the failed record remains non-releasable.
3. **Given** a corrected record that passes revalidation, **When** an authorized export
   is requested, **Then** only releasable records are included.
4. **Given** a run with no releasable records, **When** export is requested, **Then** the
   user receives an explicit no-releasable-records outcome.

---

### User Story 5 - Extend identification through approved Part 1B routes (Priority: P2)

After Part 1A, the Project Lead may use approved Part 1B configuration to add the
workbook-defined identification routes. AI remains disabled in Part 1A; Part 1B is bounded
and opt-in. Mock and live AI evidence are reported separately.

**Why this priority**: This extends coverage beyond deterministic Part 1A while keeping
the demo focused on known, testable capabilities.

**Independent Test**: With Part 1B disabled, verify no AI-based identification occurs.
With an approved Part 1B configuration, verify supported routes and separate mock/live
evidence.

**Acceptance Scenarios**:

1. **Given** Part 1A, **When** any identification request is processed, **Then** AI is
   disabled and only HC-004 and HC-009 are identified.
2. **Given** Part 1B without approved configuration, **When** an AI-dependent route is
   requested, **Then** the capability is not silently activated.
3. **Given** approved Part 1B configuration, **When** an AI-dependent route is evaluated,
   **Then** bounded results, timeouts, abstentions, and evidence type are reported
   explicitly.

### Edge Cases

- An execution request references a missing, draft, or superseded specification.
- A selected pattern has no supported identification route in the active increment.
- A single HC-004, HC-049, or HC-058 attribute appears without the required
  quasi-identifier combination; it must not be positive on that occurrence alone.
- HC-009 has a procedure code without an identifiable patient name or member, or a
  generic/educational mention; neither is positive.
- HC-015 is mentioned generically or educationally rather than for an identifiable
  patient.
- A Part 1B route abstains, times out, or returns an unresolved prediction.
- An HC-059 image request uses an unsupported media type, exceeds 5 MiB, or is sent
  without an approved locked Part 1B specification; it must be rejected before adapter
  invocation.
- A record fails multiple checks, a finding is disputed, or revalidation still fails.
- A batch has no releasable records, or its export evidence does not reconcile.
- A generation run produces a count other than the agreed 65-record demo set or the
  specified per-pattern volumes.

## Requirements *(mandatory)*

### Users and Roles

- **Project Lead**: prepares specifications, starts approved identification and
  generation work, and monitors runs.
- **Domain/Clinical SME**: confirms pattern interpretation, authors synthetic
  evaluation examples, and reviews clinical findings.
- **Privacy/Regulatory reviewer**: reviews linkage and action policies, independently
  reviews evaluation labels, and reviews privacy-related findings.
- **Governance Approver**: approves and locks specifications and reviews release
  readiness.

### Increment and Priority Scope

- **Part 1A** is the P1 first increment in demo scope. AI is disabled. Identification is
  supported only for HC-004 and HC-009. Seeded-template generation covers all eight
  patterns; HC-059 is text descriptions only.
- **Part 1B** is the P2 second increment in demo scope and follows Part 1A. It adds
  identification for the remaining workbook patterns only through approved bounded
  configuration.
- Scale testing at 100,000 or more records, vision-based generation, and model
  fine-tuning are P2 and are not required for the demo.
- Every functional requirement below is explicitly prioritized and assigned to an
  increment.

### Pattern Catalogue and Policies

The only source of pattern definitions, routes, linkage requirements, and action policies
for this feature is `reference/Pattern library_samples.xlsx`. The workbook contains one
positive example and one negative description per pattern, not a bulk labelled
evaluation set. Workbook examples are illustrative and do not override the linkage
requirements below.

| Pattern | Linkage requirement | Action policy | Workbook detection route | Identification availability |
|---|---|---|---|---|
| HC-004 - Date of Birth | `requires_quasi_combo`; a single occurrence alone is negative | Mask (generalize) | Regex + NER | Part 1A and Part 1B |
| HC-009 - Procedure Code (CPT / HCPCS) | `requires_identifier`; a procedure code plus identifiable patient name/member is positive; code alone is negative | Review | Regex + NER | Part 1A and Part 1B |
| HC-015 - HIV / AIDS Status | `requires_identifier`; generic or educational mention is negative | Block | NER + SLM-Reasoning | Part 1B; unsupported in Part 1A |
| HC-025 - Free-text Clinical Notes | `requires_identifier` | Review | NER + SLM-Reasoning | Part 1B; unsupported in Part 1A |
| HC-046 - Wearable / IoT Health Telemetry | `requires_identifier` | Encrypt / Mask | Specialized + SLM | Part 1B; unsupported in Part 1A |
| HC-049 - Caregiver / Family Member Data | `requires_quasi_combo`; a single occurrence alone is negative | Redact | NER + SLM-Reasoning | Part 1B; unsupported in Part 1A |
| HC-058 - Online / Device / Advertising Identifier | `requires_quasi_combo`; a single occurrence alone is negative | Mask / Block / Encrypt | Regex + Specialized + SLM-Reasoning | Part 1B; unsupported in Part 1A |
| HC-059 - Signature / Handwriting Sample | `requires_identifier` | Redact / Encrypt | Vision + Specialized | Part 1B; unsupported in Part 1A |

The workbook's HC-058 positive example is `Advertising ID linked to visits to an
oncology scheduling page`.

The workbook's HC-059 positive example is `Signed surgical consent form with patient
signature`.

### Functional Requirements

- **FR-001 (P1, Part 1A)**: The system MUST let the Project Lead create a draft execution
  specification with selected patterns and their policies.
- **FR-002 (P1, Part 1A)**: The system MUST present the draft for Domain/Clinical SME,
  Privacy/Regulatory reviewer, and Governance Approver review before it is locked.
- **FR-003 (P1, Part 1A)**: The system MUST prevent execution from an unlocked
  specification and preserve the approved locked specification unchanged.
- **FR-004 (P1, Part 1A)**: The system MUST identify HC-004 and HC-009 according to the
  workbook routes and linkage requirements.
- **FR-005 (P1, Part 1A)**: The system MUST return an explicit `unsupported` result for
  identification of HC-015, HC-025, HC-046, HC-049, HC-058, and HC-059.
- **FR-006 (P1, Part 1A)**: The system MUST treat HC-004, HC-049, and HC-058 as negative
  when the relevant attribute occurs alone without the required quasi-identifier
  combination.
- **FR-007 (P1, Part 1A)**: The system MUST treat HC-009 as negative when a procedure
  code lacks an identifiable patient name or member, and MUST treat generic or
  educational mentions of HC-009 and HC-015 as negative.
- **FR-008 (P1, Part 1A)**: The system MUST generate synthetic records from seeded
  templates for all eight patterns, with HC-059 represented as text descriptions only.
- **FR-009 (P1, Part 1A)**: The system MUST validate generated records and apply the
  lifecycle states generated, validated, quarantined, and releasable.
- **FR-010 (P1, Part 1A)**: The system MUST route every failed check to human review and
  quarantine the affected record.
- **FR-011 (P1, Part 1A)**: The system MUST keep findings append-only and MUST NOT make a
  failed record releasable through human disposition alone.
- **FR-012 (P1, Part 1A)**: The system MUST require correction and successful revalidation
  before a failed record can become releasable.
- **FR-013 (P1, Part 1A)**: The system MUST export only releasable records and MUST
  explicitly report when none are available.
- **FR-014 (P1, Part 1A)**: The system MUST use synthetic data only in the repository,
  evaluation, demo records, and logs.
- **FR-015 (P1, Part 1A)**: The system MUST evaluate identification on independently
  reviewed held-out labels and report exact-set accuracy separately for every supported
  pattern and route. An unsupported route MUST be reported as unsupported, not scored as
  a negative result.
- **FR-016 (P1, Part 1A; P2, Part 1B)**: The system MUST report exact-set accuracy
  strictly greater than 95% on independently reviewed held-out labels for each pattern
  and route supported in the increment under test. Results MUST be reported separately
  per pattern and route. An abstention, timeout, or unresolved prediction MUST count as
  not passed; unsupported patterns MUST return `unsupported` and MUST NOT carry an
  accuracy claim.
- **FR-017 (P1, Part 1A; P2, Part 1B)**: The Domain/Clinical SME MUST author synthetic
  evaluation examples covering positive and negative cases, including linkage and
  hard-negative cases. A different qualified reviewer MUST independently verify each
  label before it enters the held-out set; disagreements MUST be resolved before
  scoring. For every supported pattern and route under evaluation, the held-out set MUST
  contain 100 independently reviewed examples: 50 positive and 50 negative. These
  examples MUST be separate from rule-authoring examples and generated demo records.
- **FR-018 (P1, Part 1A)**: The system MUST generate exactly 65 synthetic demo records:
  5 each for HC-015, HC-046, and HC-059; and 10 each for HC-004, HC-009, HC-025,
  HC-049, and HC-058.
- **FR-019 (P2, Part 1B)**: The system MUST support identification routes for HC-015,
  HC-025, HC-046, HC-049, HC-058, and HC-059 as listed in the pattern table, only when
  approved Part 1B configuration is active. HC-059 image identification MUST accept one
  JPEG, PNG, or WebP image no larger than 5 MiB; reject unsupported or oversized input
  before adapter invocation; and never persist or log image content.
- **FR-020 (P2, Part 1B)**: The system MUST keep mock AI evaluation evidence separate
  from live AI evidence and MUST report route-specific held-out results.
- **FR-021 (P2, later)**: The project MAY evaluate scale testing at 100,000 or more
  records; this is not a demo acceptance requirement.
- **FR-022 (P2, later)**: The project MAY evaluate vision-based generation and model
  fine-tuning; neither is required for the demo.

### Key Entities

- **Execution Specification**: A reviewed set of selected patterns, policies, and
  generation settings; it is either draft or locked.
- **Pattern**: One of the eight workbook-defined sensitive categories, with a linkage
  requirement, action policy, detection route, and increment availability.
- **Synthetic Record**: A generated, non-real record associated with a pattern and
  lifecycle state.
- **Finding**: A failed or noteworthy check associated with a record and a human review
  disposition.
- **Evaluation Label**: An independently reviewed expected pattern result for a held-out
  synthetic example.
- **Generation Run**: A request to create records under a locked specification, with
  requested volumes, outcomes, and release evidence.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Exact-set identification accuracy is strictly greater than 95% on
  independently reviewed held-out labels for every pattern and route supported in the
  increment under test, reported separately by pattern and route. Abstentions, timeouts,
  and unresolved predictions count as not passed; unsupported patterns return
  `unsupported` and carry no accuracy claim.
- **SC-002**: Part 1A generates exactly 65 seeded-template synthetic records: 5 each for
  HC-015, HC-046, and HC-059, and 10 each for HC-004, HC-009, HC-025, HC-049, and HC-058.
  HC-059 is generated only as text descriptions.
- **SC-003**: 100% of failed checks appear in the human review queue and the affected
  records remain quarantined until correction and successful revalidation.
- **SC-004**: 100% of exports contain only releasable records; failed or quarantined
  records are excluded.
- **SC-005**: All eight pattern identification requests in Part 1A produce either a
  supported positive/negative result for HC-004 and HC-009 or an explicit unsupported
  result for the remaining six.
- **SC-006**: Project Lead, Domain/Clinical SME, Privacy/Regulatory reviewer, and
  Governance Approver can complete their specification, review, approval, and release
  readiness responsibilities in a demo walkthrough.
- **SC-007**: No real patient or personal data appears in repository content, generated
  demo records, evaluation labels, or logs.
- **SC-008**: Before a task is accepted, the applicable root quality gates pass: lint,
  strict typecheck, and the complete test suite; API changes also pass the contract
  check, persistence changes pass the database check, and directly affected
  documentation is updated.

## Assumptions

- Both Part 1A and Part 1B are in demo scope and are developed sequentially, with Part
  1A first and Part 1B second. Part 1A is P1; Part 1B is P2.
- “Exact-set accuracy” means an evaluation item passes only when the complete predicted
  pattern result set matches its independently reviewed expected set; partial matches do
  not count as exact matches.
- Evaluation examples are synthetic. A Domain/Clinical SME authors them, and a separate
  qualified reviewer independently reviews labels; unresolved disagreements are not
  included in scoring.
- Each supported pattern/route has 100 held-out examples with a balanced 50/50 positive
  and negative split. Part 1A and Part 1B use separate independently reviewed evaluation
  sets where their routes differ.
- Each pattern's action policy is recorded exactly as stated in the workbook. The
  specification does not choose implementation details for applying those actions.
- The workbook is the sole source for the eight pattern definitions, routes, linkage
  requirements, and action policies. No additional patterns are in scope.
- Requirements for user authentication, retention periods, the detailed review
  adjudication workflow, and live model provider/budget/timeout details are not defined
  by the supplied materials and are not inferred here.
