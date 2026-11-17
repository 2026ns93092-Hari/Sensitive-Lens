import { HttpError } from "../../middleware/error-handler.js";
import type { PatternId } from "../specifications/specification.schema.js";
import type { Specification } from "../specifications/specification.repository.js";
import { templateCatalogue } from "./template-catalogue.js";

export const demoVolumes: Record<PatternId, number> = {
  "HC-004": 10,
  "HC-009": 10,
  "HC-015": 5,
  "HC-025": 10,
  "HC-046": 5,
  "HC-049": 10,
  "HC-058": 10,
  "HC-059": 5,
};

export type GeneratedRecord = {
  recordId: string;
  runId: string;
  patternId: PatternId;
  seed: number;
  templateVersion: "seeded-templates-v1";
  scenario: "positive" | "hard_positive" | "negative" | "hard_negative";
  expectedStatus: "positive" | "negative";
  lifecycleState: "generated";
  payload: string;
};

export function validateGenerationSpecification(specification: Specification): void {
  if (specification.status !== "locked") {
    throw new HttpError(
      409,
      "SPECIFICATION_NOT_LOCKED",
      "Generation requires a locked specification.",
    );
  }
  if (specification.part !== "1A") {
    throw new HttpError(
      503,
      "PART_1B_DISABLED",
      "Part 1B generation is disabled until approved configuration is implemented.",
    );
  }
  const selectedPatterns = new Set<string>(specification.patterns);
  if (
    specification.patterns.length !== Object.keys(demoVolumes).length ||
    Object.keys(demoVolumes).some((patternId) => !selectedPatterns.has(patternId)) ||
    Object.keys(specification.demoVolumes).length !== Object.keys(demoVolumes).length ||
    specification.patterns.some(
      (patternId) => specification.demoVolumes[patternId] !== demoVolumes[patternId],
    )
  ) {
    throw new HttpError(
      409,
      "INVALID_DEMO_VOLUMES",
      "Generation requires the agreed 65-record demo volumes for all patterns.",
    );
  }
}

export function* generateRecords(
  specification: Specification,
  runId: string,
): Generator<GeneratedRecord> {
  validateGenerationSpecification(specification);

  const seed = specification.seed ?? 0;
  for (const patternId of specification.patterns) {
    const count = demoVolumes[patternId];
    const templates = templateCatalogue[patternId];
    for (let index = 0; index < count; index += 1) {
      const templateIndex =
        (((seed + index) % templates.length) + templates.length) % templates.length;
      const template = templates[templateIndex];
      yield {
        recordId: `${runId}-${seed}-${patternId}-${String(index + 1).padStart(2, "0")}`,
        runId,
        patternId,
        seed,
        templateVersion: "seeded-templates-v1",
        scenario: template.scenario,
        expectedStatus: template.expectedStatus,
        lifecycleState: "generated",
        payload: template.payload,
      };
    }
  }
}
