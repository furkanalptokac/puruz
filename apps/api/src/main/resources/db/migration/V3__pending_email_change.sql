ALTER TABLE users
    ADD COLUMN pending_email VARCHAR(255),
    ADD COLUMN email_token_hash VARCHAR(64) UNIQUE,
    ADD COLUMN email_token_expires_at TIMESTAMPTZ,
    ADD CONSTRAINT complete_email_change CHECK (
        num_nonnulls(pending_email, email_token_hash, email_token_expires_at) IN (0, 3)
    );
