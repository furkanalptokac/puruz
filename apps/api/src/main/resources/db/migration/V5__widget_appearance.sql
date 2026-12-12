ALTER TABLE projects
    ADD COLUMN widget_theme VARCHAR(5) NOT NULL DEFAULT 'light'
        CHECK (widget_theme IN ('light', 'dark')),
    ADD COLUMN widget_accent_color VARCHAR(7) NOT NULL DEFAULT '#17191d'
        CHECK (widget_accent_color ~ '^#[0-9a-fA-F]{6}$'),
    ADD COLUMN widget_position VARCHAR(12) NOT NULL DEFAULT 'bottom-right'
        CHECK (widget_position IN ('bottom-left', 'bottom-right')),
    ADD COLUMN widget_button_label VARCHAR(80) NOT NULL DEFAULT ''
        CHECK (widget_button_label !~ '[[:cntrl:]]');
