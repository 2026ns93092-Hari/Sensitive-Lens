import { describe, expect, it } from "vitest";
import { toApiError } from "./error-handler.js";

describe("API errors", () => {
  it("returns generic safe errors without leaking exception messages", () => {
    const response = toApiError(new Error("synthetic-content-secret"));

    expect(response).toEqual({
      status: 500,
      body: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
      },
    });
    expect(JSON.stringify(response)).not.toContain("synthetic-content-secret");
  });
});
