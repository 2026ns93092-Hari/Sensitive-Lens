import { describe, expect, it } from "vitest";
import { HttpError } from "../../middleware/error-handler.js";
import { resolveToolAssignments } from "./tool-assignment.service.js";

describe("locked tool assignment resolution", () => {
  it("uses only approved Part 1A tools for selected patterns", () => {
    expect(resolveToolAssignments("1A", ["HC-004", "HC-015"])).toEqual({
      "HC-004": ["T01", "T02", "T03", "T04"],
      "HC-015": ["T04"],
    });
  });

  it("rejects tool substitutions and keeps Part 1B disabled", () => {
    expect(() =>
      resolveToolAssignments("1A", ["HC-004"], { "HC-004": ["T09"] }),
    ).toThrow(HttpError);
    expect(() => resolveToolAssignments("1B", ["HC-004"])).toThrow(HttpError);
  });
});
