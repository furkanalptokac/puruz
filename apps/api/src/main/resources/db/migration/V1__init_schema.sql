-- Pinpoint initial schema

CREATE TABLE users (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name  VARCHAR(120) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE projects (
    id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id        UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name            VARCHAR(120) NOT NULL,
    public_key      VARCHAR(64)  NOT NULL UNIQUE,
    allowed_origins TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_projects_owner_id ON projects (owner_id);

CREATE TABLE bug_reports (
    id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id     UUID          NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    title          VARCHAR(200)  NOT NULL,
    description    TEXT          NOT NULL,
    status         VARCHAR(32)   NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    severity       VARCHAR(32)   NOT NULL DEFAULT 'MEDIUM'
        CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    page_url       VARCHAR(2048),
    user_agent     VARCHAR(512),
    reporter_email VARCHAR(255),
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bug_reports_project_id ON bug_reports (project_id);
CREATE INDEX idx_bug_reports_project_status_created
    ON bug_reports (project_id, status, created_at DESC);
