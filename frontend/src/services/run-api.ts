import { ApiClient } from "./api-client";

export type RunStatus = "queued" | "running" | "completed" | "failed";
export type RecordLifecycleState =
  "generated" | "validated" | "quarantined" | "releasable";

export type FindingSummary = {
  id: string;
  recordId: string;
  patternId:
    | "HC-004"
    | "HC-009"
    | "HC-015"
    | "HC-025"
    | "HC-046"
    | "HC-049"
    | "HC-058"
    | "HC-059";
  correctionOptions: string[];
  checkId:
    "record-schema" | "synthetic-content" | "hc059-text-only" | "validation-required";
  resultDetails: string;
  createdAt: string;
  recordState: RecordLifecycleState;
  reviewHistory: Array<{
    reviewerId: string;
    disposition: "accepted" | "rejected" | "corrected";
    createdAt: string;
  }>;
};

export type GenerationRun = {
  id: string;
  specId: string;
  status: RunStatus;
  requestedCount: number;
  generatedCount: number;
  stateCounts: {
    generated: number;
    validated: number;
    quarantined: number;
    releasable: number;
  };
  findings: FindingSummary[];
  errorCode?: string;
};

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = configuredApiBaseUrl
  ? `${configuredApiBaseUrl.replace(/\/+$/, "")}/`
  : "http://localhost:3000/api/";

export class RunApi {
  constructor(private readonly client = new ApiClient(apiBaseUrl)) {}

  get(runId: string): Promise<GenerationRun> {
    return this.client.get<GenerationRun>(`runs/${encodeURIComponent(runId)}`);
  }
}

export const runApi = new RunApi();
