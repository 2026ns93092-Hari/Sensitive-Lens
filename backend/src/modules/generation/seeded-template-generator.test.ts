import { describe, expect, it } from "vitest";
import { generateRecords } from "./seeded-template-generator.js";
import type { Specification } from "../specifications/specification.repository.js";

const lockedDemoSpecification: Specification = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Synthetic demo",
  part: "1A",
  status: "locked",
  createdAt: "2026-01-01T00:00:00.000Z",
  lockedAt: "2026-01-01T00:00:00.000Z",
  patterns: [
    "HC-004",
    "HC-009",
    "HC-015",
    "HC-025",
    "HC-046",
    "HC-049",
    "HC-058",
    "HC-059",
  ],
  demoVolumes: {
    "HC-004": 10,
    "HC-009": 10,
    "HC-015": 5,
    "HC-025": 10,
    "HC-046": 5,
    "HC-049": 10,
    "HC-058": 10,
    "HC-059": 5,
  },
  patternPolicies: {},
  toolAssignments: {},
  seed: 42,
};

describe("seeded template generator", () => {
  it("generates exactly 65 stable records with the agreed pattern volumes", () => {
    const records = Array.from(
      generateRecords(lockedDemoSpecification, "run-synthetic-1"),
    );
    const counts = records.reduce<Record<string, number>>(
      (result, record) => ({
        ...result,
        [record.patternId]: (result[record.patternId] ?? 0) + 1,
      }),
      {},
    );

    expect(records).toHaveLength(65);
    expect(records.map((record) => record.recordId)).toHaveLength(
      new Set(records.map((record) => record.recordId)).size,
    );
    expect(counts).toEqual(lockedDemoSpecification.demoVolumes);
    expect(
      records
        .filter((record) => record.patternId === "HC-059")
        .every(
          (record) =>
            typeof record.payload === "string" &&
            !("image" in record) &&
            record.payload.includes("description"),
        ),
    ).toBe(true);
  });

  it("is deterministic for a fixed seed and run ID", () => {
    expect(
      Array.from(generateRecords(lockedDemoSpecification, "run-synthetic-1")),
    ).toEqual(Array.from(generateRecords(lockedDemoSpecification, "run-synthetic-1")));
  });

  it("requires a locked Part 1A specification with the exact demo set", () => {
    expect(() =>
      Array.from(
        generateRecords(
          { ...lockedDemoSpecification, status: "draft" },
          "run-synthetic-1",
        ),
      ),
    ).toThrow(/locked specification/);
    expect(() =>
      Array.from(
        generateRecords(
          {
            ...lockedDemoSpecification,
            demoVolumes: { ...lockedDemoSpecification.demoVolumes, "HC-059": 6 },
          },
          "run-synthetic-1",
        ),
      ),
    ).toThrow(/65-record demo volumes/);
  });
});
