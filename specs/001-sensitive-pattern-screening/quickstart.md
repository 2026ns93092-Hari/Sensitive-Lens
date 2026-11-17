# Quickstart: Sensitive Pattern Screening

This guide describes the current workspace setup and the planned end-to-end validation flow. Features should be exercised only after their corresponding implementation tasks are complete.

## Prerequisites

- Node.js >= 22 and npm.
- Repository dependencies installed using the lockfile.
- No model credentials are required for Part 1A. Keep `AI_ENABLED=false`.
- All fixtures and generated data must be synthetic.

## Setup and Run

```powershell
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Expected: frontend and backend start in development mode; the database uses `data/sensitive-lens.db`; pattern reference and deterministic tool assignments are available. No Part 1A startup path makes a model call.

In another terminal, run automated watch-mode tests:

```powershell
npm run test:watch
```

## Part 1A Validation

1. Create a draft specification selecting all eight patterns and the agreed generation volumes.
2. Confirm the policy and route snapshots. Collect approvals from distinct Domain/Clinical SME, Privacy/Regulatory reviewer, and Governance Approver identities, then explicitly confirm and lock the draft. Verify attempts to execute an unlocked specification fail and a locked specification cannot be modified.
3. Submit synthetic text covering all eight patterns. HC-004 and HC-009 return supported positive/negative results according to linkage rules; the remaining six return `unsupported`.
4. Start the frontend and backend with `npm run dev`. In a second PowerShell terminal, run the helper with the locked specification ID:

   ```powershell
   .\scripts\start-generation.ps1 -SpecificationId "PASTE-LOCKED-SPEC-ID-HERE"
   ```

   The helper submits the run, waits for completion, and prints the run ID and JSONL output path. Confirm the run requests and generates 65 records: 5 each for HC-015, HC-046, and HC-059; 10 each for HC-004, HC-009, HC-025, HC-049, and HC-058. HC-059 is a text description only in Part 1A.
5. Force a synthetic validation failure. Confirm a finding is appended, the record is quarantined, review alone does not release it, and correction plus successful revalidation is required.
6. Export a run containing releasable and quarantined records. Verify JSONL contains only releasable records and the manifest count/hash reconcile.
7. Restart the backend with a valid manifest and with a deliberately mismatched test manifest; verify success reconciliation and explicit mismatch reporting respectively.

## Part 1B Validation

1. Enable only the approved Part 1B configuration in a test environment and use a mocked adapter.
2. Verify each supported route reports results and evidence by pattern and route. Unsupported routes remain explicitly `unsupported`.
3. Submit a synthetic HC-059 image through the multipart variant of `POST /identify`; verify type/size validation and adapter routing.
4. Simulate timeout, abstention, unavailable dependency, and unresolved prediction. Each is explicit and counts as not passed. Confirm mock and live evidence are never combined.
5. Run the same route with AI disabled and confirm no adapter invocation occurs.

## Quality Gates

```powershell
npm run check
npm run contract:check
npm run secrets:scan
npm run db:check
```

Expected: `check` passes lint, strict typecheck, and the Vitest suite; contract parity passes; no secrets are found; migrations and SQLite integrity pass. `npm run check` is required before any task is complete. Also verify the UI's keyboard interaction, visible focus, labels, contrast, responsive behavior, and WCAG 2.2 AA target.
