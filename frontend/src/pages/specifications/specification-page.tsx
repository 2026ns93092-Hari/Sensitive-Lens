import { useState } from "react";
import type { FormEvent } from "react";
import {
  specificationApi,
  patternOptions,
  type PatternId,
  type Specification,
  type SpecificationApproval,
  type SpecificationApi,
} from "../../services/specification-api";
import { PatternSelector } from "../../components/specifications/pattern-selector";

const reviewRoles = [
  { role: "domain_sme", label: "Domain / Clinical SME" },
  { role: "privacy_reviewer", label: "Privacy / Regulatory reviewer" },
  { role: "governance_approver", label: "Governance Approver" },
] as const;

export function SpecificationPage({
  api = specificationApi,
}: {
  api?: Pick<SpecificationApi, "create" | "lock">;
}) {
  const [name, setName] = useState("");
  const [selectedPatterns, setSelectedPatterns] = useState<PatternId[]>(
    patternOptions.map((pattern) => pattern.id),
  );
  const [specification, setSpecification] = useState<Specification>();
  const [reviewerIds, setReviewerIds] = useState<Record<string, string>>({});
  const [approvedRoles, setApprovedRoles] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function togglePattern(patternId: PatternId) {
    setSelectedPatterns((current) =>
      current.includes(patternId)
        ? current.filter((value) => value !== patternId)
        : [...current, patternId],
    );
  }

  async function createDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");
    try {
      const demoVolumes = Object.fromEntries(
        patternOptions
          .filter((pattern) => selectedPatterns.includes(pattern.id))
          .map((pattern) => [pattern.id, pattern.volume]),
      );
      const created = await api.create({
        name,
        part: "1A",
        patterns: selectedPatterns,
        demoVolumes,
      });
      setSpecification(created);
      setConfirmed(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Draft creation failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function lockDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!specification || !confirmed) {
      return;
    }
    setBusy(true);
    setErrorMessage("");
    const approvals: SpecificationApproval[] = reviewRoles.map(({ role }) => ({
      role,
      reviewerId: reviewerIds[role]?.trim() ?? "",
      decision: approvedRoles.includes(role) ? "approved" : "rejected",
    }));
    try {
      setSpecification(await api.lock(specification.id, approvals));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Specification lock failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="specification-page">
      {!specification && (
        <form className="workflow-form" onSubmit={createDraft}>
          <label>
            Specification name
            <input
              maxLength={120}
              minLength={1}
              onChange={(event) => setName(event.currentTarget.value)}
              required
              value={name}
            />
          </label>

          <label>
            Increment
            <select aria-label="Increment" disabled value="1A">
              <option value="1A">Part 1A (AI disabled)</option>
              <option disabled value="1B">
                Part 1B (later increment, disabled)
              </option>
            </select>
          </label>

          <PatternSelector
            onToggle={togglePattern}
            selectedPatterns={selectedPatterns}
          />

          <button disabled={busy || selectedPatterns.length === 0} type="submit">
            {busy ? "Creating draft…" : "Create draft"}
          </button>
        </form>
      )}

      {specification && (
        <section aria-labelledby="draft-title" className="workflow-form">
          <p className="status-message" role="status">
            Specification {specification.id} is {specification.status}.
          </p>
          <h3 id="draft-title">Policy and route snapshot</h3>
          <ul>
            {specification.patterns.map((patternId) => {
              const policy = specification.patternPolicies[patternId];
              return (
                <li key={patternId}>
                  <strong>
                    {patternId} · {policy.patternName}
                  </strong>
                  <span>
                    Linkage: {policy.linkageRequirement}; action: {policy.actionPolicy};
                    route: {policy.detectionApproach}
                  </span>
                </li>
              );
            })}
          </ul>

          {specification.status === "draft" && (
            <form onSubmit={lockDraft}>
              <h3>Required review checkpoints</h3>
              {reviewRoles.map(({ role, label }) => (
                <fieldset className="review-checkpoint" key={role}>
                  <legend>{label}</legend>
                  <label>
                    Reviewer ID
                    <input
                      onChange={(event) => {
                        const reviewerId = event.currentTarget.value;
                        setReviewerIds((current) => ({
                          ...current,
                          [role]: reviewerId,
                        }));
                      }}
                      required
                      value={reviewerIds[role] ?? ""}
                    />
                  </label>
                  <label className="pattern-option">
                    <input
                      checked={approvedRoles.includes(role)}
                      onChange={(event) => {
                        const isApproved = event.currentTarget.checked;
                        setApprovedRoles((current) =>
                          isApproved
                            ? [...current, role]
                            : current.filter((value) => value !== role),
                        );
                      }}
                      type="checkbox"
                    />
                    Approve this specification
                  </label>
                </fieldset>
              ))}
              <label className="pattern-option">
                <input
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.currentTarget.checked)}
                  type="checkbox"
                />
                I confirm the reviewed specification is ready to lock.
              </label>
              <button disabled={busy || !confirmed} type="submit">
                {busy ? "Locking…" : "Lock specification"}
              </button>
            </form>
          )}
        </section>
      )}

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
