import { describe, expect, it } from "vitest";
import { findDateCandidates, findProcedureCodeCandidates } from "./regex-identifier.js";

describe("T01 regex identifier", () => {
  it("finds date and explicitly labelled procedure-code candidates", () => {
    expect(findDateCandidates("DOB 04/12/1980")).toHaveLength(1);
    expect(
      findProcedureCodeCandidates("Synthetic patient had CPT 59840."),
    ).toHaveLength(1);
  });

  it("does not classify generic five-digit numbers as procedure codes", () => {
    expect(findProcedureCodeCandidates("Synthetic reference 59840.")).toEqual([]);
  });
});
