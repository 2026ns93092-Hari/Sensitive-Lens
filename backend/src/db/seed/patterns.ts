export type PatternReferenceSeed = {
  patternId: string;
  patternName: string;
  definition: string;
  linkageRequirement: string;
  actionPolicy: string;
  detectionApproach: string;
  positiveExample: string;
  negativeExample: string;
  availableParts: string[];
  generationConstraints: string[];
};

const genericNegative =
  "Training/template reference to the pattern only; no real person, record, account, event, or resolvable value is present.";

export const patterns: PatternReferenceSeed[] = [
  {
    patternId: "HC-004",
    patternName: "Date of Birth",
    definition: "The patient's date of birth (day-level).",
    linkageRequirement: "requires_quasi_combo",
    actionPolicy: "Mask (generalize)",
    detectionApproach: "Regex + NER",
    positiveExample:
      "Synthetic DOB 07/14/1991 linked to quasi-identifiers; generalize to year or age band.",
    negativeExample: genericNegative,
    availableParts: ["1A", "1B"],
    generationConstraints: [],
  },
  {
    patternId: "HC-009",
    patternName: "Procedure Code (CPT / HCPCS)",
    definition:
      "The coded medical procedure or service performed for a patient (CPT/HCPCS).",
    linkageRequirement: "requires_identifier",
    actionPolicy: "Review",
    detectionApproach: "Regex + NER",
    positiveExample:
      "Synthetic CPT 59840 performed 02/2025 with an identifiable patient or member.",
    negativeExample: genericNegative,
    availableParts: ["1A", "1B"],
    generationConstraints: [],
  },
  {
    patternId: "HC-015",
    patternName: "HIV / AIDS Status",
    definition: "A patient's HIV/AIDS status, viral load, or related result.",
    linkageRequirement: "requires_identifier",
    actionPolicy: "Block",
    detectionApproach: "NER + SLM-Reasoning",
    positiveExample: "Synthetic HIV status with a fictional member reference.",
    negativeExample: genericNegative,
    availableParts: ["1B"],
    generationConstraints: [],
  },
  {
    patternId: "HC-025",
    patternName: "Free-text Clinical Notes",
    definition:
      "Free-text clinical notes that mix identity and clinical detail in prose.",
    linkageRequirement: "requires_identifier",
    actionPolicy: "Review",
    detectionApproach: "NER + SLM-Reasoning",
    positiveExample:
      "Synthetic clinical note with fictional patient reference and clinical detail.",
    negativeExample: genericNegative,
    availableParts: ["1B"],
    generationConstraints: [],
  },
  {
    patternId: "HC-046",
    patternName: "Wearable / IoT Health Telemetry",
    definition:
      "Continuous health and location data streamed from a wearable/IoT device.",
    linkageRequirement: "requires_identifier",
    actionPolicy: "Encrypt / Mask",
    detectionApproach: "Specialized + SLM",
    positiveExample: "Synthetic CGM stream with fictional home GPS reference.",
    negativeExample: genericNegative,
    availableParts: ["1B"],
    generationConstraints: [],
  },
  {
    patternId: "HC-049",
    patternName: "Caregiver / Family Member Data",
    definition:
      "Identifying data about a patient's caregiver or family member (third-party PHI).",
    linkageRequirement: "requires_quasi_combo",
    actionPolicy: "Redact",
    detectionApproach: "NER + SLM-Reasoning",
    positiveExample:
      "Synthetic family-history detail linked to a fictional patient context.",
    negativeExample: genericNegative,
    availableParts: ["1B"],
    generationConstraints: [],
  },
  {
    patternId: "HC-058",
    patternName: "Online / Device / Advertising Identifier",
    definition: "An online, device, or advertising identifier linked to a person.",
    linkageRequirement: "requires_quasi_combo",
    actionPolicy: "Mask / Block / Encrypt",
    detectionApproach: "Regex + Specialized + SLM-Reasoning",
    positiveExample: "Advertising ID linked to visits to an oncology scheduling page",
    negativeExample: genericNegative,
    availableParts: ["1B"],
    generationConstraints: [],
  },
  {
    patternId: "HC-059",
    patternName: "Signature / Handwriting Sample",
    definition: "A person's signature or handwriting sample.",
    linkageRequirement: "requires_identifier",
    actionPolicy: "Redact / Encrypt",
    detectionApproach: "Vision + Specialized",
    positiveExample: "Signed synthetic surgical consent form with patient signature",
    negativeExample: genericNegative,
    availableParts: ["1B"],
    generationConstraints: ["Part 1A text descriptions only"],
  },
];
