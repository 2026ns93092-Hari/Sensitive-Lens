import type { PatternId } from "../specifications/specification.schema.js";

export type GenerationTemplate = {
  scenario: "positive" | "hard_positive" | "negative" | "hard_negative";
  expectedStatus: "positive" | "negative";
  payload: string;
};

export const templateCatalogue: Record<PatternId, GenerationTemplate[]> = {
  "HC-004": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload: "Synthetic DOB 1980-01-15 linked to synthetic ZIP 00000.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload: "Synthetic birth date 1984-06-22 with synthetic postal code 00000.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload: "Synthetic DOB 1980-01-15 without a quasi-identifier combination.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Synthetic service date 1984-06-22 with an unrelated ZIP 00000.",
    },
  ],
  "HC-009": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload: "Synthetic Patient Example Person had CPT 59840.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload: "Synthetic member ID M-00001 had HCPCS 59840.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload: "Synthetic educational mention: CPT code 59840 is used in this example.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Synthetic Patient Example Person has no associated procedure code.",
    },
  ],
  "HC-015": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload: "Synthetic patient reference X-00001 has a fictional HIV status.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload: "Synthetic lab example X-00002 has a fictional viral-load result.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload:
        "Synthetic educational description of HIV terminology with no patient reference.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Synthetic patient reference X-00003 has no HIV-related result.",
    },
  ],
  "HC-025": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload: "Synthetic patient Example A describes a fictional clinical visit.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload: "Synthetic patient Example B has a fictional note with mixed details.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload: "Generic fictional clinical note with no identity reference.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Synthetic note template contains no patient or clinical details.",
    },
  ],
  "HC-046": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload:
        "Synthetic wearable stream for device X-00001 includes fictional location data.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload:
        "Synthetic sensor series for subject X-00002 contains fictional health readings.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload:
        "Unlinked synthetic telemetry sample with no person or location reference.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Fictional device status without health or location data.",
    },
  ],
  "HC-049": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload:
        "Synthetic patient Example A is linked to fictional caregiver Example B.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload: "Synthetic family member Example C is linked to subject X-00001.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload:
        "Generic fictional family-history topic with no patient or caregiver linkage.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Synthetic caregiver topic without a second quasi-identifier.",
    },
  ],
  "HC-058": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload:
        "Synthetic device ID DEVICE-00001 is linked to a fictional clinic visit.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload:
        "Synthetic advertising ID AD-00002 is linked to a fictional oncology page.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload:
        "Generic fictional device identifier format with no linked person or event.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Synthetic advertising ID AD-00003 appears without sensitive context.",
    },
  ],
  "HC-059": [
    {
      scenario: "positive",
      expectedStatus: "positive",
      payload:
        "Text description of a synthetic patient signature on a fictional consent form.",
    },
    {
      scenario: "hard_positive",
      expectedStatus: "positive",
      payload: "Text description of synthetic handwriting linked to subject X-00001.",
    },
    {
      scenario: "negative",
      expectedStatus: "negative",
      payload: "Text description of a form with no signature or handwriting.",
    },
    {
      scenario: "hard_negative",
      expectedStatus: "negative",
      payload: "Text description of an unsigned synthetic form.",
    },
  ],
};
