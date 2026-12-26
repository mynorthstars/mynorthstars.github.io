# eCommerce Roadmap – from placeholder to enterprise-grade store

> Status: **planning document** (written 2026-12-23). Phases are executed step by step,
> starting with Phase 1. Update the checkboxes as items are completed and record the
> date next to each finished item.
>
> Related documents: `security-audit.md` (open findings), `access-control.md` (RBAC),
> `email-architecture.md` (mailboxes), `architecture-recommendation.md` (platform).

---

## 1. Where we are today

The current store is a **catalogue page plus Stripe Payment Links**, with a generic
orders/inventory admin next to it.

**Customer view** (`apps/web/src/experiences/ecommerce-experience.tsx`)

- Three hardcoded soy-milk products (`apps/web/src/data/storeProducts.ts`), one Stripe
  Payment Link each, no images, no cart, no product pages, no stock display.
- Shipping collected inside Stripe (RM 10 Malaysia / RM 30 international); the site
  itself never sees the address.
- After payment the buyer lands on the travel-flavoured `/booking-confirmed/` page.
- «خادم زربيان» knows the same catalogue through `knowledgeVault.ts`.

**Admin view** (`apps/web/src/app/admin/`)

- Orders: a flat KV list merged with travel orders and quote leads – status, notes,
  refund, receipt resend, WhatsApp, CSV. No line items, no shipping, no fulfillment.
- Stock: manual D1 items with adjustment history and low-stock alerts – **not linked**
  to the storefront catalogue.
- Customers: derived in the browser from orders + leads.
- **There is no products page.** Adding or removing a product requires a code change
  and a redeploy.

**Backend** (`workers/api/src/worker.mjs`)

- Stripe webhook stores a travel-shaped order record in KV and best-effort decrements
  one stock unit.
- `/api/checkout` (dynamic Checkout Session) serves travel packages only; store buys
  bypass it entirely through static Payment Links.
- No products API, no order line items, no reservation, no shipping data.

**Known inconsistencies**

- Product ids differ between sources of truth: `storeProducts.ts` has `soya-1l`,
  `stripe-packages.json` has `soya-1000`. Stock decrement matches Stripe metadata,
  so a stock row created from the storefront id can never be decremented.
- `PENDING.md` records webhook amount verification as done (2026-12-22), but the
  webhook handler only verifies the signature; `amount_total` is trusted as-is.

---

## 2. Target architecture

Principles, in order:

1. **One source of truth per fact.** Products/variants/prices live in D1 and are
   edited in the admin panel. Stripe is a payment processor, not the catalogue.
2. **The server decides money.** Prices, discounts, shipping and totals are computed
   in the Worker from D1 – never trusted from the browser.
3. **Stock is reserved, then committed.** No overselling: a checkout hold is created
   before payment and released or committed by the webhook.
4. **The webhook is the only place an order becomes paid.** It is idempotent
   (Stripe event id), amount-verified, and every side-effect is recorded.
5. **Static site stays static.** The storefront is a Next static export; product data
   comes from the Worker API at runtime (with the baked catalogue as fallback), and
   SEO pages are refreshed by a build triggered after catalogue changes (open decision D3).
6. **Business-scoped admin.** eCommerce staff only see ecommerce data; permissions
   extend the existing RBAC system (`products.*`, `fulfillment.*`, `returns.*`).
7. **Everything auditable.** Product, price, stock, order, refund and fulfillment
   changes go through `audit_logs` and an order timeline.

Storage split:

| Store | Used for | Lifetime |
|-------|----------|----------|
| D1 (`ADMIN_DB`) | products, variants, images, orders, order items, shipments, returns, reservations, webhook idempotency, stock, audit | transactional data |
| KV (`ORDERS`) | runtime config (`config:*`), counters (`stat:*`, `visit:*`), legacy order mirror during migration | config + compatibility |

---

## 3. Data model

New tables are added additively in `workers/api/migrations/002_ecommerce.sql` and
mirrored in `ensureSchema()` (the existing convention – see `001_init_admin.sql`).
Existing tables are extended with `ALTER TABLE` guarded by a `PRAGMA table_info` check
so re-running is idempotent.

### 3.1 Catalogue (Phase 1)

```sql
-- A product family as shown in the store («حليب الصويا»).
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,                  -- stable internal id, e.g. 'soya'
  slug TEXT NOT NULL UNIQUE,             -- URL segment, e.g. 'soya-milk'
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT,
  description_en TEXT,
  category TEXT,                        -- 'food' | 'souvenir' | 'digital' | ...
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  business TEXT NOT NULL DEFAULT 'ecommerce',
  weight_g INTEGER,                     -- shipping estimator, Phase 2
  tax_code TEXT,                        -- SST classification, Phase 3
  seo_title TEXT,
  seo_description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The actually sellable unit (size/flavour). One Stripe price per variant.
CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,                  -- SKU, e.g. 'soya-250'
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name_ar TEXT,                         -- '250 مل'
  name_en TEXT,                         -- '250 ml'
  sku TEXT NOT NULL UNIQUE,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),   -- MYR cents
  compare_at_price_cents INTEGER,        -- optional strike-through price
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  stripe_price_id TEXT,
  stripe_payment_link TEXT,             -- kept for the legacy single-item flow
  stock_item_id TEXT REFERENCES stock_items(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,                    -- /store/<file>.jpg or R2 URL
  alt_ar TEXT,
  alt_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_products_status ON products(status, sort_order);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_variants_stock ON product_variants(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id, sort_order);
```

Seed from the current catalogue (`storeProducts.ts` + `stripe-packages.json`):
`soya` → variants `soya-250`, `soya-500`, `soya-1000` (canonical id – the storefront
`soya-1l` is renamed), prices 300 / 600 / 1200 cents, links copied from the TS file.
Each variant gets a `stock_items` row (`type = 'product'`) with the same id.

### 3.2 Orders, items and fulfillment (Phase 2)

The legacy KV order record stays readable during migration; D1 becomes the write
target for store orders first, then for all orders.

```sql
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,                  -- internal id (makeId())
  ref TEXT NOT NULL UNIQUE,             -- customer-facing, e.g. 'NS-8F3K2A' / 'NS-P-…'
  business TEXT NOT NULL DEFAULT 'ecommerce'
    CHECK (business IN ('travel', 'ecommerce', 'ventures', 'group')),
  channel TEXT NOT NULL DEFAULT 'web' CHECK (channel IN ('web', 'whatsapp', 'manual')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'fulfilled', 'cancelled', 'partially_refunded', 'refunded')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'paid', 'failed', 'partially_refunded', 'refunded')),
  fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled'
    CHECK (fulfillment_status IN ('unfulfilled', 'processing', 'shipped', 'delivered', 'returned')),
  currency TEXT NOT NULL DEFAULT 'myr',
  subtotal_cents INTEGER NOT NULL DEFAULT 0,
  shipping_cents INTEGER NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0,
  customer_email TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  shipping_name TEXT,
  shipping_phone TEXT,
  shipping_address_1 TEXT,
  shipping_address_2 TEXT,
  shipping_city TEXT,
  shipping_state TEXT,
  shipping_postcode TEXT,
  shipping_country TEXT DEFAULT 'MY',
  stripe_session_id TEXT UNIQUE,
  stripe_payment_intent TEXT,
  refund_id TEXT,
  refund_amount_cents INTEGER,
  stock_committed INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT,                      -- nullable: travel/legacy lines
  variant_id TEXT,
  stock_item_id TEXT,
  name_snapshot TEXT NOT NULL,           -- immutable copy shown on the receipt
  sku_snapshot TEXT,
  unit_price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_cents INTEGER NOT NULL
);

-- Human and system timeline for one order (status, notes, refund, shipment…).
CREATE TABLE IF NOT EXISTS order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  type TEXT NOT NULL,                   -- created|paid|status|note|refund|shipped|delivered|return
  actor_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,  -- NULL = system
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  carrier TEXT NOT NULL,                -- PosLaju | DHL | FedEx | UPS | EMS | other
  tracking_number TEXT,
  tracking_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'shipped', 'delivered', 'failed', 'returned')),
  shipped_at TEXT,
  delivered_at TEXT,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, fulfillment_status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
```

### 3.3 Stock reservations and webhook idempotency (Phase 1–2)

```sql
-- A short-lived hold created before Stripe checkout; committed by the webhook,
-- released on expiry/cancel. Prevents overselling.
CREATE TABLE IF NOT EXISTS stock_reservations (
  id TEXT PRIMARY KEY,
  stock_item_id TEXT NOT NULL REFERENCES stock_items(id) ON DELETE CASCADE,
  order_ref TEXT,
  stripe_session_id TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status TEXT NOT NULL DEFAULT 'held'
    CHECK (status IN ('held', 'committed', 'released', 'expired')),
  expires_at TEXT NOT NULL,             -- now + 30 minutes
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Stripe event idempotency: an event id is processed at most once.
CREATE TABLE IF NOT EXISTS webhook_events (
  event_id TEXT PRIMARY KEY,            -- evt_…
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processed'
    CHECK (status IN ('processed', 'failed', 'ignored')),
  error TEXT,
  processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reservations_stock ON stock_reservations(stock_item_id, status);
CREATE INDEX IF NOT EXISTS idx_reservations_session ON stock_reservations(stripe_session_id);
```

`stock_items.reserved` becomes a cache of `SUM(quantity) WHERE status = 'held'` for an
item; every reservation write updates both atomically in one batch
(`UPDATE stock_items SET reserved = reserved ± ? WHERE id = ? AND …`).

### 3.4 Returns and refunds (Phase 3)

```sql
CREATE TABLE IF NOT EXISTS returns (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id TEXT REFERENCES order_items(id) ON DELETE SET NULL,
  reason_code TEXT NOT NULL,            -- damaged|wrong_item|not_received|changed_mind|other
  reason TEXT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'approved', 'rejected', 'received', 'refunded')),
  refund_id TEXT,
  refund_amount_cents INTEGER,
  restocked INTEGER NOT NULL DEFAULT 0,
  requested_by_email TEXT,
  handled_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_returns_order ON returns(order_id);
```

### 3.5 Promotions and reviews (Phase 3)

```sql
CREATE TABLE IF NOT EXISTS discounts (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  kind TEXT NOT NULL CHECK (kind IN ('percent', 'fixed')),
  value INTEGER NOT NULL,               -- percent 1-100 or cents
  min_subtotal_cents INTEGER NOT NULL DEFAULT 0,
  starts_at TEXT,
  ends_at TEXT,
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
  customer_email TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  body TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  moderated_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  moderated_at TEXT
);
```

### 3.6 Legacy KV mapping (migration)

| KV field (`order:<ref>`) | D1 destination |
|---|---|
| `ref`, `sessionId`, `at` | `orders.ref`, `orders.stripe_session_id`, `orders.created_at` |
| `amount`, `total`, `currency` | `orders.total_cents` (× 100 if stored in currency units), `orders.currency` |
| `email`, `customerName`, `phone` | `orders.customer_*` |
| `packageId` (`base:mode`) | one `order_items` row: variant = `base`, name snapshot from `price_map.names` |
| `addons` | one `order_items` row per addon (`variant_id = NULL`, name = addon id) |
| `travelDate` | `orders.notes` (`travel_date: …`) or a future `orders.travel_date` column |
| `status`, `notes`, `updated_at`, `updated_by` | `orders.status`, `orders.notes`, `order_events` entries |
| `refund_id`, `refund_amount`, `refunded_at` | `orders.refund_*` + `order_events` |
| `stockAdjusted` | `orders.stock_committed` |

`/api/order/session/:id` and `/api/order/:ref` read D1 first, then KV, so old
confirmation links keep working.

---

## 4. API surface

> The tables below are the **design plan** from the build. The canonical map of
> what is actually deployed is `docs/api-map.md` (audited from the source,
> 2026-12-23). Known deviations from the plan: discount validation happens at
> checkout (no separate `/api/store/discount/validate`), manual stock reserve /
> release endpoints were not needed (reservations are created by the checkout),
> and the buyer account is the magic-link page rather than a customer entity.

All admin routes live under `/api/admin/*`, require a session and a named RBAC
permission (the existing `can()` gate). Public routes keep the CORS + CSRF rules.

### Phase 1

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/products` | public | Active products + variants + availability (`in_stock`, `low_stock`, `out_of_stock`) |
| GET | `/api/products/:slug` | public | One product with images and variants |
| GET | `/api/admin/products` | `products.view` | All products incl. drafts/archived |
| POST | `/api/admin/products` | `products.create` | Create product (+ optional variants) |
| PUT | `/api/admin/products/:id` | `products.update` | Edit names, status, sort, images |
| DELETE | `/api/admin/products/:id` | `products.delete` | Archive only (never hard-delete with orders) |
| POST | `/api/admin/products/:id/variants` | `products.update` | Add variant |
| PUT | `/api/admin/products/:id/variants/:variantId` | `products.update` | Price/status/stock link |
| DELETE | `/api/admin/products/:id/variants/:variantId` | `products.delete` | Archive variant |

Webhook changes (Phase 1):

- `webhook_events` idempotency – ignore an `evt_…` already processed.
- Amount verification – `session.amount_total` must be ≥ the sum of the D1 variant
  prices for the items in the session (travel keeps the current `price_map` check).
- Store shipping fields (`shipping_details.name/address`, `shipping_cost`) saved on
  the order record.
- Stock decrement uses the variant → `stock_item_id` mapping, not a string split.

### Phase 2

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/store/checkout` | public (rate-limited) | Multi-item cart: validates variants, reserves stock, creates a Stripe Checkout Session with server-computed totals |
| GET | `/api/store/order/:ref` | public + email match | Buyer order tracking (status, items, shipment) |
| GET | `/api/admin/orders?business=ecommerce` | `orders.view` | D1-backed list, business-scoped |
| GET | `/api/admin/orders/:ref` | `orders.view` | Detail with items, events, shipments |
| POST | `/api/admin/orders/:ref/fulfill` | `fulfillment.manage` | Create shipment (carrier, tracking) → status `shipped` |
| PUT | `/api/admin/orders/:ref` | `orders.update_status` | Status/notes (writes an `order_events` row) |
| POST | `/api/admin/stock/reserve` | `stock.adjust` | Manual reservation (phone orders) |
| POST | `/api/admin/stock/release` | `stock.adjust` | Release a held reservation |

### Phase 3

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/admin/orders/:ref/refund` | `orders.refund` | Per-item/full refund with reason, restock option |
| POST | `/api/admin/orders/:ref/returns` | `returns.manage` | Create RMA for an order |
| PUT | `/api/admin/returns/:id` | `returns.manage` | Approve/reject/receive/refund |
| GET/POST/PUT/DELETE | `/api/admin/discounts(/:id)` | `discounts.*` | Coupon management |
| POST | `/api/store/discount/validate` | public | Validate a code against a cart |
| GET/POST | `/api/products/:id/reviews` | public / `reviews.moderate` | Submit and moderate reviews |
| GET | `/api/admin/analytics/ecommerce` | `reports.view` | Revenue, AOV, units, top products, stock value |

---

## 5. Phases

### Phase 1 – Foundations (fix what is broken today)

Goal: **the catalogue is manageable from the admin panel and stock cannot be silently
wrong.**

Status: **implemented 2026-12-23** (all items below).

- [x] `002_ecommerce.sql` migration + `ensureSchema()` additions (products, variants, images, webhook_events)
- [x] Seed products/variants/stock rows from the current catalogue; canonical ids (`soya-1000`)
- [x] Remove the duplicated catalogue: `storeProducts.ts` is now the typed fallback snapshot, `stripe-packages.json` is generated from the same export (`scripts/generate-catalogue.mjs`)
- [x] Public `GET /api/products` + storefront fetches it (baked catalogue as fallback)
- [x] Storefront shows real availability (`متوفر` / `مخزون منخفض` / `نفد المخزون`) and disables Buy when sold out
- [x] Admin **Products** page: list/create/edit/archive products and variants, link variant → stock item
- [x] New RBAC permissions: `products.view/create/update/delete` (added to `PERMISSION_KEYS` + role defaults)
- [x] Webhook: event idempotency via `webhook_events`
- [x] Webhook: amount verification against D1 variant prices
- [x] Webhook: store shipping address/phone on the order record
- [x] Webhook: stock decrement via `stock_item_id` (no string splitting), recorded as `sale` adjustment with the order ref
- [x] `PENDING.md` corrected (the amount-verification claim)

Implementation notes:

- Canonical variant ids are the Stripe metadata ids (`soya-250`, `soya-500`,
  `soya-1000`); the storefront previously used `soya-1l` for the 1 L product.
- Stock rows are seeded **once** (empty catalogue only) with an opening count of
  100; the owner sets real counts in `/admin/stock`. Seeding never resurrects a
  deleted product or stock row.
- Availability is `untracked` when a variant has no linked stock row, so an
  unlinked product is never wrongly shown as sold out.
- `products.delete` archives (never deletes) – orders and stock history keep
  referring to the row.
- A webhook whose amount is below the catalogue floor is stored with status
  `mismatch`: it shows red in the admin, is never reported as paid by
  `/api/order/:ref`, does not consume stock, and emails the responsible sales inbox.
- Admin orders now show the shipping address, shipping cost and the
  payment-mismatch status.

Acceptance criteria:

- Adding, editing or archiving a product changes the storefront without a code change.
- A sold-out variant shows `نفد المخزون` and its Buy button is disabled.
- A replayed Stripe event does not duplicate the order or the stock decrement.
- An order paid with an amount below the catalogue price is flagged, not recorded as paid.
- The shipping address is visible in the admin order detail.
- `pnpm lint`, `pnpm test`, e2e translations + business-experiences pass.

### Phase 2 – Operable store

Goal: **a real store: cart, multi-item checkout, reservations, fulfillment, order
tracking, D1 orders.**

Status: **implemented 2026-12-23** except the deferred items listed below.

- [x] `orders`, `order_items`, `order_events`, `shipments`, `stock_reservations` tables
- [x] Backfill existing KV orders into D1 (idempotent; `POST /api/admin/orders/backfill` + button on the orders page)
- [x] Admin orders page switches to D1 (`/api/admin/orders`), business-scoped; legacy KV orders still shown from the backfill
- [x] `POST /api/store/checkout`: cart validation, server-side pricing (variant price + shipping + discounts later), stock reservation (30 min), Stripe Session with `metadata[order_ref]` and full line items
- [x] Webhook: commit reservations on paid, release on `checkout.session.expired`; write `order_events`
- [x] Cart UI (client state persisted in localStorage; validated server-side)
- [ ] Product detail pages `/ecommerce/[slug]/` with images, variant picker, quantity – **deferred**: the static export only pre-renders build-time slugs, which needs decision D3 (deploy hook) first; the grid card + cart quantity cover buying today
- [x] Store-specific confirmation page (order number, items, address) instead of the travel page
- [x] Buyer order tracking page (ref + email)
- [x] Admin fulfillment: shipment creation (carrier, tracking number/url), status transitions (shipped → delivered)
- [ ] Packing-slip print – deferred to Phase 3
- [x] Automatic customer emails: order confirmation, shipped (tracking)
- [ ] Delivered email – deferred (the shipment page shows the status)
- [x] Shipping estimator (inline Stripe shipping options from `config:store_shipping`; defaults RM 10 MY / RM 30 intl, free over RM 150)
- [ ] Product images hosted under `apps/web/public/store/` – **blocked on owner photos** (D7); the store renders images as soon as URLs are set in the admin
- [x] Fulfillment RBAC: `fulfillment.view/manage`

Implementation notes:

- Store order references are `NS-S-…`; D1 is authoritative for store orders while
  KV stays a compatibility mirror (public order endpoints, travel orders are
  unchanged and keep flowing through KV).
- The Stripe webhook endpoint must also subscribe to `checkout.session.expired` for
  immediate hold release. Without it, holds are released lazily (next checkout or the
  nightly job) after the 30-minute expiry.
- Checkout reserves stock before creating the Stripe session; the session expires
  after 31 minutes so it can never outlive the hold. Any failure (sold out, Stripe
  error) rolls the reservation and the pending order back.
- `available = quantity - reserved` everywhere, so concurrent checkouts of the last
  unit are decided by one atomic conditional `UPDATE`.
- Buyer emails go through Resend because customer addresses are arbitrary (the
  Cloudflare Email binding only reaches verified destinations on the free plan).
- Shipping prices are configurable without a deploy:
  `config:store_shipping = {"my":1000,"intl":3000,"freeOver":15000}` (cents, MYR).

Acceptance criteria:

- Two different products can be bought in one checkout with correct totals.
- Stock is reserved at checkout and never goes negative across 2 concurrent checkouts of the last unit.
- An expired session releases its hold automatically.
- The admin can ship an order with a tracking number; the customer receives the email and sees it on the tracking page.
- Legacy orders are searchable in the new admin list.

### Phase 3 – Enterprise

Goal: **finance-grade, self-service, measurable.**

Status: **implemented 2026-12-23** except the deferred items listed below.

- [x] Returns/RMA flow with reason codes, restock policy and per-item refunds (restock happens exactly once on `receive`, guarded by a conditional update; the order refund then closes the return)
- [x] Invoices (printable HTML on the buyer order page) with SST fields and tax lines
- [ ] Tax codes per product and cost of goods per order – deferred: needs the owner's SST decision (D5) and purchase-cost capture
- [x] Discounts/coupons (code, percent/fixed, validity, max uses) validated server-side and applied as a one-off Stripe coupon
- [x] Reviews with moderation (approved only on the storefront) + `AggregateRating` JSON-LD
- [ ] Subscriptions for soy milk (Stripe `mode=subscription`) – deferred: needs recurring Stripe prices and owner decision D6
- [x] eCommerce dashboard: revenue, AOV, units, top products, stock value, refunds, conversion funnel (product view → checkout → paid)
- [x] Stripe reconciliation (per-order session check; a payout-level report remains open)
- [x] Alerting: failed webhook and failed order-confirmation email → email to `e.sales@`/`group@`; stock mismatches already alert; refund pending is visible in the dashboard and daily report (email only, no WhatsApp)
- [x] Customer entity + magic-link order access (`/ecommerce/account/`) – implemented in §10 (single-use 15-minute token, order history per address)
- [x] PDPA consent capture and marketing opt-in on the store (marketing consent stored on the order)
- [x] Store returns/shipping policy on the store page (full legal pages still need owner/counsel review)
- [ ] Full e2e suite against the Stripe sandbox – the worker tests cover the logic with mocks; a real sandbox run needs a Stripe TEST key (owner item in `PENDING.md`)
- [ ] Optional: move order reads to D1-only and retire the KV mirror – deferred (travel orders still live in KV)

Acceptance criteria:

- ✅ A refund issued in the admin restocks the returned item exactly once and is visible on the order timeline (restock on return receipt, refund closes the return; both write `order_events`).
- ✅ An invoice is downloadable by the customer (printable page) and shows the tax lines.
- ✅ The daily report includes an ecommerce section; a failed webhook emails an alert.
- ✅ A customer can track a past order without contacting staff (reference + email).

Implementation notes:

- Discount uses are claimed atomically at checkout and given back when the
  checkout fails or the Stripe session expires.
- The reconciliation compares each recent store order with its Stripe Checkout
  Session (paid flag + amount) – it does not yet match payouts to the bank.
- Marketing consent is stored per order (`orders.consent_marketing`); the
  privacy/terms agreement is a cart checkbox (the sale itself is contractual).
- Return requests are accepted only with the ordering email; restocking writes a
  `refund` stock adjustment and the audit trail.

---

## 6. Migration and rollout

1. **Additive first.** Phase 1 adds tables and routes only; no existing behaviour is
   removed. Storefront reads the API with the baked catalogue as fallback, so a
   Worker outage cannot blank the store.
2. **Dual-write in Phase 2.** The webhook writes D1 and keeps the KV mirror until the
   admin pages read D1 exclusively; the mirror is then frozen (read-only, 90 days).
3. **Backfill is idempotent.** `scripts/backfill-orders.mjs` iterates `order:` keys,
   upserts by `ref`, and skips refs already in D1.
4. **Deploy order per phase:** migration → Worker → admin Pages → storefront Pages.
5. **Rollback:** each phase keeps the previous behaviour behind fallbacks (KV mirror,
   baked catalogue); no destructive migration runs before a phase is verified.

## 7. Decisions needed from the owner

| # | Decision | Suggested default |
|---|----------|-------------------|
| D1 | Shipping rates and free-shipping threshold | RM 10 MY / RM 30 intl, free over RM 150 |
| D2 | Stock policy at zero | stop sales (no backorders) |
| D3 | How product SEO pages refresh after a catalogue change | Cloudflare Pages deploy hook on save (build-time snapshot) |
| D4 | Returns window and restock policy | 7 days, restock only when the item is received |
| D5 | SST registration for the store | confirm with the accountant; tax fields stay 0 until registered |
| D6 | Subscription launch | Phase 3, after the one-time flow is stable |
| D7 | Product images | owner supplies photos; placeholders until then |

## 8. File impact map

| Area | Files |
|---|---|
| Schema | `workers/api/migrations/002_ecommerce.sql` (new), `workers/api/src/worker.mjs` (`ensureSchema`) |
| API | `workers/api/src/worker.mjs` (routes + webhook), `workers/api/test/*` |
| Catalogue | `apps/web/src/data/storeProducts.ts`, `stripe-packages.json`, `price_map.json`, `scripts/generate-catalogue.mjs` (new) |
| Storefront | `apps/web/src/experiences/ecommerce-experience.tsx`, new `/ecommerce/[slug]/`, cart and tracking components |
| Admin | `apps/web/src/app/admin/products/page.tsx` (new), orders/stock pages, `admin-shell.tsx` (permissions/nav) |
| Docs | this file, `PENDING.md`, `access-control.md` (new permissions), `travel-booking-boundary.md` (order split) |
| Tests | `e2e/store.spec.ts` (new), worker tests, `storeProducts.test.ts` |

---

## 9. Stripe account configuration

The store and travel can run on the **same** Stripe account (the current setup –
fine for testing) or on **separate** accounts. Nothing is hardcoded:

| Setting | Where | Purpose |
|---|---|---|
| `config:stripe_key` (KV) or `STRIPE_KEY` | Worker | Shared key – used when no per-business key is set |
| `config:stripe_key_travel` | Worker KV | Travel's own account |
| `config:stripe_key_ecommerce` | Worker KV | The store's own account |
| `STRIPE_WEBHOOK_SECRET` + `config:stripe_webhook_secret_*` | Worker | Every configured secret is accepted, so one endpoint can serve several accounts |

Resolution order per business: `config:stripe_key_<business>` → shared key.
Checkout, refunds and reconciliation all resolve the key the same way (the
refund uses the business of the order, so a store refund always hits the
account that took the payment).

Moving the store to another Stripe account later:

1. Create the products/payment links in that account
   (`create-stripe-links.ps1 -KeyFile <path-to-that-account-key>`), then paste the
   links into `/admin/products/`.
2. Store the account's key: `config:stripe_key_ecommerce`.
3. Add a webhook endpoint (`https://northstars.my/api/stripe-webhook`) in that
   account for `checkout.session.completed`, `checkout.session.async_payment_succeeded`
   and `checkout.session.expired`; save its signing secret as
   `config:stripe_webhook_secret_ecommerce`.
4. Nothing else changes – order ids, stock rows and the admin panel stay the same.

---

## 11. Deploy-time options (paste later)

Nothing below is required for the store to run – each activates when the owner pastes a value.

| Option | Where | What happens when set |
|---|---|---|
| GA4 | Store admin → Site settings (accepts the full snippet or `G-…`) | `MarketingTags` injects gtag on every page from `/api/site-config` |
| Meta pixel | same (accepts the snippet or the numeric id) | the pixel + PageView is injected the same way |
| Store deploy hook | same (Cloudflare Pages → Settings → Builds & deployments → Deploy hook) | product / variant / image edits trigger a rebuild (max once per minute) so new detail pages appear |
| Media base URL | same | public base of uploaded photo URLs (default `https://northstars.my/api/media`) |
| R2 bucket | Enable R2 once in the Cloudflare dashboard, then `wrangler r2 bucket create northstar-media` and uncomment the binding in `workers/api/wrangler.toml` | enables photo upload in the Products page (browser-compressed to ≤ 1600 px WebP/JPEG, ≤ 2 MB; the Worker validates the real image bytes). Usage is tracked on the Store dashboard against the 10 GB free tier, uploads are refused at the cap, max 8 photos per product |

Notes:

- The analytics scripts need the CSP to allow them – `apps/web/public/_headers` already
  lists googletagmanager / google-analytics / facebook; the Cloudflare Transform Rule CSP
  must be synced by the owner.
- The deploy hook is a capability URL: stored in KV and only visible to `settings.manage`.
- Without R2 the upload answers `media_not_configured`; without a hook nothing is rebuilt;
  without analytics ids no script is injected.

---

## 10. Storefront discovery (Amazon/Lazada-style)

Status: Steps 1–2 done 2026-12-23; product fields, Malay content, saved items, detail pages, magic-link accounts, ETag caching and search logging added 2026-12-23.

- [x] API query on `GET /api/products`: `?q`, `?category`, `?tag`, `?freeShipping`, `?sort=price_asc|price_desc|rating|newest|name`, `?minPrice`, `?maxPrice`, `?inStock`, `?minRating`, `?limit`, `?offset`; the response adds `total`, `facets.categories`, `facets.tags` and the live shipping config
- [x] Product fields: `tags[]` (collections), `freeShipping`, `nameMs`, `descriptionMs` (admin-editable; defaults keep existing rows valid)
- [x] Malay content is searchable (`?q=susu`) and rendered via `getLocalizedProductText()`
- [x] Storefront shop bar: search (debounced), category chips with counts, tag chips, sort select, in-stock / free-shipping / 4★ filters, result count, clear filters, shareable URL state, empty state with a WhatsApp fallback, shipping line
- [x] Storefront UI refresh (2026-12-24): modern section header and trust badges, unified shop shell, navy-to-teal search band with saved-items/sort controls, tabbed category rail with count badges, icon-led filter chips with emerald selected states, an aligned tag strip, 4:3 image cards with overlay badges and heart buttons, labelled add-to-cart actions, gradient placeholders for products without images, restock-notification form, redesigned empty state, and payment/shipping footer. Existing filtering, cart, wishlist, sorting and stock behaviour retained; store E2E passes on desktop, tablet and mobile.
- [x] Saved items (wishlist): localStorage ids, heart toggle on cards, saved-only view with count
- [x] e2e coverage of filtering, sorting, stock states, free shipping and saved items (API mocked at the network level)
- [x] Product detail pages – `/products/<slug>/` pre-rendered from the snapshot for all three locales, cards link to them, related products on the page (the D3 deploy hook is still needed so a *new* product gets its page without a manual deploy)
- [x] Accounts & order history – magic-link sign-in (single-use 15-minute token) → `/ecommerce/account/` lists every order of that address
- [x] Platform – `ETag` + `Cache-Control` on `/api/products` (304 revalidation) and search-term logging (top searches on the Store dashboard)
- [ ] Merchandising: collections/banners, recently viewed, images in R2 (owner photos)
- [ ] Retention: back-in-stock notifications, abandoned-cart email
- [ ] Platform: image pipeline, GA4/Meta pixels (owner IDs), Lighthouse budget

---

## 12. P1 batch (2026-12-23)

- [x] Back-in-stock notifications (`stock_notifications` table, `POST /api/store/notify-me`, nightly email to waiters)
- [x] Recently viewed strip (localStorage, recorded on the product page)
- [x] Packing slip print in the admin order dialog (standalone printable document)
- [x] Partial refund amount in the admin refund (uses the existing Stripe refund endpoint)
- [x] Catalogue CSV export/import – also the stocktake path (absolute counts become adjustment rows)
- [x] Cost of goods & margin per order in the admin order dialog (unit cost from stock)
- [x] Day-by-day Stripe ↔ D1 payment reconciliation table on the Store dashboard
- [x] PDPA customer data export (JSON, `super_admin`, from the customers page)
- [x] Consent-gated analytics + cookie notice, CI workflow, sitemap + Product JSON-LD,
      buyer-visible return status, load-more pagination (the P0 batch)

Notes:

- Cloudflare D1 keeps automatic point-in-time backups (Time Travel): restore from the
  dashboard → D1 → `northstar-admin` → Backups. Nothing to configure in the repo.
- Client error monitoring is still the `js_error` beacon only – a Sentry-class service
  needs an owner account.
- Still open from the re-audit: customer management (merge/notes/block), staging
  environment.

Second P1 batch (2026-12-23):

- [x] Server-side order search/filter/sort/pagination (`?q=&type=&status=&from=&to=&sort=&dir=&limit=&offset=`; the admin page now queries the API instead of filtering in the browser)
- [x] Fraud screening – Stripe Radar risk (level, score, network status) per order in the admin
- [x] SST tax mechanism – a rate in Site settings adds a tax line at checkout, stores `tax_cents` and prints on the invoice (rate 0 = off, ready for the D5 decision)
- [x] PDPA deletion – customer data anonymisation (orders, returns, reviews, notifications, tokens and the KV copies) while the financial records stay, audited by email hash

Third batch (2026-12-23):

- [x] Delivered email after the shipment is marked delivered
- [x] Customer notes and a block list (`customer_flags`; a blocked email is refused at checkout)
- [x] Returns queue → Stripe refund loop (refund only that return, from the orders page)
- [x] Product search pushed into D1 (text + category prefilter; tag/price/rating still on the payload)
- [x] Cart-only buying on the storefront – the unreserved direct Payment Links are gone from cards and detail pages
- [x] Newsletter capture on the store + subscriber count on the dashboard
- [x] Abandoned-cart reminder on session expiry – marketing consent only
- [x] `migrations/006_crm_newsletter.sql`

Remaining (not implementable here or P2):
- Owner-infra: staging environment, Sentry-class monitoring
- Owner decisions: subscriptions (D6), SST rate (D5)
- P2 depth: multi-currency, gift cards, product Q&A, review photos, compare,
  wishlist sync across devices, KV-mirror retirement, FTS5, load testing,
  Lighthouse budget, full Stripe sandbox e2e

---

## 13. Admin tools, sharing and the local assistant (2026-12-23)

- [x] **QR codes** – self-contained encoder (`lib/qr.ts`, byte mode, ECC-M, v1–10,
      verified module-for-module against the Nayuki reference implementation), SVG
      component, tool on the Store dashboard (any URL, SVG download), on the packing
      slip and on the buyer order page
- [x] **Product sharing** – share sheet per product (platform picker + select all,
      WhatsApp/Facebook/Telegram/X/LinkedIn intent links, copy, QR) and
      `POST /api/admin/share` publishing through the unified social API when configured
- [x] **Social queue** – compose, schedule, publish now or cancel; the nightly job
      publishes due posts through the unified API (`social_posts` table)
- [x] **Local management assistant** (`/admin/assistant/`) – Qwen3.5 via WebGPU in the
      existing worker, reply languages Arabic/English/Malay, speech-to-text input with
      optional auto-send, spoken replies, model id and mirror in settings
- [x] **AI social media coordinator & manager** (`/admin/social/`, 2026-12-26) –
      `data/socialAssistant.ts` prompt builder + JSON draft parser; Qwen3.5 4B drafts
      campaign posts for the selected platforms/count/language, the admin edits them and
      queues them via `POST /api/admin/social/posts`; the publishing queue (publish now /
      cancel) is on the same page. Mock tests cover parsing and the full UI/queue flow.
- [x] **Model fallback** – if huggingface.co is unreachable, the load retries once on
      the configured mirror host (same repo layout)
- [x] **Ventures page** – video section fed from Site settings, lead form routed to
      `v.sales@`, process/why-us/FAQ sections

Owner inputs to activate: a real video link, the social publisher endpoint/key, the
exact local model id (default `onnx-community/Qwen3.5-4B-ONNX`), an optional mirror,
and the R2 bucket for photos.

---

## 14. Re-audit (2026-12-23)

Full pass over the Worker API, the frontend and the docs:

- **API map**: 108 route entries extracted from the source and documented in
  `docs/api-map.md` (methods + permissions).
- **RBAC**: all 47 permission keys exist in the Worker, `docs/access-control.md`
  and the admin permission editor – no drift.
- **Schema**: 36 tables in `ensureSchema()`; every table is mirrored in a
  migration file (`social_posts` was missing and is now in `007_social.sql`).
- **Dead code**: no unreferenced components or experiences remain
  (`buy-button.tsx` and `venturesMedia.ts` were removed when superseded;
  `chinChaoFallbackConfig.ts` stays intentionally as the documented local-model
  fallback config).
- **Docs**: `agent.md` (business description, admin pages, route pointer),
  `api-map.md`, `access-control.md`, `business-guidelines.md` and this roadmap
  reflect the deployed state.
