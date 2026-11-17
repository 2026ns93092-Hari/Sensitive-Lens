import { useState } from "react";
import type { FormEvent } from "react";
import { RunStatusCard } from "../../components/runs/run-status-card";
import {
  runApi,
  type RunApi as RunApiClient,
  type GenerationRun,
} from "../../services/run-api";

export function RunMonitorPage({ api = runApi }: { api?: Pick<RunApiClient, "get"> }) {
  const [runId, setRunId] = useState("");
  const [run, setRun] = useState<GenerationRun>();
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadRun(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const requestedRunId = runId.trim();
    if (!requestedRunId) {
      return;
    }
    setBusy(true);
    setErrorMessage("");
    setRun(undefined);
    try {
      setRun(await api.get(requestedRunId));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Run lookup failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="run-monitor-page">
      <form className="workflow-form" onSubmit={loadRun}>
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
          {busy ? "Loading…" : "Load run"}
        </button>
      </form>

      {errorMessage && (
        <p className="error-message" role="alert">
          {errorMessage}
        </p>
      )}
      {run && (
        <div className="run-result">
          <RunStatusCard run={run} />
          <button disabled={busy} onClick={() => void loadRun()} type="button">
            Refresh status
          </button>
        </div>
      )}
    </div>
  );
}
