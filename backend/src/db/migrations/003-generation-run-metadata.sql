ALTER TABLE generation_runs ADD COLUMN seed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE generation_runs ADD COLUMN error_code TEXT;
