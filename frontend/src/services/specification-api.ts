import { ApiClient } from "./api-client";

export const patternOptions = [
  { id: "HC-004", name: "Date of Birth", volume: 10 },
  { id: "HC-009", name: "Procedure Code (CPT / HCPCS)", volume: 10 },
  { id: "HC-015", name: "HIV / AIDS Status", volume: 5 },
  { id: "HC-025", name: "Free-text Clinical Notes", volume: 10 },
  { id: "HC-046", name: "Wearable / IoT Health Telemetry", volume: 5 },
  { id: "HC-049", name: "Caregiver / Family Member Data", volume: 10 },
  { id: "HC-058", name: "Online / Device / Advertising Identifier", volume: 10 },
  { id: "HC-059", name: "Signature / Handwriting Sample", volume: 5 },
] as const;

export type PatternId = (typeof patternOptions)[number]["id"];

export type SpecificationInput = {
  name: string;
  part: "1A";
  patterns: PatternId[];
  demoVolumes: Record<string, number>;
};

export type SpecificationApproval = {
  role: "domain_sme" | "privacy_reviewer" | "governance_approver";
  reviewerId: string;
  decision: "approved" | "rejected";
};

export type Specification = {
  id: string;
  name: string;
  part: "1A" | "1B";
  status: "draft" | "locked";
  patterns: PatternId[];
  demoVolumes: Record<string, number>;
  patternPolicies: Record<
    string,
    {
      patternName: string;
      definition: string;
      linkageRequirement: string;
      actionPolicy: string;
      detectionApproach: string;
    }
  >;
  toolAssignments: Record<string, string[]>;
};

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBaseUrl = configuredApiBaseUrl
  ? `${configuredApiBaseUrl.replace(/\/+$/, "")}/`
  : "http://localhost:3000/api/";

export class SpecificationApi {
  constructor(private readonly client = new ApiClient(apiBaseUrl)) {}

  create(input: SpecificationInput): Promise<Specification> {
    return this.client.post<Specification>("specifications", input);
  }

  lock(id: string, approvals: SpecificationApproval[]): Promise<Specification> {
    return this.client.post<Specification>(`specifications/${id}/lock`, {
      approvals,
    });
  }
}

export const specificationApi = new SpecificationApi();
