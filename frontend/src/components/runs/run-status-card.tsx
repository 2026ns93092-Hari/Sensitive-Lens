import type { GenerationRun } from "../../services/run-api";

export function RunStatusCard({ run }: { run: GenerationRun }) {
  const quarantined = run.stateCounts.quarantined;
  return (
    <section aria-labelledby="run-status-title" className="run-status-card">
      <h3 id="run-status-title">Run status</h3>
      <p className="run-status-value">{run.status}</p>
      <dl className="run-counts">
        <div>
          <dt>Requested records</dt>
          <dd>{run.requestedCount}</dd>
        </div>
        <div>
          <dt>Generated records</dt>
          <dd>{run.generatedCount}</dd>
        </div>
        <div>
          <dt>Generated</dt>
          <dd>{run.stateCounts.generated}</dd>
        </div>
        <div>
          <dt>Validated</dt>
          <dd>{run.stateCounts.validated}</dd>
        </div>
        <div>
          <dt>Quarantined</dt>
          <dd>{quarantined}</dd>
        </div>
        <div>
          <dt>Releasable records</dt>
          <dd>{run.stateCounts.releasable}</dd>
        </div>
      </dl>
      {run.status === "failed" && run.errorCode && (
        <p role="alert">Run failed: {run.errorCode}</p>
      )}
      {quarantined > 0 && (
        <p className="error-message" role="alert">
          {quarantined} {quarantined === 1 ? "record needs" : "records need"} human
          review. Quarantined records cannot be exported.
        </p>
      )}
    </section>
  );
}
