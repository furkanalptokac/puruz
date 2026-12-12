-- V8 bytes remain readable until the API has verified their external copy.
ALTER TABLE stored_images
    ALTER COLUMN content DROP NOT NULL,
    ADD COLUMN storage_provider VARCHAR(16),
    ADD COLUMN object_key UUID UNIQUE,
    ADD COLUMN size_bytes INTEGER,
    ADD COLUMN sha256 VARCHAR(64),
    ADD CONSTRAINT image_storage CHECK (
        (content IS NOT NULL AND num_nonnulls(storage_provider, object_key, size_bytes, sha256) = 0)
        OR
        (content IS NULL AND num_nonnulls(storage_provider, object_key, size_bytes, sha256) = 4
            AND storage_provider IN ('local', 's3')
            AND size_bytes BETWEEN 1 AND CASE WHEN user_id IS NOT NULL THEN 150000 ELSE 3145728 END
            AND sha256 ~ '^[0-9a-f]{64}$')
    );

-- The queue participates in the same transaction, including cascading deletes.
CREATE TABLE storage_deletions (
    object_key UUID PRIMARY KEY,
    storage_provider VARCHAR(16) NOT NULL CHECK (storage_provider IN ('local', 's3')),
    retry_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX storage_deletions_due ON storage_deletions (storage_provider, retry_at);

CREATE FUNCTION queue_image_deletion() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.object_key IS NOT NULL AND
            (TG_OP = 'DELETE' OR OLD.object_key IS DISTINCT FROM NEW.object_key) THEN
        INSERT INTO storage_deletions (object_key, storage_provider)
        VALUES (OLD.object_key, OLD.storage_provider);
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER queue_image_deletion
    AFTER DELETE OR UPDATE OF object_key ON stored_images
    FOR EACH ROW EXECUTE FUNCTION queue_image_deletion();
