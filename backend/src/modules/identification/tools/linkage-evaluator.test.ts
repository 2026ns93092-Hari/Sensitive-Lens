import { describe, expect, it } from "vitest";
import {
  evaluateProcedureLinkage,
  evaluateQuasiIdentifierLinkage,
} from "./linkage-evaluator.js";

describe("T03 pattern linkage evaluator", () => {
  it("requires a birth date and a second quasi-identifier for HC-004", () => {
    expect(evaluateQuasiIdentifierLinkage("DOB 04/12/1980, ZIP 90210").positive).toBe(
      true,
    );
    expect(evaluateQuasiIdentifierLinkage("DOB 04/12/1980").positive).toBe(false);
  });

  it("requires both a procedure code and an identifiable patient or member", () => {
    expect(
      evaluateProcedureLinkage("Patient Alex Example had CPT 59840").positive,
    ).toBe(true);
    expect(
      evaluateProcedureLinkage("CPT code 59840 is used in education").positive,
    ).toBe(false);
    expect(evaluateProcedureLinkage("Member ID M-12345 had HCPCS 59840").positive).toBe(
      true,
    );
  });
});
