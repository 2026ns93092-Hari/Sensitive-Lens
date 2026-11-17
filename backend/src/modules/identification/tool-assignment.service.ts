import { HttpError } from "../../middleware/error-handler.js";
import type { PatternId } from "../specifications/specification.schema.js";
import {
  patternRouteMatrix,
  type Part1BToolId,
  type ToolId,
} from "./tool-catalogue.js";

export type ToolAssignmentSnapshot = Record<string, Array<ToolId | Part1BToolId>>;

export function resolveToolAssignments(
  part: "1A" | "1B",
  patternIds: PatternId[],
  requestedAssignments?: Record<string, string[]>,
  allowLocalQwen = false,
): ToolAssignmentSnapshot {
  if (part !== "1A") {
    const requested = requestedAssignments?.["HC-025"];
    if (
      allowLocalQwen &&
      patternIds.length === 1 &&
      patternIds[0] === "HC-025" &&
      requested?.length === 1 &&
      requested[0] === "T09"
    ) {
      return { "HC-025": ["T09"] };
    }
    throw new HttpError(
      503,
      "PART_1B_DISABLED",
      "Part 1B tool assignments are disabled until approved configuration is implemented.",
    );
  }

  const assignments: ToolAssignmentSnapshot = {};
  for (const patternId of patternIds) {
    const route = patternRouteMatrix[patternId];
    const tools = route.identificationPart1A ?? [];
    assignments[patternId] = [...tools, route.generationTool];
  }

  if (requestedAssignments) {
    for (const patternId of patternIds) {
      const requested = requestedAssignments[patternId];
      if (!requested) {
        continue;
      }
      const approved = assignments[patternId];
      if (
        requested.length !== approved.length ||
        requested.some((tool, index) => tool !== approved[index])
      ) {
        throw new HttpError(
          400,
          "INVALID_TOOL_ASSIGNMENT",
          "Tool assignments must match the approved route for each selected pattern.",
        );
      }
    }
  }
  return assignments;
}
