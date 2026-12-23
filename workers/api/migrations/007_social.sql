-- NorthStars eCommerce Schema – social media queue
-- Kept in sync with ensureSchema() in src/worker.mjs.
-- (customer_flags, newsletter_subscribers and stock_notifications are in 006.)

CREATE TABLE IF NOT EXISTS social_posts (
  id TEXT PRIMARY KEY,
  caption TEXT NOT NULL,
  url TEXT,
  media_url TEXT,
  platforms TEXT NOT NULL, -- comma separated, e.g. 'facebook,instagram'
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  scheduled_at TEXT NOT NULL,
  published_at TEXT,
  result TEXT,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_social_posts_due ON social_posts(status, scheduled_at);
