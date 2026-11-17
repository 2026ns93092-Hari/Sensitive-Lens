import { describe, expect, it } from "vitest";
import {
  identifyImageRequestSchema,
  identifyTextRequestSchema,
  specificationInputSchema,
} from "./api-schemas.js";

describe("API zod contracts", () => {
  it("accepts a complete draft specification", () => {
    expect(
      specificationInputSchema.safeParse({
        name: "Synthetic demo",
        part: "1A",
        patterns: ["HC-004", "HC-009"],
        demoVolumes: { "HC-004": 10, "HC-009": 10 },
      }).success,
    ).toBe(true);
  });

  it("rejects images outside the HC-059 5 MiB allowlist", () => {
    const base = {
      specId: "00000000-0000-4000-8000-000000000001",
      patternId: "HC-059",
      image: {
        mimetype: "image/png",
        size: 5 * 1024 * 1024 + 1,
        buffer: Buffer.from("synthetic"),
      },
    };
    expect(identifyImageRequestSchema.safeParse(base).success).toBe(false);
    expect(
      identifyImageRequestSchema.safeParse({
        ...base,
        image: { ...base.image, size: 9, mimetype: "image/gif" },
      }).success,
    ).toBe(false);
  });

  it("accepts text requests but rejects empty batches", () => {
    expect(
      identifyTextRequestSchema.safeParse({
        specId: "00000000-0000-4000-8000-000000000001",
        texts: [{ id: "synthetic-1", text: "Synthetic text." }],
      }).success,
    ).toBe(true);
    expect(
      identifyTextRequestSchema.safeParse({
        specId: "00000000-0000-4000-8000-000000000001",
        texts: [],
      }).success,
    ).toBe(false);
  });
});
