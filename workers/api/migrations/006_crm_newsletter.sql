-- NorthStars eCommerce Schema – CRM, newsletter and stock notifications
-- Kept in sync with ensureSchema() in src/worker.mjs.

-- "Notify me when it is back in stock" waiters (emailed by the nightly cron).
CREATE TABLE IF NOT EXISTS stock_notifications (
  id TEXT PRIMARY KEY,
  variant_id TEXT NOT NULL,
  email TEXT NOT NULL,
  notified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (variant_id, email)
);

-- Customer notes and the block list (a blocked email cannot check out).
CREATE TABLE IF NOT EXISTS customer_flags (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  notes TEXT,
  blocked INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Newsletter opt-ins from the store (unsubscribed_at keeps opt-outs).
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  locale TEXT,
  source TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  unsubscribed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_stock_notifications_variant ON stock_notifications(variant_id, notified_at);
