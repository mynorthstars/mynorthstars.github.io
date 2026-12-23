-- NorthStars eCommerce Schema – storefront discovery & account access
-- Mirror of the ensureSchema() additions (ALTER loop + CREATE TABLE).
-- Run once per database (ALTER TABLE is not idempotent; ensureSchema guards it).

-- Product content & merchandising fields.
ALTER TABLE products ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
ALTER TABLE products ADD COLUMN free_shipping INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN name_ms TEXT;
ALTER TABLE products ADD COLUMN description_ms TEXT;

-- Magic-link access to past orders (single-use tokens, 15 minutes).
CREATE TABLE IF NOT EXISTS account_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_account_tokens_hash ON account_tokens(token_hash);
