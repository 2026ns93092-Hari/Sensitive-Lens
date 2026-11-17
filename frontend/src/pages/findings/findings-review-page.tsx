import { useState } from "react";
import type { FormEvent } from "react";
import {
  findingsApi,
  type FindingsApi as FindingsApiClient,
  type ReviewActionInput,
} from "../../services/findings-api";
import type { FindingSummary } from "../../services/run-api";

export function FindingsReviewPage({
  api = findingsApi,
}: {
  api?: Pick<FindingsApiClient, "listForRun" | "recordDisposition">;
}) {
  const [runId, setRunId] = useState("");
  const [findings, setFindings] = useState<FindingSummary[]>([]);
  const [reviewerIds, setReviewerIds] = useState<Record<string, string>>({});
  const [dispositions, setDispositions] = useState<
    Record<string, ReviewActionInput["disposition"]>
  >({});
  const [correctionOptions, setCorrectionOptions] = useState<Record<string, string>>(
    {},
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadFindings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      setFindings(await api.listForRun(runId.trim()));
    } catch (error) {
      setFindings([]);
      setErrorMessage(
        error instanceof Error ? error.message : "Finding lookup failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitDisposition(
    event: FormEvent<HTMLFormElement>,
    finding: FindingSummary,
  ) {
    event.preventDefault();
    const reviewerId = reviewerIds[finding.id]?.trim() ?? "";
    const disposition = dispositions[finding.id] ?? "accepted";
    const input: ReviewActionInput = { reviewerId, disposition };
    if (disposition === "corrected") {
      input.correctedPayload = correctionOptions[finding.id];
    }
    setBusy(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const result = await api.recordDisposition(finding.id, input);
      setFindings(await api.listForRun(runId.trim()));
      setStatusMessage(
        result.revalidationStatus === "passed"
          ? "Correction passed revalidation; the record is releasable."
          : result.revalidationStatus === "failed"
            ? "Revalidation failed; the record remains quarantined for human review."
            : result.revalidationStatus === "awaiting_review"
              ? "Disposition recorded; review every finding before revalidation."
              : `Disposition recorded; the record remains ${result.recordState}.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Disposition could not be recorded.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="findings-review-page">
      <form className="workflow-form" onSubmit={loadFindings}>
        <label>
          Generation run ID
          <input
            autoComplete="off"
            onChange={(event) => setRunId(event.currentTarget.value)}
            required
            value={runId}
          />
        </label>
        <button disabled={busy || runId.trim().length === 0} type="submit">
          {busy ? "Loading…" : "Load findings"}
        </button>
      </form>

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
      {statusMessage && <p role="status">{statusMessage}</p>}
      {findings.length === 0 && !busy && !errorMessage && runId && (
        <p role="status">No failed checks are waiting for review.</p>
      )}
      <div className="finding-list">
        {findings.map((finding) => {
          const disposition = dispositions[finding.id] ?? "accepted";
          return (
            <article className="finding-card" key={finding.id}>
              <h3>
                {finding.patternId} · {finding.checkId}
              </h3>
              <p>Record: {finding.recordId}</p>
              <p>{finding.resultDetails}</p>
              <p>
                Record state: <strong>{finding.recordState}</strong>
              </p>
              {finding.reviewHistory.length > 0 && (
                <ol aria-label={`Review history for ${finding.recordId}`}>
                  {finding.reviewHistory.map((review, index) => (
                    <li key={`${review.createdAt}-${index}`}>
                      {review.disposition} · {review.reviewerId}
                    </li>
                  ))}
                </ol>
              )}
              {finding.recordState === "quarantined" && (
                <form
                  className="workflow-form"
                  onSubmit={(event) => void submitDisposition(event, finding)}
                >
                  <label>
                    Reviewer ID
                    <input
                      onChange={(event) => {
                        const reviewerId = event.currentTarget.value;
                        setReviewerIds((current) => ({
                          ...current,
                          [finding.id]: reviewerId,
                        }));
                      }}
                      required
                      value={reviewerIds[finding.id] ?? ""}
                    />
                  </label>
                  <label>
                    Disposition
                    <select
                      onChange={(event) => {
                        const disposition = event.currentTarget.value;
                        if (
                          disposition === "accepted" ||
                          disposition === "rejected" ||
                          disposition === "corrected"
                        ) {
                          setDispositions((current) => ({
                            ...current,
                            [finding.id]: disposition,
                          }));
                        }
                      }}
                      value={disposition}
                    >
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                      <option value="corrected">Corrected</option>
                    </select>
                  </label>
                  {disposition === "corrected" && (
                    <label>
                      Approved synthetic correction
                      <select
                        onChange={(event) => {
                          const option = event.currentTarget.value;
                          setCorrectionOptions((current) => ({
                            ...current,
                            [finding.id]: option,
                          }));
                        }}
                        required
                        value={correctionOptions[finding.id] ?? ""}
                      >
                        <option disabled value="">
                          Choose a correction template
                        </option>
                        {finding.correctionOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button disabled={busy} type="submit">
                    {busy ? "Saving…" : "Record disposition"}
                  </button>
                </form>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
