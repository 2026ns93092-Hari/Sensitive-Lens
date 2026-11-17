import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

export async function validateOpenApiContract() {
  const contractPath = new URL("../reference/openapi.yaml", import.meta.url);
  const source = readFileSync(contractPath, "utf8");
  const contract = YAML.parse(source);
  const issues = [];

  if (contract.openapi !== "3.0.0") {
    issues.push("The API contract must use OpenAPI 3.0.0.");
  }
  if (Object.keys(contract.paths ?? {}).length !== 7) {
    issues.push("The API contract must define exactly seven paths.");
  }

  const expectedOperations = new Map([
    ["/specifications:post", "createSpecification"],
    ["/specifications/{specId}/lock:post", "lockSpecification"],
    ["/identify:post", "identify"],
    ["/runs:post", "createGenerationRun"],
    ["/runs/{runId}:get", "getRun"],
    ["/findings/{findingId}/disposition:post", "recordFindingDisposition"],
    ["/runs/{runId}/export:get", "exportReleasable"],
  ]);
  for (const [key, operationId] of expectedOperations) {
    const [path, method] = key.split(":");
    if (contract.paths?.[path]?.[method]?.operationId !== operationId) {
      issues.push(`The expected API operation is missing: ${operationId}.`);
    }
  }

  const imageRequest = contract.components?.schemas?.IdentifyImageRequest?.properties;
  if (
    !contract.paths?.["/identify"]?.post?.requestBody?.content?.[
      "multipart/form-data"
    ] ||
    imageRequest?.patternId?.enum?.join(",") !== "HC-059" ||
    imageRequest?.image?.["x-maxBytes"] !== 5 * 1024 * 1024
  ) {
    issues.push("The bounded HC-059 multipart request is not defined correctly.");
  }

  const specificationInput = contract.components?.schemas?.SpecificationInput;
  const specificationProperties = specificationInput?.properties ?? {};
  if (
    !["name", "part", "patterns", "demoVolumes"].every((field) =>
      specificationInput?.required?.includes(field),
    ) ||
    specificationProperties?.patterns?.uniqueItems !== true ||
    specificationProperties?.toolAssignments?.additionalProperties?.type !== "array" ||
    !contract.paths?.["/specifications"]?.post?.requestBody?.content?.[
      "application/json"
    ]
  ) {
    issues.push("The specification creation request does not match its contract.");
  }

  const lockRequest =
    contract.paths?.["/specifications/{specId}/lock"]?.post?.requestBody?.content?.[
      "application/json"
    ]?.schema?.$ref;
  const lockSchema =
    contract.components?.schemas?.LockSpecificationInput?.properties?.approvals;
  if (
    lockRequest !== "#/components/schemas/LockSpecificationInput" ||
    lockSchema?.minItems !== 3 ||
    lockSchema?.maxItems !== 3
  ) {
    issues.push("The specification lock approval contract is incomplete.");
  }

  const dispositionInput = contract.components?.schemas?.DispositionInput;
  const dispositionResponse = contract.components?.schemas?.DispositionResult;
  if (
    dispositionInput?.required?.join(",") !== "disposition,reviewerId" ||
    dispositionInput?.properties?.correctedPayload?.maxLength !== 10_000 ||
    dispositionResponse?.properties?.recordState?.enum?.join(",") !==
      "generated,validated,quarantined,releasable"
  ) {
    issues.push("The finding disposition contract does not match review behavior.");
  }

  const identifySchema = contract.components?.schemas?.IdentifyRequest;
  const identifyTextSchema = identifySchema?.properties?.texts?.items?.properties?.text;
  if (
    identifySchema?.properties?.specId?.format !== "uuid" ||
    identifySchema?.properties?.texts?.maxItems !== 100 ||
    identifyTextSchema?.maxLength !== 20_000
  ) {
    issues.push(
      "The identification request limits do not match backend zod validation.",
    );
  }

  const runSchema = contract.components?.schemas?.Run;
  const exportResponse =
    contract.paths?.["/runs/{runId}/export"]?.get?.responses?.["200"];
  if (
    !runSchema?.required?.includes("findings") ||
    !runSchema?.properties?.findings?.items?.$ref?.endsWith("FindingSummary") ||
    !exportResponse?.headers?.["X-Export-Status"]?.schema?.enum?.includes("empty") ||
    !exportResponse?.headers?.["X-Content-SHA256"]
  ) {
    issues.push("Run findings and export manifest response contracts are incomplete.");
  }

  const requiredStatuses = new Set(["200", "201", "202", "400", "404", "409", "503"]);
  const foundStatuses = new Set();
  for (const path of Object.values(contract.paths ?? {})) {
    for (const operation of Object.values(path ?? {})) {
      for (const status of Object.keys(operation?.responses ?? {})) {
        foundStatuses.add(status);
      }
    }
  }
  for (const status of requiredStatuses) {
    if (!foundStatuses.has(status)) {
      issues.push(`The API contract has no operation response for ${status}.`);
    }
  }

  const schemaPath = new URL(
    "../backend/src/contracts/api-schemas.ts",
    import.meta.url,
  );
  if (!readFileSync(schemaPath, "utf8").includes("identifyImageRequestSchema")) {
    issues.push("The backend zod API schemas are missing the HC-059 image schema.");
  }
  const reviewSchemaPath = new URL(
    "../backend/src/modules/findings/review.schema.ts",
    import.meta.url,
  );
  if (!readFileSync(reviewSchemaPath, "utf8").includes("reviewActionSchema")) {
    issues.push(
      "The backend zod review schema is missing the disposition action contract.",
    );
  }
  return issues;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const issues = await validateOpenApiContract();
  if (issues.length > 0) {
    for (const issue of issues) {
      process.stderr.write(`${issue}\n`);
    }
    process.exitCode = 1;
  } else {
    process.stdout.write("OpenAPI 3.0 contract and backend zod schemas pass.\n");
  }
}
