CREATE INDEX idx_bug_reports_project_severity_created
    ON bug_reports (project_id, severity, created_at DESC, id DESC);
