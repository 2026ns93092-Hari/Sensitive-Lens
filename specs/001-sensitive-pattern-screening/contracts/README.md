# API Contract

`reference/openapi.yaml` is the canonical OpenAPI 3.0.0 contract. The API has seven operations and must remain aligned with backend zod schemas, Supertest cases, and frontend API clients. Run `npm run contract:check` after contract or API changes.

| Operation ID | Method and path | Success | Expected error responses |
|---|---|---:|---|
| `createSpecification` | `POST /specifications` | 201 | 400 |
| `lockSpecification` | `POST /specifications/{specId}/lock` | 200 | 400, 404, 409 |
| `identify` | `POST /identify` | 200 | 400, 404, 409, 503 |
| `createGenerationRun` | `POST /runs` | 202 | 400, 404, 409, 503 |
| `getRun` | `GET /runs/{runId}` | 200 | 404 |
| `recordFindingDisposition` | `POST /findings/{findingId}/disposition` | 200 | 400, 404, 409 |
| `exportReleasable` | `GET /runs/{runId}/export` | 200 | 404, 409 |

## Planned Part 1B Identify Contract Extension

Retain the existing JSON request for text identification. Add a multipart request option on the same `POST /identify` operation for approved image-based HC-059 Part 1B identification. The request carries the locked `specId`, pattern ID `HC-059`, and one JPEG, PNG, or WebP image no larger than 5 MiB. Reject invalid or oversized input before adapter invocation; do not persist or log image content. The Part 1A path remains text-only and AI-disabled. No eighth endpoint is added.

All API inputs and outputs are validated with zod. Error responses follow `{ code, message, details? }`; responses must not expose stack traces, secrets, or record content. Unsupported routes return an explicit `unsupported` result, never a negative result.
