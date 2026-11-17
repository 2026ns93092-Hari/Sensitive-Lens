import { ApiClient } from "./api-client";

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = configuredApiBaseUrl
  ? `${configuredApiBaseUrl.replace(/\/+$/, "")}/`
  : "http://localhost:3000/api/";

export type ExportResult = {
  status: "exported" | "empty";
  manifestId: string;
  runId: string;
  recordCount: number;
  sha256: string;
  path: string;
  content: string;
};

export class ExportApi {
  constructor(private readonly client = new ApiClient(apiBaseUrl)) {}

  async export(runId: string): Promise<ExportResult> {
    const response = await this.client.getResponse(
      `runs/${encodeURIComponent(runId)}/export`,
    );
    const status = response.headers.get("X-Export-Status");
    const manifestId = response.headers.get("X-Export-Manifest-Id");
    const responseRunId = runId;
    const countHeader = response.headers.get("X-Record-Count");
    const recordCount = Number(countHeader);
    const sha256 = response.headers.get("X-Content-SHA256");
    const path = response.headers.get("X-Export-Manifest-Path");
    if (
      (status !== "exported" && status !== "empty") ||
      !manifestId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        manifestId,
      ) ||
      !countHeader ||
      !Number.isSafeInteger(recordCount) ||
      recordCount < 0 ||
      !sha256 ||
      !/^[a-f0-9]{64}$/.test(sha256) ||
      !path?.startsWith("data/exports/")
    ) {
      throw new Error("The server returned invalid export manifest metadata.");
    }
    if ((status === "empty") !== (recordCount === 0)) {
      throw new Error("The export status does not match its record count.");
    }
    const content = await response.text();
    if ((status === "empty") !== (content.length === 0)) {
      throw new Error("The export body does not match its reported status.");
    }
    return {
      status,
      manifestId,
      runId: responseRunId,
      recordCount,
      sha256,
      path,
      content,
    };
  }
}

export const exportApi = new ExportApi();
