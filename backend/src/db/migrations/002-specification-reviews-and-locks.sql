CREATE TABLE specification_reviews (
  id TEXT PRIMARY KEY,
  specification_id TEXT NOT NULL REFERENCES execution_specifications(id),
  role TEXT NOT NULL CHECK (
    role IN ('domain_sme', 'privacy_reviewer', 'governance_approver')
  ),
  reviewer_id TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX specification_reviews_specification
  ON specification_reviews(specification_id, created_at);

CREATE TRIGGER locked_specification_immutable
BEFORE UPDATE ON execution_specifications
WHEN OLD.status = 'locked'
BEGIN
  SELECT RAISE(ABORT, 'locked specifications are immutable');
END;

CREATE TRIGGER locked_tool_assignment_insert
BEFORE INSERT ON tool_assignments
WHEN (
  SELECT status
  FROM execution_specifications
  WHERE id = NEW.specification_id
) = 'locked'
BEGIN
  SELECT RAISE(ABORT, 'locked tool assignments are immutable');
END;

CREATE TRIGGER locked_tool_assignment_update
BEFORE UPDATE ON tool_assignments
WHEN (
  SELECT status
  FROM execution_specifications
  WHERE id = OLD.specification_id
) = 'locked'
BEGIN
  SELECT RAISE(ABORT, 'locked tool assignments are immutable');
END;

CREATE TRIGGER locked_tool_assignment_delete
BEFORE DELETE ON tool_assignments
WHEN (
  SELECT status
  FROM execution_specifications
  WHERE id = OLD.specification_id
) = 'locked'
BEGIN
  SELECT RAISE(ABORT, 'locked tool assignments are immutable');
END;

CREATE TRIGGER specification_reviews_append_only_update
BEFORE UPDATE ON specification_reviews
BEGIN
  SELECT RAISE(ABORT, 'specification reviews are append-only');
END;

CREATE TRIGGER specification_reviews_append_only_delete
BEFORE DELETE ON specification_reviews
BEGIN
  SELECT RAISE(ABORT, 'specification reviews are append-only');
END;
