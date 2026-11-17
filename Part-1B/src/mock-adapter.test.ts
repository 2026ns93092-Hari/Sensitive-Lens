import { describe, expect, it } from "vitest";
import {
  generateMockResult,
  mockResultSchema,
  type MockAdapterRequest,
} from "./mock-adapter.js";

const enabledEnv = { AI_ENABLED: "true", USE_MOCK_AI: "true" };
const normalRequest: MockAdapterRequest = {
  caseId: "HC025-N-001",
  patternId: "HC-025",
  input: "Synthetic subject S-001 has an active diagnosis of asthma.",
  responseMode: "standard",
};

describe("generateMockResult", () => {
  it("returns a schema-valid HC-025 result when both mock flags are enabled", async () => {
    const result = await generateMockResult(normalRequest, {
      env: enabledEnv,
      seed: 1,
    });

    expect(mockResultSchema.safeParse(result).success).toBe(true);
    expect(result).toMatchObject({
      patternId: "HC-025",
      linkageFound: true,
      status: "positive",
    });
  });

  it.each([
    [{ AI_ENABLED: "false", USE_MOCK_AI: "true" }],
    [{ AI_ENABLED: "true", USE_MOCK_AI: "false" }],
    [{ AI_ENABLED: "true" }],
  ])("refuses to execute unless both mock flags are true", async (env) => {
    await expect(generateMockResult(normalRequest, { env })).rejects.toThrow(
      "Mock adapter is disabled",
    );
  });

  it("varies reasoning reproducibly with the seed", async () => {
    const first = await generateMockResult(normalRequest, {
      env: enabledEnv,
      seed: 1,
    });
    const repeated = await generateMockResult(normalRequest, {
      env: enabledEnv,
      seed: 1,
    });
    const varied = await generateMockResult(normalRequest, {
      env: enabledEnv,
      seed: 2,
    });

    expect(first).toEqual(repeated);
    expect(varied).not.toEqual(first);
  });

  it("supports low-confidence cases before calibration", async () => {
    const result = await generateMockResult(
      { ...normalRequest, responseMode: "low_confidence" },
      { env: enabledEnv, calibrated: false },
    );

    expect(mockResultSchema.safeParse(result).success).toBe(true);
    expect(result).toMatchObject({ confidence: 0.82, status: "positive" });
  });

  it("raises low-confidence cases after calibration", async () => {
    const result = await generateMockResult(
      { ...normalRequest, responseMode: "low_confidence" },
      { env: enabledEnv, calibrated: true },
    );

    expect(result).toMatchObject({ confidence: 0.93, status: "positive" });
  });

  it("exposes malformed mode for the harness to reject", async () => {
    const result = await generateMockResult(
      { ...normalRequest, responseMode: "malformed" },
      { env: enabledEnv },
    );

    expect(mockResultSchema.safeParse(result).success).toBe(false);
  });

  it("returns explicit unsupported results outside HC-025", async () => {
    const result = await generateMockResult(
      { ...normalRequest, patternId: "HC-015" },
      { env: enabledEnv },
    );

    expect(result).toMatchObject({
      patternId: "HC-015",
      status: "unsupported",
    });
    expect(mockResultSchema.safeParse(result).success).toBe(true);
  });
});
