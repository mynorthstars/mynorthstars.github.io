# Business guidelines – Al-Bangurama grocery, restaurant & dropshipping

> Practical launch guide for the eCommerce sub-brands. It describes what the
> system already does and exactly what to replace so the business can start
> selling. Technical details: `docs/ecommerce-roadmap.md`.

## 1. The storefronts

| Sub-brand | Where | How it sells |
|---|---|---|
| **Alyafie Online Store** | `/ecommerce/` | Online cart + checkout (Stripe), shipped |
| **Arabian Heritage & Lifestyle Store** | `/ecommerce/heritage/` | Curated Arab-import range (5 departments, 70 SKUs), made to order through the importer and shipped |
| **Al-Bangurama Arab Food & Grocery** | `/ecommerce/#grocery` (category `grocery`) | Online + walk-in at the storeroom; same-city motorbike delivery |
| **Al-Bangurama Arab Restaurant** | `/restaurant/` | Dine-in, WhatsApp/phone orders, delivery in selected areas |
| **Dropshipping** | `/ecommerce/` (category `dropship`) | We order from Arab suppliers and deliver in Malaysia |

The three main businesses are presented side by side at the top of
`/ecommerce/` (Alyafie Online Store, Al-Bangurama Arab Restaurant,
Al-Bangurama Arab Food & Grocery), each with its own image and heading.

### Arabian Heritage & Lifestyle Store

- Catalogue source: `apps/web/src/data/heritageCatalogue.json`
  (5 departments: women, men, prayer, home fragrances/personal care, kids & gifts).
- Regenerate the Worker seed and the storefront snapshot after editing it:
  `node scripts/generate-heritage-catalogue.mjs`, then `node scripts/sync-sitemap.mjs`.
- Products are seeded into D1 once (KV marker `config:heritage_seeded`), with
  **no stock row**: every item is made to order through the Arab importer and is
  therefore always sellable. Prices include import and packaging; shipping is
  charged at checkout.
- Manage them like any other product in **Admin → Products** (category
  `heritage`, tags = department) once seeded.

All three eCommerce activities share one system: products, stock, orders,
fulfilment, returns, refunds, reviews and reporting.

## 2. Replacing the demo catalogue

The catalogue ships with **12 demo items** (6 grocery, 3 restaurant dishes,
3 dropship) so the design is complete:

- Every demo item is `sample = 1`: it is visible in the store with the badge
  **«نموذج – غير متوفر للبيع»**, the buy button is disabled, and the checkout
  refuses it (`item_unavailable`) **before any payment page** is created.
- To replace them: add the real products in **Admin → Products** (or edit the
  demo rows), then archive the demo rows.
- To stop the demo rows from ever being re-seeded, set the KV key
  `config:mock_catalogue` to `off` (Cloudflare dashboard → KV).

## 3. Product photos

**Storage: the R2 bucket, not GitHub.** Photos are binary media – a git repo
keeps every version forever and GitHub is for code, while R2 is cheap, served
through the Worker and already wired up. (Model weights for the assistant
belong in a separate repo/release or a mirror host, never in this repo.)

**Every upload is compressed in the browser before it is sent** – the raw
camera file never leaves the device: longest side ≤ 1600 px, WebP (JPEG when
the browser cannot encode WebP), quality 0.82, and the Worker rejects anything
that is not a real JPEG/PNG/WebP or is over 2 MB. No extra package is needed.

1. Enable R2 once in the Cloudflare dashboard (R2 menu → accept the terms).
   Until then the API answers *"Please enable R2 through the Cloudflare
   Dashboard"* and no bucket can be created.
2. Create the media bucket: `wrangler r2 bucket create northstar-media`,
   then uncomment the `STORE_MEDIA` binding in `workers/api/wrangler.toml` and
   deploy the Worker.
3. **Admin → Products → Upload photos** (multiple files per product, 8 max).
4. The storefront, share sheet and QR use the first photo.

**Storage rules (free tier = 10 GB):** the hard limit is **9.99 GB** (1 % head
room). The bucket total is shown on the Store dashboard with a usage bar; an
upload is refused (`storage_limit`) when it would cross the limit, and each
product keeps at most 8 photos. A nightly sweep deletes photos that no product
row references any more, so removed images never linger. The limit can be
lowered with the KV key `config:r2_limit_bytes`.

**Video is never stored** – only linked: YouTube, Vimeo, Google Drive or a
direct MP4/WebM URL. Uploading a video file is rejected (`videos_must_be_links`).

## 4. Pricing, stock and availability

- Prices are entered in RM (the admin converts to cents).
- Every variant has a stock row: reservations at checkout prevent overselling.
- Low-stock alerts (threshold per item) go to `e.sales@northstars.my` nightly.
- When stock is 0 the product shows **نفد المخزون** and buying is disabled.

## 5. Physical shops, delivery and the map

Edit `apps/web/src/data/businessLocations.ts`:

- `GROCERY_STORE` / `RESTAURANT`: address (AR/EN), **latitude/longitude**,
  phone, WhatsApp, hours.
- `RESTAURANT_DELIVERY_AREAS`: the areas the restaurant delivers to.
- `INSTANT_DELIVERY_RADIUS_KM`: same-city motorbike delivery radius.

The map is an OpenStreetMap embed (free, no API key) with "open map" and
Google Maps directions links – change the coordinates and it updates.

## 6. Restaurant operations

- The menu is the store catalogue filtered by category `restaurant` – add/edit
  dishes exactly like products (price, photo, stock).
- Customers order by WhatsApp/phone; the restaurant page has a per-dish button.
- Dine-in and delivery are both offered; delivery only in the listed areas.
- Owner actions: premises licence (local council), halal certification, food
  handling training, and a POS/receipt process for walk-ins.

## 7. Dropshipping workflow

1. Find the supplier in an Arab country and agree price, lead time and returns.
2. Add the product with sub-store `dropship` and the real **origin country**.
3. Keep stock at a small number (it represents your ability to order) or 0 with
   back-order by arrangement – the customer sees the availability state.
4. On a paid order: place the supplier order, then use the admin order dialog to
   add the shipment with the supplier's tracking number.
5. Customs/duty: imported goods may face Malaysian duty – price it into the
   product and state the delivery estimate in the description.

## 7. Privacy, retention and storage

- **Chat history** is deleted after 30 days (`config:chat_retention_days`,
  minimum 7) by the nightly job – messages, calls, call rooms and then empty
  threads.
- **Product photos** live in R2 under a 9.99 GB cap (see §3); orphaned files
  are swept nightly. Videos are links only.
- **Audit logs** are pruned after 90 days (`config:audit_retention_days`).
- **Customer data**: export or anonymise from the admin Customers page (PDPA).

## 8. Payments, refunds and returns

- Stripe Checkout (cards / FPX / Apple Pay). Separate Stripe accounts per
  business are supported (see roadmap §9).
- Refunds are issued from the admin (full or partial) and restock returned
  items exactly once. Return policy: 7 days, refund after receipt.

## 9. Marketing

- **Share** on any product: platform picker, intent links, copy, **QR code**.
- **Store → Social publishing**: queue captions with a schedule; the nightly job
  posts them when a unified social API is configured.
- **Site settings**: GA4 id, Meta pixel, deploy hook (rebuilds product pages
  after catalogue edits), model mirror.
- QR codes are also on the packing slip and the order page.

## 10. Daily operations checklist

1. **Orders** – open a paid order, pack it, add the carrier + tracking number
   (the customer is emailed), later mark it delivered.
2. **Returns** – approve, receive (restocks), then refund from the row.
3. **Stock** – receive deliveries, correct counts via CSV (export → count →
   import: every change is written to the stock history).
4. **Store dashboard** – check pending queues, top searches, unpaid orders and
   the Stripe reconciliation.

## 11. Compliance (owner actions)

- SSM registration and the correct company/licence details on the site.
- SST: confirm registration with the accountant, then set the rate in
  **Site settings** (the checkout adds the tax line automatically).
- PDPA: the cookie notice gates analytics; customer data export/anonymise is
  in the admin Customers page.
- Restaurant: premises licence + halal certification.
- Imports: customs declaration and duty for dropshipped goods.

## 12. Go-live checklist

- [ ] R2 bucket created and binding enabled
- [ ] Real photos uploaded, demo items archived, `config:mock_catalogue = off`
- [ ] Real stock counts and low-stock thresholds
- [ ] Real prices and Stripe payment links / keys
- [ ] Restaurant coordinates, delivery areas and hours set
- [ ] GA4 / Meta ids and the deploy hook pasted
- [ ] SST rate confirmed (or 0)
- [ ] Return/shipping policy reviewed
- [ ] One test order placed and refunded end-to-end
