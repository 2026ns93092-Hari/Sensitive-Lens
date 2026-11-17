import type { PatternId } from "../specifications/specification.schema.js";

export type ToolId = "T01" | "T02" | "T03" | "T04" | "T05" | "T06" | "T07" | "T08";
export type Part1BToolId = "T09";

export const toolCatalogue: Record<ToolId, { name: string; part: "1A" }> = {
  T01: { name: "regex-identifier", part: "1A" },
  T02: { name: "rule-ner-identifier", part: "1A" },
  T03: { name: "linkage-evaluator", part: "1A" },
  T04: { name: "seeded-template-generator", part: "1A" },
  T05: { name: "schema-validator", part: "1A" },
  T06: { name: "lifecycle-manager", part: "1A" },
  T07: { name: "exporter", part: "1A" },
  T08: { name: "manifest-reconciler", part: "1A" },
};

type PatternRoute = {
  workbookRoute: string;
  identificationPart1A: ToolId[] | null;
  identificationPart1B: {
    required: ToolId[] | Part1BToolId[];
    optional: Part1BToolId[];
  };
  generationTool: "T04";
};

export const patternRouteMatrix: Record<PatternId, PatternRoute> = {
  "HC-004": {
    workbookRoute: "Regex + NER",
    identificationPart1A: ["T01", "T02", "T03"],
    identificationPart1B: {
      required: ["T01", "T02", "T03"],
      optional: ["T09"],
    },
    generationTool: "T04",
  },
  "HC-009": {
    workbookRoute: "Regex + NER",
    identificationPart1A: ["T01", "T02", "T03"],
    identificationPart1B: {
      required: ["T01", "T02", "T03"],
      optional: ["T09"],
    },
    generationTool: "T04",
  },
  "HC-015": {
    workbookRoute: "NER + SLM-Reasoning",
    identificationPart1A: null,
    identificationPart1B: { required: ["T09"], optional: [] },
    generationTool: "T04",
  },
  "HC-025": {
    workbookRoute: "NER + SLM-Reasoning",
    identificationPart1A: null,
    identificationPart1B: { required: ["T09"], optional: [] },
    generationTool: "T04",
  },
  "HC-046": {
    workbookRoute: "Specialized + SLM",
    identificationPart1A: null,
    identificationPart1B: { required: ["T09"], optional: [] },
    generationTool: "T04",
  },
  "HC-049": {
    workbookRoute: "NER + SLM-Reasoning",
    identificationPart1A: null,
    identificationPart1B: { required: ["T09"], optional: [] },
    generationTool: "T04",
  },
  "HC-058": {
    workbookRoute: "Regex + Specialized + SLM-Reasoning",
    identificationPart1A: null,
    identificationPart1B: { required: ["T09"], optional: [] },
    generationTool: "T04",
  },
  "HC-059": {
    workbookRoute: "Vision + Specialized",
    identificationPart1A: null,
    identificationPart1B: { required: ["T09"], optional: [] },
    generationTool: "T04",
  },
};
