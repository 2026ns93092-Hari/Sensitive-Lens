import { useState } from "react";
import type { FormEvent } from "react";
import {
  exportApi,
  type ExportApi as ExportApiClient,
  type ExportResult,
} from "../../services/export-api";

type ExportPageProps = {
  api?: Pick<ExportApiClient, "export">;
  download?: (result: ExportResult) => void;
};

export function ExportPage({
  api = exportApi,
  download = downloadJsonl,
}: ExportPageProps) {
  const [runId, setRunId] = useState("");
  const [result, setResult] = useState<ExportResult>();
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function createExport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult(undefined);
    setErrorMessage("");
    try {
      setResult(await api.export(runId.trim()));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Export could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="export-page">
      <form className="workflow-form" onSubmit={createExport}>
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
          {busy ? "Exporting…" : "Export releasable records"}
        </button>
      </form>

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
      {result && (
        <section aria-labelledby="export-result-title" className="export-result">
          <h3 id="export-result-title">Export manifest</h3>
          {result.status === "empty" ? (
            <p role="status">No releasable records are available for this run.</p>
          ) : (
            <p role="status">
              {result.recordCount} releasable{" "}
              {result.recordCount === 1 ? "record" : "records"} exported.
            </p>
          )}
          <dl>
            <div>
              <dt>Manifest status</dt>
              <dd>{result.status}</dd>
            </div>
            <div>
              <dt>Record count</dt>
              <dd>{result.recordCount}</dd>
            </div>
            <div>
              <dt>SHA-256</dt>
              <dd className="manifest-digest">{result.sha256}</dd>
            </div>
            <div>
              <dt>Manifest path</dt>
              <dd>{result.path}</dd>
            </div>
          </dl>
          {result.status === "exported" && (
            <button onClick={() => download(result)} type="button">
              Download JSONL
            </button>
          )}
        </section>
      )}
    </div>
  );
}

function downloadJsonl(result: ExportResult): void {
  const url = URL.createObjectURL(
    new Blob([result.content], { type: "application/x-ndjson" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${result.runId}.jsonl`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
