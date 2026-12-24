# First-party analytics & reporting

GA4-style product analytics that run entirely on our own stack (Cloudflare
Worker + D1) and bridge the same events to GA4 and the Meta Pixel when the
owner configures those IDs in **Admin → Store → Site settings**.

## How it works

```
visitor ──▶ AnalyticsTracker (CorporateShell, all public pages)
              │ consent granted (ns_consent) only
              ▼
        POST /api/collect  (batched, keepalive / sendBeacon)
              ├─ analytics_events   (one row per event)
              ├─ analytics_sessions (one row per 30-min session, upserted)
              └─ legacy KV counters  (d:YYYY-MM-DD:e:visit …) for Daily Reports
              │
              └─ same event name forwarded to gtag() / fbq() if loaded
```

| Piece                                                                                                               | Location                                                                       |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Client library (`trackEvent`, `trackPageView`, IDs, attribution, pixel bridge)                                      | `apps/web/src/lib/analytics.ts`                                                |
| Auto tracker (page views, scroll, engagement, outbound / WhatsApp / phone clicks, `data-track` elements, downloads) | `apps/web/src/components/corporate/analytics-tracker.tsx`                      |
| Collector + overview API                                                                                            | `workers/api/src/worker.mjs` (`/api/collect`, `/api/admin/analytics/overview`) |
| Admin dashboard                                                                                                     | `apps/web/src/app/admin/analytics/page.tsx` (`/admin/analytics/`)              |
| Schema                                                                                                              | `ensureSchema()` in `worker.mjs`, `workers/api/migrations/008_analytics.sql`   |

## Trust model & purchase verification

Public endpoints are unauthenticated by nature, so the collector never
trusts client claims about money:

- **`purchase` is verified server-side.** The `transaction_id` must match a
  D1 order with `payment_status = 'paid'`; the claimed value is clamped to the
  server-known order total. Unknown, unpaid or unverifiable orders store the
  event but attribute **no revenue and no conversion**.
- **Each (order, item) is counted once** via the
  `analytics_conversions` unique marker table — re-opening the order page in
  a later session (or clearing localStorage) cannot re-attribute a purchase.
- `generate_lead` / `sign_up` conversions carry no money, so they are accepted
  as event counts only.
- Batches are capped at 20 events and 64 KB; bots are ignored; every field is
  length-capped and control-character-stripped; the CSRF Origin check applies.
- Sessions cannot be inflated per event: pageviews, engagement and scroll are
  aggregated in the session upsert, and only verified conversions set
  `converted` / add `revenue`.

## Data retention

The nightly cron prunes `analytics_events` (by `created_at`),
`analytics_sessions` (by `last_seen_at`) and `analytics_conversions` older
than **180 days** by default. Override with the KV key
`config:analytics_retention_days` (minimum 30).

## Privacy & consent

- Nothing is sent before the visitor grants consent in the cookie notice
  (`ns_consent = granted`), and GA4 / Meta tags are only injected after consent.
- No cookies, no IP addresses, no personal data. A random visitor ID
  (`localStorage ns_vid`) and a 30-minute session ID (`sessionStorage ns_sid`,
  expiry timestamp in `localStorage ns_sid_ts`) are the only identifiers.
- Country/city/device/browser/OS are derived server-side from Cloudflare
  (`request.cf`) and the User-Agent; known bots are ignored.
- Attribution (`utm_*`, `gclid`, `fbclid`, external referrer) is captured once
  per session in `sessionStorage ns_attr`; a new campaign overwrites it.

## Event catalogue

| Event                                            | Fired when                                            | Key params                                              |
| ------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------- |
| `page_view`                                      | Every page load and client-side navigation            | `path`, `title`, referrer + UTM                         |
| `engagement`                                     | Tab hidden / page closed / route change (visible ms)  | `engagement_ms`                                         |
| `scroll`                                         | 25 / 50 / 75 / 100 % depth (once each per page)       | `percent`                                               |
| `outbound_click`                                 | Click to another domain                               | `link_url`, `link_domain`                               |
| `whatsapp_click` / `phone_click` / `email_click` | wa.me, tel:, mailto: links                            | `link_url`                                              |
| `file_download`                                  | PDF/ZIP/Office/CSV/ICS/audio/video links              | `link_url`                                              |
| `view_item`                                      | Product detail page opened                            | `item_id`, `item_name`                                  |
| `product_view`                                   | Store grid loaded (legacy counter)                    | —                                                       |
| `add_to_cart` / `remove_from_cart`               | Cart mutation                                         | `item_id`, `item_name`, `value`, `currency`, `quantity` |
| `begin_checkout`                                 | Store checkout submitted                              | `value`, `currency`                                     |
| `purchase`                                       | Paid order page opened (once per order)               | `transaction_id`, `item_id`, `value`, `currency`        |
| `generate_lead`                                  | Quote form or Ventures lead form succeeded            | `form`, `category`, `destination`                       |
| `wizard_start` / `pay_click`                     | Travel booking wizard first step / handoff to payment | `item_id`, `value`, `currency`                          |
| `session_meta`                                   | First view of a session                               | `screen`, `viewport`, `timezone`                        |
| any `data-track="event_name"` element            | Clicked (params from `data-*`)                        | free-form                                               |
| custom                                           | `window.nsTrack('name', { ... })`                     | free-form                                               |

Promoted columns: `value`, `currency`, `item_id`, `item_name`, `category`.
Everything else is stored as JSON in `params`.

### GA4 / Meta Pixel bridge

`trackEvent` maps standard events automatically:
`view_item → ViewContent`, `add_to_cart → AddToCart`,
`begin_checkout → InitiateCheckout`, `purchase → Purchase`,
`generate_lead → Lead`, `sign_up → CompleteRegistration`,
`newsletter_signup → Subscribe`, `search → Search`,
`whatsapp_click / phone_click → Contact`; other events go to
`trackCustom`. The first page view is not re-sent to the pixels (their own
tags already fired it); later client-side navigations are.

### `data-track` attributes

Add `data-track="event_name"` (plus any `data-item-id`, `data-value`, …) to a
button/link to track it without writing code — the tracker's click listener
reads the dataset into event params.

## Admin dashboard (`/admin/analytics/`)

Permission: `reports.view`. Range selector 7 / 28 / 90 days (max 365), refresh,
CSV export.

- **KPIs**: sessions, users, pageviews, avg engagement, bounce rate (sessions
  with ≤1 pageview and <10 s engagement), conversions (`purchase` /
  `generate_lead` / `sign_up` sessions), conversion rate, attributed revenue.
- **Daily traffic** chart, **realtime** active visitors (last 30 min) + pages.
- **Conversion funnel**: page view → product view → add to cart → begin
  checkout → purchase, plus leads and WhatsApp clicks.
- **Acquisition**: source / medium table with sessions, conversions, revenue.
- **Top pages**, **referrers**, **devices** (mobile/desktop/tablet),
  **countries** (flag + sessions), **visits by hour** (Malaysia time).
- **Product performance** (views, add-to-carts, purchases, revenue) and
  **custom events** breakdown.

API response shape is documented in `docs/api-map.md`
(`GET /api/admin/analytics/overview?days=28`).

## Testing

- Worker tests (`pnpm --filter @northstars/api-worker test`): collector
  stores events/sessions, enriches geo/device, bumps legacy counters, ignores
  bots, rejects oversized payloads, and the overview route is
  permission-gated; purchases are clamped to the order total and counted once.
- Web test (`pnpm test` → `analytics.test.ts`): consent gating and the
  GA4/Meta forwarding rules.
