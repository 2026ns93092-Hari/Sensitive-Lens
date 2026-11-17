reference/tool-catalogue.md

# Sensitive Lens: Tool Catalogue (deterministic tools)

Status: draft for Spec Kit. Every tool is deterministic and runs without AI unless marked Part 1B.

Tools are assigned in the locked Execution Specification. The execution plane never substitutes tools.

## Part 1A tools (AI disabled, AI_ENABLED=false)

| ID | Tool | Purpose | Inputs | Outputs | Patterns |

|----|------|---------|--------|---------|----------|

| T01 | regex-identifier | Match structured formats (e.g. procedure codes, identifiers) | text, pattern rule set | candidate spans with pattern ID | HC-004, HC-009 |

| T02 | rule-ner-identifier | Rule-based entity recognition (patient name, member, dates, locations) | text, entity rules | entity mentions with type and span | HC-004, HC-009 |

| T03 | linkage-evaluator | Apply Linkage Requirement: quasi-identifier combination (HC-004) or procedure code + identifiable patient name/member (HC-009) | candidate spans, entity mentions, pattern policy | positive / negative decision with reason | HC-004, HC-009 |

| T04 | seeded-template-generator | Generate synthetic records from versioned templates and a fixed seed (positive, hard-positive, negative, hard-negative) | locked spec, pattern reference data, seed | records with stable IDs and labels | all eight (HC-059 as text descriptions only) |

| T05 | schema-validator | Validate records and API payloads against the zod schemas | record or payload | pass / fail with errors | all |

| T06 | lifecycle-manager | Move records generated -> validated -> quarantined -> releasable; failed checks quarantine and route to human review | record, check results | new state, finding | all |

| T07 | exporter | Stream releasable records to JSONL and write the manifest (counts, hash) | releasable records | JSONL file, manifest | all |

| T08 | manifest-reconciler | Reconcile manifest count and hash on restart | JSONL file, manifest | match / mismatch finding | all |

## Part 1B tools (disabled by default, approved configuration only)

| ID | Tool | Purpose | Notes |

|----|------|---------|-------|

| T09 | model-identify-adapter | Identification via the identify prompt contract | One approved model; credentials server-side; budget and timeout to be set; HC-059 uses the vision-capable route with one JPEG, PNG, or WebP image up to 5 MiB; timeouts count as not passed |

| T10 | model-generate-adapter | Generation via the generate prompt contract | Same constraints as T09; mock and live evidence kept separate |

## Not supported in the MVP

- Vision-based generation remains unsupported; HC-059 identification is supported only in Part 1B through approved T09 configuration.

- Rule-only subsets for HC-058 and HC-015 in Part 1A.

- Model fine-tuning; scale testing at 100,000+ records (P2).

## Route matrix (from the workbook Detection Approach)

| Pattern | Route | Identification Part 1A | Identification Part 1B | Generation |

|---------|-------|------------------------|------------------------|------------|

| HC-004 | Regex + NER | T01, T02, T03 | T01-T03 (+T09 optional) | T04 |

| HC-009 | Regex + NER | T01, T02, T03 | T01-T03 (+T09 optional) | T04 |

| HC-015 | NER + SLM-Reasoning | unsupported | T09 | T04 |

| HC-025 | NER + SLM-Reasoning | unsupported | T09 | T04 |

| HC-046 | Specialized + SLM | unsupported | T09 | T04 |

| HC-049 | NER + SLM-Reasoning | unsupported | T09 | T04 |

| HC-058 | Regex + Specialized + SLM-Reasoning | unsupported | T09 | T04 |

| HC-059 | Vision + Specialized | unsupported | T09 (approved vision-capable route) | T04 (text descriptions only) |

## Rules

- An unsupported identification returns `unsupported`, never no-match, and carries no accuracy claim.
- HC-059 image requests are Part 1B only, limited to 5 MiB and JPEG/PNG/WebP; reject invalid or oversized input before adapter invocation and do not persist or log image content.

- No tool sends real or personal data anywhere; fixtures are synthetic only.
