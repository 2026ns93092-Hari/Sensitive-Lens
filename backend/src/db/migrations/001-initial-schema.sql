CREATE TABLE execution_specifications (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  part TEXT NOT NULL CHECK (part IN ('1A', '1B')),
  status TEXT NOT NULL CHECK (status IN ('draft', 'locked')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  locked_at TEXT,
  seed INTEGER,
  choices_json TEXT NOT NULL CHECK (json_valid(choices_json))
);

CREATE TABLE pattern_reference (
  pattern_id TEXT PRIMARY KEY,
  pattern_name TEXT NOT NULL,
  definition TEXT NOT NULL,
  linkage_requirement TEXT NOT NULL,
  action_policy TEXT NOT NULL,
  detection_approach TEXT NOT NULL,
  positive_example TEXT NOT NULL,
  negative_example TEXT NOT NULL,
  available_parts_json TEXT NOT NULL CHECK (json_valid(available_parts_json)),
  generation_constraints_json TEXT NOT NULL CHECK (json_valid(generation_constraints_json)),
  reference_version TEXT NOT NULL
);

CREATE TABLE tool_assignments (
  specification_id TEXT NOT NULL REFERENCES execution_specifications(id),
  pattern_id TEXT NOT NULL REFERENCES pattern_reference(pattern_id),
  tool_id TEXT NOT NULL,
  tool_version TEXT NOT NULL,
  part TEXT NOT NULL CHECK (part IN ('1A', '1B')),
  approved INTEGER NOT NULL CHECK (approved IN (0, 1)),
  PRIMARY KEY (specification_id, pattern_id, tool_id)
);

CREATE TABLE generation_runs (
  id TEXT PRIMARY KEY,
  specification_id TEXT NOT NULL REFERENCES execution_specifications(id),
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  requested_count INTEGER NOT NULL CHECK (requested_count >= 0),
  generated_count INTEGER NOT NULL DEFAULT 0 CHECK (generated_count >= 0),
  requested_volumes_json TEXT NOT NULL CHECK (json_valid(requested_volumes_json)),
  state_counts_json TEXT NOT NULL CHECK (json_valid(state_counts_json)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT
);

CREATE TABLE synthetic_records (
  record_id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES generation_runs(id),
  pattern_id TEXT NOT NULL REFERENCES pattern_reference(pattern_id),
  lifecycle_state TEXT NOT NULL CHECK (lifecycle_state IN ('generated', 'validated', 'quarantined', 'releasable')),
  jsonl_line INTEGER NOT NULL CHECK (jsonl_line > 0),
  template_version TEXT NOT NULL,
  validation_summary_json TEXT NOT NULL CHECK (json_valid(validation_summary_json))
);

CREATE TABLE findings (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES generation_runs(id),
  record_id TEXT NOT NULL REFERENCES synthetic_records(record_id),
  check_id TEXT NOT NULL,
  result_details TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE review_dispositions (
  id TEXT PRIMARY KEY,
  finding_id TEXT NOT NULL REFERENCES findings(id),
  reviewer TEXT NOT NULL,
  disposition TEXT NOT NULL CHECK (disposition IN ('accepted', 'rejected', 'corrected')),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE evaluation_sets (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  part TEXT NOT NULL CHECK (part IN ('1A', '1B')),
  evidence_type TEXT NOT NULL CHECK (evidence_type IN ('mock', 'live')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (version, part, evidence_type)
);

CREATE TABLE evaluation_labels (
  id TEXT PRIMARY KEY,
  evaluation_set_id TEXT NOT NULL REFERENCES evaluation_sets(id),
  pattern_id TEXT NOT NULL REFERENCES pattern_reference(pattern_id),
  route TEXT NOT NULL,
  expected_positive INTEGER NOT NULL CHECK (expected_positive IN (0, 1)),
  label_json TEXT NOT NULL CHECK (json_valid(label_json)),
  author_id TEXT NOT NULL,
  reviewer_id TEXT NOT NULL,
  review_status TEXT NOT NULL CHECK (review_status IN ('pending', 'approved', 'disputed')),
  CHECK (author_id <> reviewer_id)
);

CREATE TABLE evaluation_results (
  id TEXT PRIMARY KEY,
  evaluation_set_id TEXT NOT NULL REFERENCES evaluation_sets(id),
  label_id TEXT NOT NULL REFERENCES evaluation_labels(id),
  pattern_id TEXT NOT NULL REFERENCES pattern_reference(pattern_id),
  route TEXT NOT NULL,
  prediction_status TEXT NOT NULL CHECK (prediction_status IN ('positive', 'negative', 'unsupported', 'abstention', 'timeout', 'unresolved')),
  exact_match INTEGER NOT NULL CHECK (exact_match IN (0, 1)),
  evidence_type TEXT NOT NULL CHECK (evidence_type IN ('mock', 'live')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE export_manifests (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES generation_runs(id),
  record_count INTEGER NOT NULL CHECK (record_count >= 0),
  sha256 TEXT NOT NULL,
  jsonl_path TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('staged', 'finalized', 'reconciliation_failed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX synthetic_records_run_lifecycle ON synthetic_records(run_id, lifecycle_state);
CREATE INDEX findings_run_record ON findings(run_id, record_id);
CREATE INDEX evaluation_labels_set_pattern_route ON evaluation_labels(evaluation_set_id, pattern_id, route);
CREATE INDEX evaluation_results_set_pattern_route ON evaluation_results(evaluation_set_id, pattern_id, route);
