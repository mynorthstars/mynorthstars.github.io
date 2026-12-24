-- First-party product analytics (GA4-style). Created at runtime by
-- ensureSchema() in worker.mjs as well; this migration is the documented copy.
CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event TEXT NOT NULL,
  vid TEXT,
  sid TEXT,
  path TEXT,
  title TEXT,
  referrer TEXT,
  source TEXT,
  medium TEXT,
  campaign TEXT,
  term TEXT,
  content TEXT,
  country TEXT,
  city TEXT,
  device TEXT,
  browser TEXT,
  os TEXT,
  lang TEXT,
  value REAL,
  currency TEXT,
  item_id TEXT,
  item_name TEXT,
  category TEXT,
  params TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_sessions (
  sid TEXT PRIMARY KEY,
  vid TEXT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  landing_path TEXT,
  referrer TEXT,
  source TEXT,
  medium TEXT,
  campaign TEXT,
  term TEXT,
  content TEXT,
  country TEXT,
  city TEXT,
  device TEXT,
  browser TEXT,
  os TEXT,
  lang TEXT,
  pageviews INTEGER NOT NULL DEFAULT 0,
  engagement_ms INTEGER NOT NULL DEFAULT 0,
  scroll_max INTEGER NOT NULL DEFAULT 0,
  events INTEGER NOT NULL DEFAULT 0,
  converted INTEGER NOT NULL DEFAULT 0,
  revenue REAL NOT NULL DEFAULT 0
);

-- One row per attributed (order, item) purchase – revisiting the order page
-- must not re-count revenue/conversions.
CREATE TABLE IF NOT EXISTS analytics_conversions (
  transaction_id TEXT NOT NULL,
  item_id TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (transaction_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_event ON analytics_events(event, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_sid ON analytics_events(sid);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started ON analytics_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_vid ON analytics_sessions(vid);
