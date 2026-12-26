-- Alyafie eCommerce Schema â€“ Phase 1
-- Store catalogue (products, variants, images) and Stripe webhook idempotency.
-- Kept in sync with ensureSchema() in src/worker.mjs (the Worker applies this
-- schema idempotently at runtime; this file is the canonical reference).
-- See docs/ecommerce-roadmap.md for the full data model and later phases.

-- Product family as shown in the store (Â«Ø­Ù„ÙŠØ¨ Ø§Ù„ØµÙˆÙŠØ§Â»).
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT,
  description_en TEXT,
  category TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  business TEXT NOT NULL DEFAULT 'ecommerce',
  weight_g INTEGER,
  tax_code TEXT,
  seo_title TEXT,
  seo_description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The actually sellable unit (size/flavour). One Stripe price per variant.
CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY, -- SKU, e.g. 'soya-250'
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name_ar TEXT,
  name_en TEXT,
  sku TEXT NOT NULL UNIQUE,
  price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  compare_at_price_cents INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  stripe_price_id TEXT,
  stripe_payment_link TEXT,
  stock_item_id TEXT REFERENCES stock_items(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_ar TEXT,
  alt_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- Stripe event idempotency: an event id is processed at most once.
-- 'failed' rows may be claimed again when Stripe retries the delivery.
CREATE TABLE IF NOT EXISTS webhook_events (
  event_id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing'
    CHECK (status IN ('processing', 'processed', 'failed', 'ignored')),
  error TEXT,
  processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_status ON products(status, sort_order);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_variants_stock ON product_variants(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id, sort_order);
