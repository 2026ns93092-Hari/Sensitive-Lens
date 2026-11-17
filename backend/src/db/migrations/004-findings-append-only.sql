CREATE TRIGGER findings_prevent_update
BEFORE UPDATE ON findings
BEGIN
  SELECT RAISE(ABORT, 'findings are append-only');
END;

CREATE TRIGGER findings_prevent_delete
BEFORE DELETE ON findings
BEGIN
  SELECT RAISE(ABORT, 'findings are append-only');
END;
