import { ApiClient } from "./api-client";
import type { FindingSummary, GenerationRun, RecordLifecycleState } from "./run-api";

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = configuredApiBaseUrl
  ? `${configuredApiBaseUrl.replace(/\/+$/, "")}/`
  : "http://localhost:3000/api/";

export type ReviewActionInput = {
  reviewerId: string;
  disposition: "accepted" | "rejected" | "corrected";
  correctedPayload?: string;
};

export type ReviewActionResult = {
  id: string;
  findingId: string;
  reviewerId: string;
  disposition: ReviewActionInput["disposition"];
  createdAt: string;
  recordState: RecordLifecycleState;
  revalidationStatus: "not_requested" | "awaiting_review" | "passed" | "failed";
  findingsCreated: number;
};

export class FindingsApi {
  constructor(private readonly client = new ApiClient(apiBaseUrl)) {}

  async listForRun(runId: string): Promise<FindingSummary[]> {
    const run = await this.client.get<GenerationRun>(
      `runs/${encodeURIComponent(runId)}`,
    );
    return run.findings;
  }

  recordDisposition(
    findingId: string,
    input: ReviewActionInput,
  ): Promise<ReviewActionResult> {
    return this.client.post<ReviewActionResult>(
      `findings/${encodeURIComponent(findingId)}/disposition`,
      input,
    );
  }
}

export const findingsApi = new FindingsApi();
