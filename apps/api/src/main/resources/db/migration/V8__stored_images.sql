CREATE TABLE stored_images (
    image_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    report_id UUID UNIQUE REFERENCES bug_reports(id) ON DELETE CASCADE,
    media_type VARCHAR(32) NOT NULL,
    content BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT image_owner CHECK (num_nonnulls(user_id, report_id) = 1),
    CONSTRAINT image_format CHECK (
        media_type IN ('image/png', 'image/jpeg') OR
        (user_id IS NOT NULL AND media_type = 'image/webp')
    ),
    CONSTRAINT image_size CHECK (octet_length(content) BETWEEN 1 AND
        CASE WHEN user_id IS NOT NULL THEN 150000 ELSE 3145728 END)
);

-- The unique constraints index both foreign keys. Existing avatar URLs
-- remain readable until the user replaces or removes the image.
