CREATE TABLE report_activity (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id   UUID NOT NULL REFERENCES bug_reports (id) ON DELETE CASCADE,
    actor_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    body        TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_activity_report_created ON report_activity (report_id, created_at DESC, id DESC);
CREATE INDEX idx_report_activity_actor ON report_activity (actor_id);
