# PENDING.md – Open tasks for Northstar Travel

> **For AI assistants:** read this file at the start of every session (see `agent.md`).
> Complete what you can, then move finished items to the "Completed" section with the date.
> Never delete an item without recording why.
>
> **For the owner:** each item says exactly what is needed and who can do it.

Last updated: 2026-12-24

---

## 🔴 Waiting on owner input (blocking automation)

### 1. CallMeBot API key (personal WhatsApp sending)

- **Goal:** the 21:00 Malaysia-time daily report arrives on WhatsApp without Meta approval.
- **Owner steps:**
  1. Save WhatsApp contact **+34 644 51 95 23**.
  2. Send it: `I allow callmebot to send me messages`
  3. You receive an **API key** in the reply.
  4. Give the API key (and the receiving phone number) to the AI assistant.
- **AI steps when received:** store in Cloudflare KV `northstar-orders`:
  - `config:callmebot_key` = API key
  - `config:admin_phone` = receiving number, country code, no `+` (e.g. `601157829925`)
  - No redeploy needed (Worker reads KV at run time).
- **Code ready:** `sendCallMeBot()` in `workers/api/src/worker.mjs`.

### 2. WhatsApp Cloud API credentials (official business sending)

- **Goal:** official messages from the business number (also enables customer notifications later).
- **Owner steps:** create a Meta app → WhatsApp product → get **Phone number ID** and a
  permanent **System User token** → create an approved **message template**
  (3 body variables for the daily report).
- **AI steps when received:** store in KV:
  - `config:whatsapp_token`, `config:phone_number_id`, `config:admin_phone`
  - `config:whatsapp_template` = approved template name
- **Code ready:** `sendWhatsApp()` – runs in parallel with CallMeBot when both exist.

### 3. MOTAC licence number

- **Owner:** obtain the Malaysian travel-agency licence.
- **AI:** add the real number to the footer (`index.html`) and terms once issued.
- **Never** use a placeholder number.

### 4. Affiliate accounts (Booking.com / Klook / Agoda)

- **Owner:** register affiliate accounts and get IDs.
- **AI:** paste IDs into the marked `AFFILIATE SLOT` comments in `travel-guide.html`.

### 5. Marketing pixel IDs

- **Owner:** create Meta Pixel / Google Tag.
- **AI:** fill `metaPixelId` / `googleTagId` in `window.NorthstarAnalytics` (`index.html`).

### 6. Google Business Profile

- **Owner:** create the listing for the KLCC office, start collecting reviews.
- **AI:** add the review link to the footer and post-trip messages.

### 7. Real photos & reviews

- **Owner:** provide photos of real trips, guides and the team; real customer reviews.
- **AI:** replace stock images, replace initials-avatars with real testimonials.

---

## 🟢 AI-doable (no owner input needed yet)

### 8. Verify the nightly cron report runs

- Cron `0 13 * * *` is configured on `northstar-api`.
- **AI:** after 21:00 MYT, check `GET /api/reports?token=...` – a stored report marked
  `sendNote` should exist. If not, investigate the Worker logs (Cloudflare dashboard).

### 9. More Arabic SEO guide pages

- **AI:** add articles (halal restaurants, family itinerary, visa guide, honeymoon in
  Langkawi) like `travel-guide.html`, linked from the footer and `sitemap.xml`.

### 10. Static EN/MY pages for SEO (`/en/`, `/ms/`)

- **Why:** current translations are client-side; search engines index Arabic only.
- **AI:** generate static per-language pages when content stabilizes.

### 11. Inventory tracking for the store (when the catalog grows)

- **Done (2026-12-23):** the store catalogue lives in D1 (`products`,
  `product_variants`, `product_images`) with an admin Products page; the storefront
  reads `/api/products` and shows `مخزون منخفض` / `نفد المخزون`; stock is reserved at
  checkout (no overselling under concurrency), committed by the webhook, released on
  expiry, and returned on refund/return. Fulfillment, tracking and multi-item carts
  shipped in Phase 2. See `docs/ecommerce-roadmap.md`.
- **Owner action:** the three soy-milk stock rows were seeded with an opening count of
  **100** each. Enter the real counts in `/admin/stock` (and the real threshold).
- **Owner provides:** whether to stop sales or allow back-orders at zero stock.

---

## 🟢 Audit follow-ups (known, not blocking)

Recorded after the 2026-12-23 audit round so they are not lost:

- **Admin form labels** – the create/edit forms on Products, Stock and Users use
  visual `<label>` siblings without `htmlFor`/`id`. Adding ids would give every
  field a programmatic name (screen readers, label clicks).
- **Orders list query** – `/api/admin/orders` still reads up to 2,000 orders and
  the whole `order_items`/`shipments` tables per request before paginating in
  memory. Fine at the current volume; move to SQL `LIMIT/OFFSET` plus
  `WHERE business = ?` when the order book grows.
- **Cart price freshness** – the cart keeps the price recorded when the item was
  added (the Worker re-prices at checkout). The panel now labels the subtotal as
  an estimate; refresh lines from `/api/products` on mount if it matters.
- **Optional hardening** – set the `AUTH_PEPPER` Worker secret (see the table
  above) so OTP/backup-code digests in D1 cannot be reversed.

---

## ✅ Completed

| Date | Item |
|------|------|
| 2026-12-21 | Email sending live: domain verified on Resend; reports + every inquiry reach all 9 recipients from reports@northstars.my (tested end-to-end) |
| 2026-12-21 | Cron trigger `0 13 * * *` (21:00 MYT) configured via API |
| 2026-12-21 | Funnel tracking + daily reports + admin reports table |
| 2026-12-21 | Admin token moved out of the public repo into KV |
| 2026-12-20 | 12 live Stripe Payment Links for entry packages + deposits |
| 2026-12-20 | Extra services section (16 services, 6 bookable online) |
| 2026-12-20 | New logo, visitor counter, quote lead form, add-ons, i18n completeness |
| 2026-12-21 | Travel-guide EN/MS translations fixed — 24 Arabic source strings added to `packages/i18n/dictionaries/en.json` + `ms.json` (keys kept in sync); e2e translations suite 17/17 passing |
| 2026-12-21 | Admin dashboard noindex — `admin.html` given `robots noindex, nofollow` per security assessment (retained; not ported to Next.js) |
| 2026-12-21 | Cloudflare Pages deployment — Next.js static export deployed to `northstars-my.pages.dev` (153 files). Legacy URL 301 redirects added via `next.config.js`. All 11 routes return 200 on `northstars.my`. Worker API (`/api/*`) intact through the custom domain. |
| 2026-12-21 | Custom domain cutover — `northstars.my` attached to Pages project, verified active. DNS A records replaced with CNAME → `northstars-my.pages.dev` (proxied). Zoho MX/TXT records untouched. Worker route `northstars.my/api/*` preserved. Rollback-safe: GitHub Pages on `main` still intact. |
| 2026-12-22 | Security hardening — rate limiting — Worker API (`workers/api/src/worker.mjs`) now rate-limits write endpoints per IP via KV (`/api/lead`, `/api/checkout`, `/api/visit`, `/api/track`, `/api/event/`, `/api/stripe-webhook`). |
| 2026-12-22 | Security hardening — CSRF origin check — Worker rejects state-changing requests from origins other than `https://northstars.my`. |
| 2026-12-22 | Security hardening — webhook amount verification — this row originally claimed `/api/stripe-webhook` verifies the charged amount against the catalogue; the 2026-12-23 audit found that check missing from the code. Re-implemented on 2026-12-23 (see the eCommerce Phase 1 row below). |
| 2026-12-22 | Security hardening — CSP + security headers — `apps/web/public/_headers` now sets Content-Security-Policy; Referrer-Policy, X-Content-Type-Options, Permissions-Policy confirmed live on `northstars.my`. |
| 2026-12-22 | Security hardening — admin token removed — `admin-token.local.txt` and `admin-token.preview.local.txt` deleted from local disk. Token lives only in Cloudflare KV `config:admin_token`. |
| 2026-12-22 | Security hardening — dynamic checkout URL — `success_url` now points to `/booking-confirmed/` (not legacy `.html`). |
| 2026-12-22 | Enterprise — JSON-LD structured data — TravelAgency/Store/Organization schema on all pages. |
| 2026-12-22 | Enterprise — dynamic copyright — Footer year auto-generates via `new Date().getFullYear()`. |
| 2026-12-22 | Enterprise — sitemap.xml + robots.txt — All 24 localized URLs in sitemap; robots.txt references sitemap. |
| 2026-12-22 | Enterprise — order total tracking — `orderRecord` now stores both `amount` (deposit/full due) and `total` (full package price). |
| 2026-12-22 | Enterprise — error beacon — Frontend sends unhandled JS errors to `/api/event/js_error`. |
| 2026-12-22 | Enterprise — Dependabot — `.github/dependabot.yml` for weekly pnpm dependency updates. |
| 2026-12-22 | Production cutover to Cloudflare Pages — Next.js static export deployed to production on `northstars.my`. Custom domain active and verified. All 18 routes return 200. Legacy URL 301 redirects working. Worker API (`/api/*`) intact. Zoho MX/TXT records untouched. Rollback-safe: GitHub Pages on `main` still intact. |
| 2026-12-22 | Live hydration bug fixed — root layouts rendered a manual `<head>`; React hydration wiped the server-rendered head (no CSS, empty title, React #418). Head removed from `root-document.tsx`; admin layout now reuses the same fonts + global CSS (was unstyled and loading Google Fonts externally). |
| 2026-12-22 | CSP fixed at the edge — the Cloudflare Transform Rule CSP is now in sync with `_headers` (`font-src 'self'`, `style-src 'unsafe-inline'`, analytics/Turnstile/Stripe sources). Self-hosted fonts load again. |
| 2026-12-22 | Email obfuscation disabled (Scrape Shield) — Cloudflare's runtime email decoder rewrote text nodes and broke React hydration on `/ventures/`. |
| 2026-12-22 | Favicon 404 fixed — `favicon.ico` (public) + `icon.svg` (app) added; `metadataBase` set so canonical/hreflang are absolute URLs. |
| 2026-12-22 | Missing Arabic travel-guide page restored (`/travel-guide/` was in sitemap + redirects but had no route); sitemap cleaned of noindex booking-confirmed URLs. |
| 2026-12-22 | Admin login hardened — Turnstile widget only renders when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set (was throwing with an invalid placeholder key). |
| 2026-12-22 | EN/MS translation gap fixed — catalogue description typo (`مفصل` → `مفصلة`) restored the dictionary lookup; e2e translations 34/34. |
| 2026-12-22 | Worker test harness updated for ESM worker — 12/12 worker tests pass again. |
| 2026-12-22 | **Admin panel complete** — Next.js admin (login, dashboard, orders with detail/status/notes/pagination, customers, reports with WhatsApp/print, stock with CRUD + history, users, audit, sessions, profile, chat, inquiries) on the D1/RBAC Worker; legacy `admin.html` redirects to `/admin/`. |
| 2026-12-22 | **«خادم زربيان» (Khadem Zurbian) assistant** — renamed from Chin-Chao; server-only chat (no 500MB local model download for regular users), basic conversational skills (name/greeting answered naturally, no AI identity disclosed), direct package-to-payment flow with Stripe links + 20% deposit option, out-of-topic refusal ("علمي محدود في ذلك"), whitelisted `[GO:]` in-page navigation, package catalog in `apps/web/src/data/packages.ts`. GitHub-stored fallback config in `apps/web/src/data/chinChaoFallbackConfig.ts` (self-contained system prompt, model list, payment/deposit URLs, navigation whitelist) for backup if Workers AI model changes or is deprecated. |
| 2026-12-22 | **Staff app Stage 1+2** — team chat (D1 threads/messages, department + CEO guidance), inquiry inbox with email replies, staff-only PWA (manifest + SW scoped to `/admin/`), and 1:1 audio/video calls (media-verified with Playwright fake devices; TURN configured). |
| 2026-12-22 | **Edge security & production deploy** — RBAC audit (Cf-Access header spoofing closed), Bot Fight Mode enabled, 20 req/10s rate limit on `/admin/*` + `/api/admin/auth/*`, edge CSP synced with `_headers`; Worker + Pages deployed and verified live. |
| 2026-12-22 | **Group calls verified** — 3-participant mesh test passes (all remote video tiles streaming). Fixed: answer route mismatch (404), duplicate peer offers from join-time initiation, and ICE candidates dropped before the remote description. Stale rooms auto-reset after 10 idle minutes. |
| 2026-12-22 | **Daily analytics email report** — cron `0 13 * * *` (21:00 MYT). Queries Cloudflare GraphQL API (24h vs prior 24h + 7-day baseline, top pages/referrers/countries, RUM Core Web Vitals), builds callouts (≥20% change, slow LCP/TTFB), renders HTML + plain-text and sends via `env.EMAIL` (Resend fallback). Manual dry-run: `POST /api/admin/analytics/report` `{"send": false}` (admin+). Needs `CF_ANALYTICS_TOKEN` to go live. |
| 2026-12-22 | **Analytics queries validated against live GraphQL API** — traffic windows (24h vs prior 24h + 7-day baseline), top pages, top countries and RUM page loads all return real data. Free-plan constraints found and handled: `httpRequests1hGroups` capped at 3-day range (7-day baseline now uses `httpRequests1dGroups` with date filters), referrer dimensions plan-locked (queried separately so they can't break the report), Core Web Vitals field names vary by API version (best-effort query; email shows "غير متاحة" when absent). Worker redeployed. |
| 2026-12-22 | **Analytics email refined** — real browser traffic (RUM) headline metric promoted above edge/requests; Top Pages hides RSC/rum/admin/static noise; top countries shown as flag-emoji rows with proportional bars; added fastest-growing page callout and "Suggested focus" when e-commerce/ventures/group dominate; added 4-card business-activity strip (staff messages, calls, leads, orders). Dry-run verified; Worker redeployed (`30688546-7c52-4658-b119-1bf76097faa0`). |
| 2026-12-23 | **Analytics email runtime bug fixed** — `kpiCard` in `sendAnalyticsReportEmail` was missing its closing brace, nesting the rest of the function and making it undefined at module scope (`/api/admin/analytics/report` returned 502, cron email silently failed). Function structure restored; KPI cards now accept the display strings callers pass (previously rendered `NaN%`); dead vars removed; ESLint clean. |
| 2026-12-23 | **Audit page filters** — Worker `/api/admin/audit` now accepts `user_id`, `action`, `resource_type` (alongside `from`/`to`/`limit`/`offset`) and returns facet lists; the admin page has user/action/resource dropdowns next to the search box. |
| 2026-12-23 | **Profile self-service** — `/auth/me` GET now returns name/alias/photo (was session fields only); own login email can be changed (validated, unique, audited); alias email displayed. |
| 2026-12-23 | **2FA backup codes** — `backup_codes` D1 table (hashed, one-time), GET/POST `/api/admin/auth/backup-codes`, verify-otp accepts a backup code when the email OTP is unavailable; generate/view-once UI on the profile page. |
| 2026-12-23 | **Session management** — "Revoke all other sessions" button (loops the existing per-session DELETE so each revoke stays audited). |
| 2026-12-23 | **Orders enhancements** — add-ons now persisted: checkout writes `metadata[addons]`, the Stripe webhook stores them, and the detail modal displays them; per-order receipt resend (`POST /api/admin/orders/:ref/receipt`), prefilled WhatsApp confirmation message, and CSV export of just the selected rows. |
| 2026-12-23 | **Reports** — 7/30/90-day date presets + clear, and a funnel bar chart (aggregated over the selected range). |
| 2026-12-23 | **Stock** — dedicated low-stock alert list above the inventory table. |
| 2026-12-23 | **Dashboard** — conversion-funnel mini-chart (last 7 reports), recent quote-requests list, and monthly revenue breakdown chips. |
| 2026-12-23 | **Users** — resend login OTP (`POST /api/admin/users/:id/send-otp`), profile-photo URL editing with avatar display. |
| 2026-12-23 | **Staff chat** — archive/unarchive thread (`PUT /api/admin/staff/threads/:id/archive`) with Archive button in the chat header. |
| 2026-12-23 | **Customers** — email is now a mailto contact action. |
| 2026-12-23 | **Accessibility** — skip-to-content link in the admin shell; order dialog now traps focus, focuses on open and restores focus on close. |
| 2026-12-23 | **Schema docs synced** — `workers/api/migrations/001_init_admin.sql` now mirrors the runtime `ensureSchema()` (staff/call tables, profile columns, rate limits, login attempts, backup codes). |
| 2026-12-23 | **Stripe refunds from admin** — `POST /api/admin/orders/:ref/refund` (super_admin) resolves the Checkout Session's payment intent and issues a full or partial refund via the Stripe API, records the refund id/amount on the order and audits it; refund button + refund details in the order dialog. No refund is executed until an admin clicks it. |
| 2026-12-23 | **Admin IP allowlist (opt-in)** — `config:admin_ip_allowlist` in KV, enforced for every `/api/admin/*` route including login (IPv4/IPv6 exact, IPv4 CIDR); empty = allow all. `GET/PUT /api/admin/security/ip-allowlist` (super_admin) + editor card on the Users page showing the current IP. Owner had previously declined it; it is now implemented but disabled until entries are saved. |
| 2026-12-23 | **Worker admin test coverage** — added a minimal D1 mock and 4 tests: IP allowlist block/allow, allowlist settings validation + persistence, backup-code generation stored only as hashes. Worker suite now 16/16. |
| 2026-12-23 | **Orders list projection fixed** — the admin orders list omitted phone/packageId/mode/travelDate/addons/refund fields, so the WhatsApp action and detail fields never appeared; all fields are now returned. |
| 2026-12-23 | **Latent schema bug** — `admin_kv` was queried (webhook-secret lookup) but never created by `ensureSchema()`; added to the runtime schema and the migration. |
| 2026-12-23 | **Repo hygiene** — Prettier clean across the repo (`pnpm format:check` passes); ESLint clean (ignores generated `.wrangler` bundles, declares service-worker globals for `staff-sw.js`). |
| 2026-12-23 | **Full-system audit round (Worker security)** — OTP rows can no longer be used as bearer session tokens; Cloudflare Access identity now comes from the verified JWT (mapped to a real admin user, never from headers); session expiry compared with `datetime()`; Stripe webhook no longer overwrites admin lifecycle fields (idempotent merge); checkout stock gate compares units and paid orders decrement stock (refund restocks); Turnstile fails closed on invalid tokens; OTPs use `crypto.getRandomValues`; seasonal multiplier actually applied (and never to services); KV `list()` pagination; staff message history returns the newest 300; public order status reflects refund/cancel; atomic stock adjustment, rate limit and backup-code consumption; malformed JSON bodies answer 400; CSRF Origin check; rate limits for AI/public write endpoints; `ensureSchema` memoized per isolate; `admin_kv` created; backup codes usable while OTP-locked; per-email OTP cooldown; TURN credentials 10-minute TTL; legacy `/api/reports` GET no longer sends messages. |
| 2026-12-23 | **Travel brand logo** – NorthStar Travel now has its own compass/plane mark (`apps/web/public/brand/travel-icon.png`, cropped from the supplied Aero logo) while the Group keeps `logo.svg`; `BrandMark` reads `brand.logo` from `@northstars/branding`, and the Travel footer shows it on a light disc. |
| 2026-12-23 | **Website knowledge vault (hybrid RAG)** – `knowledgeVault.ts` builds sections from the package, store, navigation and company data; the assistant retrieves the top 6 per message and appends them to the prompt; `docs/knowledge/website.md` is the generated snapshot enforced by tests. CEO/contact questions now answer with the real emails instead of a refusal. |
| 2026-12-23 | **Chatbot eCommerce integration** – store products moved to a shared catalogue (`storeProducts.ts`) used by the eCommerce page and the assistant; the bot can quote soy milk sizes, prices and Stripe links and tag the store, and replies render direct Buy chips. |
| 2026-12-23 | **Khadem Zurbian audited & documented** – added a 60 s request timeout, an error on empty replies and a 1,000-character input cap; rewrote `KHADEM_ZURBIAN_CHATBOT.md` with the architecture, model evaluation, language handling, API contract and limits. |
| 2026-12-23 | **Khadem Zurbian fixed** – server model is now `llama-3.3-70b-instruct-fp8-fast` (fast and grounded; llama-4-scout was accurate but ~60 s, mistral-small and qwen2.5-coder hallucinated packages, qwen3.8 is reasoning-shaped and its response is not parseable by our Worker). The system prompt is no longer dropped after 12 messages, turns are trimmed to 10, the client now uses the live `chinChaoPrompt.ts` instead of the duplicated fallback copy, and the prompt gained anti-echo and price cross-check rules (`max_tokens` 300). |
| 2026-12-23 | **Inquiry email acknowledgement** – `POST /api/lead` sends the customer a one-time bilingual confirmation from `t.info@` (`Reply-To: t.sales@`) through Resend, deduplicated per address/day (`ack:<email>:<date>`), disabled with KV `config:lead_ack_enabled=0`. Documented Zoho inbound auto-reply settings and the aliases-vs-groups rule. |
| 2026-12-23 | **Documentation consolidated** – `docs/access-control.md` is the authoritative record for business units, roles and permissions; `platform-governance.md`, `company-structure.md`, `USED_SERVICES.md`, `README.md`, `development.md` and `agent.md` synced, and historical migration docs marked as records. |
| 2026-12-23 | **DMARC enforcement** – `_dmarc` moved from `p=none` to `p=reject` (`sp=reject`, reports to `group@`) after SPF/DKIM were verified for Zoho, Resend and Cloudflare sending; dead KV `config:email_from` removed. |
| 2026-12-23 | **RBAC/chat re-audit** – closed escalation paths (a delegated admin could delete/promote/edit a Supreme Leader or grant permissions they did not hold), attached permissions to Access identities, made chat archiving per member instead of thread-wide, and auto-enrolled staff into their unit + guidance channels on create or unit change. |
| 2026-12-23 | **Granular RBAC** – roles now provide defaults (`super_admin` bypasses everything, `admin`, `staff`) and `user_permissions` stores per-user allow/deny ticks. The Supreme Leaders manage them on `/admin/users` (grouped tick-box editor with role defaults, reset and audit); every Worker gate now checks a named permission instead of a role level. Guards: no self role/permission changes, no editing a Supreme Leader's permissions, invalid keys rejected. |
| 2026-12-23 | **Business-scoped staff chat** – `admin_users.business` (`group`/`travel`/`ecommerce`/`ventures`) now scopes department channels, direct chats and calls: a department channel includes only that unit plus the Supreme Leaders, cross-unit direct chats are refused for non-leaders, and the colleagues list is filtered. `/admin/users` assigns the unit; `/admin/chat` has a unit picker and badges. Deployed to the Worker and Pages. |
| 2026-12-23 | **Per-business email architecture** — each business now has its own info/sales/contact mailbox (`t.` Travel, `e.` eCommerce, `v.` Ventures; `group@` stays the parent inbox). Central matrix in `packages/branding` (website) mirrored in the Worker; Travel footer/bookings, eCommerce contact block, Ventures contact card, Group page, legal pages and JSON-LD all use the new addresses. Worker routes travel leads to `t.sales@`, eCommerce stock alerts to `e.sales@`, replies per business and reports to `group@`; `[[send_email]]` switched from a single `destination_address` to `allowed_destination_addresses`. See `docs/email-architecture.md`. |
| 2026-12-23 | **eCommerce Phase 1** — D1 catalogue (`products`, `product_variants`, `product_images`) seeded with the soy-milk range and linked stock rows; public `GET /api/products(/:slug)` returns availability; admin **Products** page (create/edit/archive products and variants) under new RBAC permissions `products.*`; storefront grid reads the live API (checked-in snapshot as fallback) and disables Buy when sold out; Stripe webhook hardened: `webhook_events` idempotency, amount verification against D1 variant prices / travel price map (mismatches are flagged, not marked paid), shipping address + cost stored on the order, stock decrement through the variant's `stock_item_id`; `scripts/generate-catalogue.mjs` regenerates the fallback catalogue + `stripe-packages.json` from a D1 export. See `docs/ecommerce-roadmap.md`. |
| 2026-12-23 | **eCommerce Phase 2** — D1 order management (`orders`, `order_items`, `order_events`, `shipments`, `stock_reservations`); multi-item cart with server-side pricing and 30-minute stock reservations (the last unit cannot be oversold by concurrent checkouts); Stripe Checkout built from D1 prices with inline shipping options (RM 10 MY / RM 30 intl / free over RM 150, configurable via KV `config:store_shipping`); webhook commits holds on payment and releases them on session expiry; buyer confirmation + tracking page (`/ecommerce/order/`, by Stripe session or ref + email); admin fulfillment (carrier + tracking number/url, shipped → delivered), customer confirmation and shipped emails, business-scoped orders list with legacy KV merge and one-click backfill. See `docs/ecommerce-roadmap.md`. |
| 2026-12-23 | **eCommerce Phase 3** — discounts (D1 codes with percent/fixed value, validity window, max uses, claimed atomically at checkout and released on expiry; applied as a one-off Stripe coupon), returns/RMA (buyer request from the order page, admin approve/reject/receive with restock **exactly once**, closed by the order refund), moderated product reviews (only bought products of paid orders, approved-only on the storefront, `AggregateRating` JSON-LD), printable invoice with SST lines, PDPA marketing consent stored on the order, returns/shipping policy on the store page, eCommerce dashboard (`/admin/ecommerce/` – revenue, AOV, units, top products, stock value, refunds, funnel, pending queues) and per-order Stripe reconciliation, plus webhook/email failure alerts. New permissions: `discounts.*`, `returns.*`, `reviews.moderate`. Deferred: subscriptions, payout-level reconciliation, full Stripe sandbox e2e. See `docs/ecommerce-roadmap.md`. |
| 2026-12-23 | **Storefront discovery** — product fields `tags`, `freeShipping`, `nameMs`/`descriptionMs` (Malay content searchable); shop bar with debounced search, category/tag/free-shipping/in-stock/4★ filters, sort, facets, shareable URL state and load-more; saved items and recently viewed (localStorage); product detail pages (`/products/<slug>/` AR/EN/MS with Product JSON-LD, sitemap entries); magic-link order history (`/ecommerce/account/`); ETag caching and search-term logging. |
| 2026-12-24 | **Storefront UI redesign (live)** — modernised the `/ecommerce/#products` shop header, toolbar, filter controls, product cards, empty state and payment/shipping footer. Added large 4:3 product imagery with overlay badges and heart actions, labelled add-to-cart buttons, gradient image placeholders, custom filter chips and a unified rounded shop shell. All existing search, wishlist, sorting, cart, stock and URL-state behavior preserved; documented in `docs/design-system.md` and `docs/ecommerce-roadmap.md`. Store E2E passes on desktop, tablet and mobile. |
| 2026-12-24 | **Storefront toolbar refinement** — elevated the shop controls into a distinctive navy-to-teal search band with white search/sort fields, a translucent saved-items action with gold count, a grouped sand category tab rail, labelled filter chips, hashtag-style tag links and a compact result counter. Added EN/MS copy for the filter label; docs updated. |
| 2026-12-24 | **Storefront filter & category rail polish** — separated categories into a full-width tab rail with numeric count badges, replaced low-contrast checkboxes with icon-led filter chips (Package/Truck/Star) that turn solid emerald when active, and aligned a dedicated tag strip with a Tag icon beside the filters. Filtering, sorting and stock-state E2E behaviour unchanged. |
| 2026-12-24 | **eCommerce header navigation upgrade** — renamed the storefront nav destinations to **Arabian Heritage Store** and **Arabian Restaurant** (EN/MS updated) and redesigned `BusinessPageHeader` navigation with circular medallions, circular arrow buttons and optional featured capsules. Both featured destinations use fully rounded translucent pink-glass capsules with photo medallions — abaya/jubbah (`abaya-jubbah.webp`) for Heritage and a single-dish lamb mandi photo (`restaurant-dish.webp`) for Restaurant — with sheen and hover lift; Business partnerships stays as a lighter secondary action. |
| 2026-12-23 | **Store operations & compliance** — server-side order search/filter/sort/pagination; Stripe Radar risk check per order; SST tax mechanism (rate in Site settings, tax line at checkout, invoice line); PDPA customer data export and anonymisation (audited by email hash); customer notes and block list (blocked emails cannot check out); CSV catalogue import/export (stocktake writes stock adjustments); cost of goods/margin per order; day-by-day Stripe payment reconciliation; newsletter capture; back-in-stock notifications; abandoned-cart reminder (marketing consent only); returns queue → Stripe refund; delivered email; cart-only buying on the storefront. |
| 2026-12-23 | **Brand identity: NorthStars by Alyafie Group** — every "NorthStars Group" (site header/footer, titles/metadata, JSON-LD, group page, admin, emails, assistant facts, docs, tests) now reads **NorthStars by Alyafie Group**, with the Arabic identity **نورث ستارز من مجموعة اليافعي** and the endorsement line "NorthStars is an endorsed brand of Alyafie Group". NorthStar eCommerce keeps its name. |
| 2026-12-23 | **Arabian Heritage & Lifestyle Store (live)** — new `/ecommerce/heritage/` storefront under NorthStar eCommerce with 5 departments and 70 sellable SKUs (women's modest wear, men's traditional wear, prayer essentials, Arabian fragrances & personal care, kids & gifts). Catalogue source in `apps/web/src/data/heritageCatalogue.json`; generated Worker seed (`workers/api/src/heritageSeed.mjs`, seeded once via `config:heritage_seeded`) and storefront snapshot; product pages + sitemap (266 routes); 10 AI photos in `public/ecommerce/heritage/`; EN/MS translations; cart checkout works without a stock row (made to order through the importer). Assistant prompt summarises the range instead of listing 70 items. |
| 2026-12-23 | **eCommerce page redesign (live)** — the page leads with **متجر اليافعي الإلكتروني / Alyafie Online Store** and shows its three businesses as equal, image-led cards with their own headings (Alyafie Online Store, Al-Gharamah Arab Restaurant, Al-Gharamah Arab Food & Grocery), followed by separate shop, grocery/location (address, hours, phone, WhatsApp, map) and restaurant sections. New warm market styling independent of the Travel page, larger high-contrast text, three AI-generated photos in `apps/web/public/ecommerce/`, full EN/MS translations, knowledge vault updated, and the OpenStreetMap CSP fix applied in `_headers` **and** the edge Transform Rule (maps were blocked). Deployed to Pages (`3ada3de8.northstars-my.pages.dev` → `northstars.my`). Also fixed `pnpm test:e2e` collection (heavy projects now opt-in via `E2E_HEAVY=1`). |
| 2026-12-23 | **Admin UI fixes (audit round)** — the Users edit form no longer sends `business` unless it actually changed (saving your own row always 403'd), fixed discounts are sent in cents (a "RM10" coupon was created as RM0.10), order/stock CSV exports neutralise spreadsheet formulas and the orders export now has `amount_myr` + `phone` columns, the ecommerce stock-value KPI no longer divides ringgit by 100, saving/refunding an order merges the summary instead of dropping the item/shipment panels, SQLite timestamps (`YYYY-MM-DD HH:MM:SS`, UTC) are parsed with a proper helper in orders and the social queue (no more 8-hour shift or "Invalid Date"), bulk status changes confirm first and only patch the rows that succeeded, a 403 on the Users page no longer logs the user out, the stock Adjust button is gated on `stock.adjust`, variant-edit/refresh buttons got accessible names, the login page honours `NEXT_PUBLIC_ADMIN_API`, archiving a chat asks first, the OTP boxes keep digits in their slot when one is corrected, and `refunded` is no longer offered as a plain status (refunds go through Stripe). |
| 2026-12-23 | **Full security/bug audit round** — Worker: a Stripe session can no longer overwrite another booking's order reference (replayed/forged `client_reference_id` gets its own ref), the webhook idempotency row is reclaimed after 5 minutes so a retry is never swallowed, the deposit price check now uses the same rounding as checkout, non-MYR charges are flagged, stock holds live 35 min (longer than the 31-min Stripe session, closing an oversell window), refunds no longer restock units a received return already restocked, the per-variant cart cap can't be bypassed by repeating lines, the buyer order API hides staff notes/refund ids, `/api/media` only serves image types with `nosniff` + sandbox CSP and tolerates malformed escapes, abandoned checkouts give their discount use back lazily, rate-limit buckets are keyed on the route prefix (no per-path bypass), order refs use 40 bits of CSPRNG, CSV export neutralises formulas, the CSV parser treats a mid-field quote literally, email subjects/reply-to are stripped of CR/LF, notify-me validates the variant, the orphan sweep keeps uploads younger than an hour, `verifyStripeSignature` accepts several `v1=` values during secret rotation, Access JWT requires RS256 + `exp` + a known `kid`, OTP/backup-code digests can be peppered (`AUTH_PEPPER`, optional), lockout counting is atomic, `clientIP` no longer trusts a client-supplied XFF, the Malay seed uses real Malay once, and any unexpected throw now answers JSON 500 with an alert. Admin RBAC: every `orders/:ref/*` route is business-scoped, `refunded` status can only be reached through the Stripe refund route, `/stats`, `/stats/revenue`, `/reports/settings` GET, `/health` and `/rtc/ice` have permission gates, social publish requires `settings.manage`, role changes/creation/deletion enforce role level + business unit, `users.role` is required to change a role, permission edits are unit-scoped, `chat.create_direct`/`chat.reply_inquiry` are enforced, inquiry replies send from the staff member's own mailbox, a new call only ends the caller's own stale call, the audit limit has a lower bound, and discount updates keep percent ≤ 100. Frontend: JSON-LD is escaped (`jsonLdHtml`) so a product/review value can't close the script tag. 85 Worker tests (was 76). |
| 2026-12-23 | **Admin tools, sharing & local assistant** — self-contained QR encoder (verified against the Nayuki reference) with tools on the store dashboard, packing slip and buyer order page; product share sheet (platform picker, intent links, copy, QR) and a unified social publisher; scheduled social queue (`social_posts`, nightly publishing); on-device management assistant (`/admin/assistant/`) with Arabic/English/Malay replies, speech-to-text, spoken replies and a configurable model + mirror fallback; Ventures page videos from settings and a lead form routed to `v.sales@`. See `docs/ecommerce-roadmap.md` §13. |
| 2026-12-24 | **Al-Gharamah Medical Tourism launched** — new fourth business in branding/tabs (`medical`, `/medical/`, AR/EN/MS) with a dedicated experience: 6 photo-led treatment packages (health screening → cardiac, knee, IVF, bariatric; MYR estimates from published 2026 hospital prices), 6 Malaysian hospital cards with official photos, end-to-end care (visa, airport pickup, hotel, companion, hospital coordination, aftercare), an Arabic-speaking companion selling point, FAQ and medical disclaimer. Added `m.*` mailboxes, worker unit, admin unit labels, knowledge vault, sitemap, docs and E2E coverage; removed medical tourism from the Travel extras list. Photos in `apps/web/public/medical/`. |
| 2026-12-24 | **Admin panel UI redesign** — replaced the top-bar + pill-links chrome with a modern sidebar layout (grouped, collapsible, persisted, permission-filtered), sticky top bar with breadcrumb/page title, account menu, AR/EN segmented switch, dark-mode toggle, responsive slide-over drawer on mobile, command palette (⌘K / Ctrl+K / `/`, AR+EN search, keyboard nav), redesigned session-expiry notice, and a refreshed dashboard (KPI cards with trend accents, today's revenue / average order hints, gradient charts, quick-action tiles). Documented in `docs/design-system.md` §7a. |
| 2026-12-24 | **Venture & Second Home extended** — added Malaysia second-home scouting tour package (`malaysia-7`, RM 2,500) to Travel catalogue; extended NorthStar Ventures to "Venture & Second Home" with second-home scouting and residency/settlement services, a dual-combo section (opportunities + benefits), and a full MM2H rules + tier pricing section (consultation RM 500; Silver/SEZ-SFZ RM 40,000; Gold RM 55,000; Platinum RM 70,000). Updated `company.ts`, `navigationTargets.ts`, `knowledgeVault.ts`, AR/EN/MS dictionaries, regenerated `docs/knowledge/website.md`, and updated `agent.md` + `docs/company-structure.md`. Committed as `2635d2f`, `76ee335`, `eb77e19`. |
| 2026-12-24 | **Admin panel typography** — admin panel now uses **Sora** (display/headings) and **Manrope** (UI/body) loaded via `next/font/google`, with Arabic glyphs falling back to Cairo/Tajawal. Note: “Monroe” is not a Google Font (commercial slab serif), so Manrope - the standard Sora pairing - was used. (Superseded the same day by **Sora + Manrope site-wide** below; the admin-only font override was removed.) Docs synced (`docs/design-system.md`, `agent.md`, `USED_SERVICES.md`). |
| 2026-12-24 | **Sora + Manrope site-wide** - typography extended from the admin panel to the entire website: `root-document.tsx` now loads Sora (display) + Manrope (body) for every root layout (Ar/En/Ms/Admin), Cairo/Tajawal remain as the Arabic fallback in the `@theme` font stacks, and the admin-only `.admin-fonts` override was removed (single shared font class). Docs synced. |
| 2026-12-24 | **First-party analytics & reporting (GA4-style)** — new `analytics_events` + `analytics_sessions` D1 tables; `POST /api/collect` (consent-gated, batch up to 20, bots ignored, geo/device enrichment, 30-min session upsert, legacy KV funnel counters kept in sync); `GET /api/admin/analytics/overview?days=` (reports.view); site-wide `AnalyticsTracker` in CorporateShell (page views incl. SPA navigation, scroll depth, engagement time, outbound/WhatsApp/phone/email clicks, downloads, `data-track`) with GA4 + Meta Pixel event forwarding; wired `view_item`, `add_to_cart`, `remove_from_cart`, `begin_checkout`, `purchase`, `generate_lead`, `wizard_start`, `pay_click`; new `/admin/analytics/` dashboard (KPIs, traffic chart, realtime, funnel, sources, referrers, top pages, devices, countries, hourly heat, product performance, custom events, CSV export); tests (89 Worker, 166 web) and docs (`docs/analytics.md`, api-map, agent.md, knowledge vault). |
| 2026-12-24 | **Admin panel + analytics audit round** — Analytics: **purchase spoofing/double-counting closed** (server verifies `transaction_id` against a paid D1 order, clamps value to the order total, and attributes each (order, item) exactly once via the new `analytics_conversions` unique table — order-page revisits or cleared localStorage can no longer re-count revenue; unknown/unpaid orders store the event but attribute nothing); **64 KB payload cap** on `/api/collect`; **retention sweep** in the nightly cron (`analytics_events`/`analytics_sessions`/`analytics_conversions` older than `config:analytics_retention_days`, default 180, min 30); engagement time now flushed on SPA route changes (was under-counted); the analytics page shows the Forbidden screen on a server 403 instead of a blank page. Admin RBAC re-verified: every `/api/admin/*` route is gated (session, `can()`, `chat.use` prefix for staff routes, or own-session-only for backup codes); pre-auth OTP/verify/logout routes correctly ungated. 91 Worker tests, 169 web tests. |
| 2026-12-24 | **Islamic Tour Package** — added `malaysia-8` (باقة الجولة الإسلامية – 7 أيام / 6 ليالٍ) to the Travel catalogue: 7 days/6 nights for families and groups, minimum 4 travellers, 2,200 RM per person, with flights, hotel near the mosques, private driver, daily prayer at a different mosque, halal street food and airport transfer. Synced the chatbot catalogue, EN/MS dictionaries, `price_map.json`, and regenerated `docs/knowledge/website.md`. |

---

## 🔴 Blocked / Scheduled (owner input or manual action needed)

| Item | Status / Notes |
|------|----------------|
| Stripe TEST-mode verification | Only a **live** Stripe key is present (`C:\...\stripe.key`, `rk_live_...`). No TEST key (`sk_test_...`) available yet — owner said they may provide one later; when received, record it and run test-mode verification. |
| Stripe LIVE manual verification (RM 10 product) | **Scheduled manual test:** buy the `malaysia-6:full` RM 10 product (`buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p`) to confirm payment succeeds and funds reach the bank. Record result here once done. Owner to perform or approve. |
| Stripe SANDBOX testing (no real money) | Sandbox Payment Link available per `agent.md`: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200` ("Tour Package" RM 4,500 in Stripe sandbox). Test card: `4242 4242 4242 4242`, any future expiry, any CVC. No test API key stored — manual browser test only. |
| Stripe webhook event types | The endpoint must subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded` **and `checkout.session.expired`** (eCommerce Phase 2). Without `expired`, holds are released lazily: stock holds expire after 35 minutes and an abandoned order is cancelled (with its discount use returned) after 40 minutes. Owner action in the Stripe dashboard. |
| Affiliate IDs (Booking.com / Klook / Agoda) | **Skipped for now.** Travel-guide keeps exact legacy affiliate URLs (no `aid`/`cid` params). Revisit when accounts are active. |
| Cloudflare Zero Trust Access | **Declined for /admin/** (owner decision 2026-12-22): the admin stays **OTP-only**; no Access application will be created. (Verified via API: team domain `autumn-moon-7948.cloudflareaccess.com` and a `super_admin` group exist, but no app.) The Worker ignores `Cf-Access-*` headers unless a signed JWT validates. IP allowlisting was also declined – RBAC is the control. |
| Cloudflare Web Analytics | **Done 2026-12-22** – zone-linked RUM site with automatic installation (beacon injected at the edge; no token needed). The duplicate manual RUM site was deleted and the manual beacon removed from the root layout to prevent double-counting. |
| Cloudflare Email binding (`send_email`) | **Done 2026-12-23** – all 10 destination addresses verified, sending subdomain `northstars.my` enabled (`cf-bounce` MX/SPF/DKIM records), root SPF merged with `_spf.mx.cloudflare.net`, Worker deployed with `allowed_destination_addresses`. Email Routing inbound stays with Zoho. |
| Cloudflare Realtime TURN | **Done 2026-12-22** – TURN key `cc3e59652c003a37740e628edfe59728` created via API, credential-minting URL validated (returns ICE servers), `TURN_KEY_ID` + `TURN_KEY_API_TOKEN` stored as Worker secrets. `GET /api/admin/rtc/ice` serves TURN + STUN. |
| Optional: `AUTH_PEPPER` Worker secret | **Recommended.** `wrangler secret put AUTH_PEPPER` (any long random string). Login OTPs and 2FA backup codes are then hashed with this key, so a D1 export cannot be turned back into a 6-digit code. Without it the digests stay as before (no migration needed). Setting it invalidates **pending OTPs and existing backup codes** – generate new backup codes after deploying. |

## 🔴 Critical path (next steps for owner)

1. ~~Verify the destination addresses for email delivery~~ – done 2026-12-23.
2. ~~Enable R2 once in the Cloudflare dashboard~~ – done 2026-12-23 (bucket `northstar-media` created via the API; the `STORE_MEDIA` binding is in `wrangler.toml`). Photos are compressed in the browser, capped at 9.99 GB with a usage bar on the Store dashboard, and orphaned files are swept nightly. Video is links only.
3. Create scoped API token: Zone → Analytics → Read, Account → Analytics → Read; then run `wrangler secret put CF_ANALYTICS_TOKEN`.
4. When ready, buy the RM 10 test product (`malaysia-6:full`) via `buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p` to verify Stripe LIVE.
5. Test Stripe SANDBOX at `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200` (Tour Package RM 4,500, card `4242 4242 4242 4242`).