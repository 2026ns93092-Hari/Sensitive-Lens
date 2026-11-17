import { describe, expect, it } from "vitest";
import { findRuleEntities } from "./rule-ner-identifier.js";

describe("T02 rule-based entity recognizer", () => {
  it("recognizes synthetic patient, member and location entities", () => {
    const entities = findRuleEntities(
      "Patient Alex Example has member ID M-12345 and ZIP 90210.",
    );

    expect(entities.map((entity) => entity.type)).toEqual([
      "person",
      "member_id",
      "location",
    ]);
  });

  it("returns no identity entities for educational prose", () => {
    expect(
      findRuleEntities("Educational example: CPT code 59840 is discussed."),
    ).toEqual([]);
  });
});
