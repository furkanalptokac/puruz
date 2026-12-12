-- Add optional profile avatar URL/data URI column to users (backwards-compatible nullable column)

ALTER TABLE users
    ADD COLUMN avatar_url TEXT;
