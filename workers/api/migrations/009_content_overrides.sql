-- Inline page content overrides (visual editor on the public website).
-- One row per edited text block or image; scope = normalised public path
-- (with the /en or /ms locale prefix, so each language is stored separately),
-- selector = t:<n> for text blocks or i:<n> for images in DOM order.
CREATE TABLE IF NOT EXISTS content_overrides (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  selector TEXT NOT NULL,
  kind TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_content_overrides_scope ON content_overrides(scope);
