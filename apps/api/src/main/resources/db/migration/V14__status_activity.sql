ALTER TABLE report_activity
    ALTER COLUMN body DROP NOT NULL,
    ADD COLUMN from_status VARCHAR(32) CHECK (from_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    ADD COLUMN to_status VARCHAR(32) CHECK (to_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    ADD CONSTRAINT report_activity_entry_kind CHECK (
        (body IS NOT NULL AND from_status IS NULL AND to_status IS NULL)
        OR (body IS NULL AND from_status IS NOT NULL AND to_status IS NOT NULL AND from_status <> to_status)
    );
