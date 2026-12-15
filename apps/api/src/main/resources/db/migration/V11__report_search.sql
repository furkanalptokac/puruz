-- Use the same language-neutral dictionary for the indexed text and user input.
CREATE INDEX idx_bug_reports_search ON bug_reports
    USING gin (to_tsvector('simple', title || ' ' || description));

CREATE FUNCTION report_matches(title text, description text, terms text)
RETURNS boolean LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
    SELECT to_tsvector('simple', title || ' ' || description) @@ plainto_tsquery('simple', terms)
$$;
