import { describe, expect, it } from "vitest";
import { validateOpenApiContract } from "./contract-check.mjs";

describe("OpenAPI contract check", () => {
  it("accepts the seven-operation contract with the bounded HC-059 image route", async () => {
    await expect(validateOpenApiContract()).resolves.toEqual([]);
  });
});
