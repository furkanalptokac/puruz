ALTER TABLE projects
    ADD COLUMN widget_language VARCHAR(4) NOT NULL DEFAULT 'auto'
        CHECK (widget_language IN ('auto', 'en', 'tr'));
