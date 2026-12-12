CREATE TABLE report_recordings (
    recording_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL UNIQUE REFERENCES bug_reports(id) ON DELETE CASCADE,
    storage_provider VARCHAR(16) NOT NULL CHECK (storage_provider IN ('local', 's3')),
    object_key UUID NOT NULL UNIQUE,
    size_bytes INTEGER NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760),
    sha256 VARCHAR(64) NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Recordings use the same immutable keys and committed deletion queue as images.
CREATE TRIGGER queue_recording_deletion
    AFTER DELETE OR UPDATE OF object_key ON report_recordings
    FOR EACH ROW EXECUTE FUNCTION queue_image_deletion();
