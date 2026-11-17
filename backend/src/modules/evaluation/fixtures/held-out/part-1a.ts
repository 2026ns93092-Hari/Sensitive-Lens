import type { EvaluationLabel } from "../../evaluation-label.schema.js";

const route = "T01+T02+T03";

function pad(value: number): string {
  return value.toString().padStart(3, "0");
}

function twoDigits(value: number): string {
  return value.toString().padStart(2, "0");
}

export function* createPart1AHeldOutLabels(): Generator<EvaluationLabel> {
  for (let index = 0; index < 50; index += 1) {
    yield {
      id: `hc004-positive-${pad(index + 1)}`,
      text: `DOB 1980-${twoDigits((index % 12) + 1)}-15, ZIP 00000`,
      patternId: "HC-004",
      route,
      expectedStatus: "positive",
      authorId: "synthetic-label-author",
      reviewerId: null,
      reviewStatus: "pending_review",
    };
  }
  for (let index = 0; index < 50; index += 1) {
    const text =
      index < 25
        ? `DOB 1981-${twoDigits((index % 12) + 1)}-15`
        : `Date 1982-${twoDigits((index % 12) + 1)}-15, ZIP 00000`;
    yield {
      id: `hc004-negative-${pad(index + 1)}`,
      text,
      patternId: "HC-004",
      route,
      expectedStatus: "negative",
      authorId: "synthetic-label-author",
      reviewerId: null,
      reviewStatus: "pending_review",
    };
  }
  for (let index = 0; index < 50; index += 1) {
    yield {
      id: `hc009-positive-${pad(index + 1)}`,
      text: `Patient Synthetic Example record ${pad(index + 1)} underwent CPT ${10000 + index}.`,
      patternId: "HC-009",
      route,
      expectedStatus: "positive",
      authorId: "synthetic-label-author",
      reviewerId: null,
      reviewStatus: "pending_review",
    };
  }
  for (let index = 0; index < 50; index += 1) {
    const text =
      index < 25
        ? `CPT code ${10000 + index} is used in an educational example.`
        : "Patient Synthetic Person did not have a procedure.";
    yield {
      id: `hc009-negative-${pad(index + 1)}`,
      text,
      patternId: "HC-009",
      route,
      expectedStatus: "negative",
      authorId: "synthetic-label-author",
      reviewerId: null,
      reviewStatus: "pending_review",
    };
  }
}
