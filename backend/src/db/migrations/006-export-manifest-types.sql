ALTER TABLE export_manifests
ADD COLUMN manifest_type TEXT NOT NULL DEFAULT 'generation'
CHECK (manifest_type IN ('generation', 'export'));
