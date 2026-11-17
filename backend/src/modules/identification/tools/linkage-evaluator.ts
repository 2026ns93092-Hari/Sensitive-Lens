import { findDateCandidates, findProcedureCodeCandidates } from "./regex-identifier.js";
import { findRuleEntities } from "./rule-ner-identifier.js";

export type LinkageDecision = {
  positive: boolean;
  reason: string;
};

export function evaluateQuasiIdentifierLinkage(text: string): LinkageDecision {
  const hasBirthDateContext = /\b(?:DOB|date of birth|birth date|born)\b/i.test(text);
  const hasDate = findDateCandidates(text).length > 0;
  const hasLocationQuasiIdentifier = findRuleEntities(text).some(
    (entity) => entity.type === "location",
  );
  const positive = hasBirthDateContext && hasDate && hasLocationQuasiIdentifier;
  return {
    positive,
    reason: positive
      ? "birth_date_with_quasi_identifier"
      : "missing_birth_date_or_quasi_identifier_combination",
  };
}

export function evaluateProcedureLinkage(text: string): LinkageDecision {
  const hasProcedureCode = findProcedureCodeCandidates(text).length > 0;
  const hasIdentifier = findRuleEntities(text).some(
    (entity) => entity.type === "person" || entity.type === "member_id",
  );
  const positive = hasProcedureCode && hasIdentifier;
  return {
    positive,
    reason: positive
      ? "procedure_code_with_patient_or_member_identifier"
      : "missing_procedure_code_or_patient_or_member_identifier",
  };
}
