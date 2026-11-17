import { describe, expect, it } from "vitest";
import { patternRouteMatrix, toolCatalogue } from "./tool-catalogue.js";

describe("workbook-derived tool catalogue", () => {
  it("defines the eight workbook patterns and exact route coverage", () => {
    expect(Object.keys(patternRouteMatrix)).toHaveLength(8);
    expect(Object.keys(toolCatalogue)).toEqual(
      expect.arrayContaining(["T01", "T02", "T03", "T04", "T05", "T06", "T07", "T08"]),
    );
    expect(patternRouteMatrix["HC-004"].identificationPart1A).toEqual([
      "T01",
      "T02",
      "T03",
    ]);
    expect(patternRouteMatrix["HC-009"].identificationPart1A).toEqual([
      "T01",
      "T02",
      "T03",
    ]);
    expect(patternRouteMatrix["HC-004"].identificationPart1B).toEqual({
      required: ["T01", "T02", "T03"],
      optional: ["T09"],
    });
    for (const patternId of [
      "HC-015",
      "HC-025",
      "HC-046",
      "HC-049",
      "HC-058",
      "HC-059",
    ] as const) {
      expect(patternRouteMatrix[patternId].identificationPart1A).toBeNull();
      expect(patternRouteMatrix[patternId].identificationPart1B).toEqual({
        required: ["T09"],
        optional: [],
      });
    }
    expect(
      Object.values(patternRouteMatrix).every(
        (route) => route.generationTool === "T04",
      ),
    ).toBe(true);
  });
});
