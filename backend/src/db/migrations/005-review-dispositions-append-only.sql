CREATE TRIGGER review_dispositions_prevent_update
BEFORE UPDATE ON review_dispositions
BEGIN
  SELECT RAISE(ABORT, 'review dispositions are append-only');
END;

CREATE TRIGGER review_dispositions_prevent_delete
BEFORE DELETE ON review_dispositions
BEGIN
  SELECT RAISE(ABORT, 'review dispositions are append-only');
END;
