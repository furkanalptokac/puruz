ALTER TABLE projects
    ADD COLUMN capture_console_errors BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN capture_network_errors BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE bug_reports
    ADD COLUMN diagnostics JSONB
        CHECK (jsonb_typeof(diagnostics) = 'object' AND octet_length(diagnostics::text) <= 24576);
