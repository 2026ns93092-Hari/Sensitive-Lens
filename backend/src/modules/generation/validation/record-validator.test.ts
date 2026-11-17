import { describe, expect, it } from "vitest";
import { validateGeneratedRecord } from "./record-validator.js";

const validRecord = {
  recordId: "run-42-HC-004-01",
  runId: "run-42",
  patternId: "HC-004",
  seed: 42,
  templateVersion: "seeded-templates-v1",
  scenario: "positive",
  expectedStatus: "positive",
  lifecycleState: "generated",
  payload: "Synthetic DOB linked to fictional ZIP.",
};

describe("generated record validation", () => {
  it("passes the record contract and synthetic-content checks", () => {
    expect(validateGeneratedRecord(validRecord).checks).toEqual([
      { checkId: "record-schema", passed: true },
      { checkId: "synthetic-content", passed: true },
    ]);
  });

  it("fails closed for malformed records and content without a synthetic marker", () => {
    expect(
      validateGeneratedRecord({ ...validRecord, image: "not allowed" }).checks,
    ).toEqual([{ checkId: "record-schema", passed: false }]);
    expect(
      validateGeneratedRecord({
        ...validRecord,
        payload: "DOB linked to postal code.",
      }).checks,
    ).toContainEqual({ checkId: "synthetic-content", passed: false });
  });

  it("requires HC-059 to use a text description", () => {
    const report = validateGeneratedRecord({
      ...validRecord,
      patternId: "HC-059",
      payload: "Synthetic signature artifact.",
    });

    expect(report.checks).toContainEqual({
      checkId: "hc059-text-only",
      passed: false,
    });
  });
});
