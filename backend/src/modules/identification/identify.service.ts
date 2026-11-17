import type Database from "better-sqlite3";
import {
  identifyTextRequestSchema,
  type IdentifyResult,
} from "../../contracts/api-schemas.js";
import { HttpError } from "../../middleware/error-handler.js";
import { SpecificationRepository } from "../specifications/specification.repository.js";
import { patternRouteMatrix } from "./tool-catalogue.js";
import {
  evaluateProcedureLinkage,
  evaluateQuasiIdentifierLinkage,
} from "./tools/linkage-evaluator.js";

export function identifyText(
  database: Database.Database,
  input: unknown,
  aiEnabled = false,
): { results: IdentifyResult[] } {
  const request = identifyTextRequestSchema.parse(input);
  const specification = new SpecificationRepository(database).getById(request.specId);
  if (!specification) {
    throw new HttpError(404, "NOT_FOUND", "The specification was not found.");
  }
  if (specification.status !== "locked") {
    throw new HttpError(
      409,
      "SPECIFICATION_NOT_LOCKED",
      "Identification requires a locked specification.",
    );
  }
  if (specification.part === "1A" && aiEnabled) {
    throw new HttpError(
      409,
      "AI_MUST_BE_DISABLED",
      "Part 1A identification requires AI to be disabled.",
    );
  }

  const results: IdentifyResult[] = [];
  for (const text of request.texts) {
    for (const patternId of specification.patterns) {
      const route = patternRouteMatrix[patternId];
      if (specification.part !== "1A" || route.identificationPart1A === null) {
        results.push({
          textId: text.id,
          patternId,
          status: "unsupported",
          reason: "identification_route_not_supported_in_this_increment",
        });
        continue;
      }

      const decision =
        patternId === "HC-004"
          ? evaluateQuasiIdentifierLinkage(text.text)
          : evaluateProcedureLinkage(text.text);
      results.push({
        textId: text.id,
        patternId,
        status: decision.positive ? "positive" : "negative",
        route: route.identificationPart1A.join("+"),
        reason: decision.reason,
      });
    }
  }
  return { results };
}
