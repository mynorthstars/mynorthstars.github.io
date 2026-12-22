# PENDING.md – Open tasks for Northstar Travel

> **For AI assistants:** read this file at the start of every session (see `agent.md`).
> Complete what you can, then move finished items to the "Completed" section with the date.
> Never delete an item without recording why.
>
> **For the owner:** each item says exactly what is needed and who can do it.

Last updated: 2026-12-21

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
- **Code ready:** `sendCallMeBot()` in `workers/northstar-api/worker.mjs`.

### 2. WhatsApp Cloud API credentials (official business sending)

- **Goal:** official messages from the business number (also enables customer notifications later).
- **Owner steps:** create a Meta app → WhatsApp product → get **Phone number ID** and a
  permanent **System User token** → create an approved **message template**
  (3 body variables for the daily report).
- **AI steps when received:** store in KV:
  - `config:whatsapp_token`, `config:phone_number_id`, `config:admin_phone`
  - `config:whatsapp_template` = approved template name
- **Code ready:** `sendWhatsApp()` – runs in parallel with CallMeBot when both exist.

---

## 🟡 Owner-only (business/legal/accounts)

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

- **The one real gap vs. a full e-commerce platform:** Stripe Payment Links do
  not decrement stock. Fine while the catalog is small (each paid order is visible
  in the admin dashboard and by email/WhatsApp), but needed once multiple SKUs
  with limited stock are sold.
- **Options (in order of fit):**
  1. **KV-based stock counter in the Worker** – free, fits the current stack:
     store `stock:<product-id>` in `northstar-orders`, decrement on each paid
     `checkout.session.completed` webhook (product id from `metadata[package_id]`),
     show "نفد المخزون" on the product card when zero. Small–medium effort.
  2. **Snipcart or Lemon Squeezy** – cart + inventory + shipping UI on top of the
     static site (transaction fee / paid tiers).
  3. **Shopify Storefront API** – only if the business outgrows the free setup.
- **Trigger to implement:** selling multiple SKUs, limited stock, or the first
  overselling incident.
- **Owner provides:** stock quantities per product (and whether to stop sales or
  allow back-orders at zero stock).

---

## ✅ Completed

| Date       | Item                                                                                                                                                                                                                                                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-21 | Email sending live: domain verified on Resend; reports + every inquiry reach all 9 recipients from reports@northstars.my (tested end-to-end)                                                                                                                                                                                  |
| 2026-12-21 | Cron trigger `0 13 * * *` (21:00 MYT) configured via API                                                                                                                                                                                                                                                                      |
| 2026-12-21 | Funnel tracking + daily reports + admin reports table                                                                                                                                                                                                                                                                         |
| 2026-12-21 | Admin token moved out of the public repo into KV                                                                                                                                                                                                                                                                              |
| 2026-12-20 | 12 live Stripe Payment Links for entry packages + deposits                                                                                                                                                                                                                                                                    |
| 2026-12-20 | Extra services section (16 services, 6 bookable online)                                                                                                                                                                                                                                                                       |
| 2026-12-20 | New logo, visitor counter, quote lead form, add-ons, i18n completeness                                                                                                                                                                                                                                                        |
| 2026-12-21 | **Travel-guide EN/MS translations fixed** — 24 Arabic source strings added to `packages/i18n/dictionaries/en.json` + `ms.json` (keys kept in sync); e2e translations suite 17/17 passing                                                                                                                                      |
| 2026-12-21 | **Admin dashboard noindex** — `admin.html` given `robots noindex, nofollow` per security assessment (retained; not ported to Next.js)                                                                                                                                                                                         |
| 2026-12-21 | **Cloudflare Pages deployment** — Next.js static export deployed to `northstars-my.pages.dev` (153 files). Legacy URL 301 redirects added via `next.config.js`. All 11 routes return 200 on `northstars.my`. Worker API (`/api/*`) intact through the custom domain.                                                          |
| 2026-12-21 | **Custom domain cutover** — `northstars.my` attached to Pages project, verified active. DNS A records replaced with CNAME → `northstars-my.pages.dev` (proxied). Zoho MX/TXT records untouched. Worker route `northstars.my/api/*` preserved. Rollback-safe: GitHub Pages on `main` still intact.                             |
| 2026-12-22 | **Security hardening — rate limiting** — Worker API (`workers/api/src/worker.mjs`) now rate-limits write endpoints per IP via KV (`/api/lead`, `/api/checkout`, `/api/visit`, `/api/track`, `/api/event/`, `/api/stripe-webhook`).                                                                                            |
| 2026-12-22 | **Security hardening — CSRF origin check** — Worker rejects state-changing requests from origins other than `https://northstars.my`.                                                                                                                                                                                          |
| 2026-12-22 | **Security hardening — webhook amount verification** — `/api/stripe-webhook` verifies charged amount >= catalogue base price before recording as paid.                                                                                                                                                                        |
| 2026-12-22 | **Security hardening — CSP + security headers** — `apps/web/public/_headers` now sets Content-Security-Policy; Referrer-Policy, X-Content-Type-Options, Permissions-Policy confirmed live on `northstars.my`.                                                                                                                 |
| 2026-12-22 | **Security hardening — admin token removed** — `admin-token.local.txt` and `admin-token.preview.local.txt` deleted from local disk. Token lives only in Cloudflare KV `config:admin_token`.                                                                                                                                   |
| 2026-12-22 | **Security hardening — dynamic checkout URL** — `success_url` now points to `/booking-confirmed/` (not legacy `.html`).                                                                                                                                                                                                       |
| 2026-12-22 | **Enterprise — JSON-LD structured data** — TravelAgency/Store/Organization schema on all pages.                                                                                                                                                                                                                               |
| 2026-12-22 | **Enterprise — dynamic copyright** — Footer year auto-generates via `new Date().getFullYear()`.                                                                                                                                                                                                                               |
| 2026-12-22 | **Enterprise — sitemap.xml + robots.txt** — All 24 localized URLs in sitemap; robots.txt references sitemap.                                                                                                                                                                                                                  |
| 2026-12-22 | **Enterprise — order total tracking** — `orderRecord` now stores both `amount` (deposit/full due) and `total` (full package price).                                                                                                                                                                                           |
| 2026-12-22 | **Enterprise — error beacon** — Frontend sends unhandled JS errors to `/api/event/js_error`.                                                                                                                                                                                                                                  |
| 2026-12-22 | **Enterprise — Dependabot** — `.github/dependabot.yml` for weekly pnpm dependency updates.                                                                                                                                                                                                                                    |
| 2026-12-22 | **Production cutover to Cloudflare Pages** — Next.js static export deployed to production on `northstars.my`. Custom domain active and verified. All 18 routes return 200. Legacy URL 301 redirects working. Worker API (`/api/*`) intact. Zoho MX/TXT records untouched. Rollback-safe: GitHub Pages on `main` still intact. |
| 2026-12-22 | **Live hydration bug fixed** — root layouts rendered a manual `<head>`; React hydration wiped the server-rendered head (no CSS, empty title, React #418). Head removed from `root-document.tsx`; admin layout now reuses the same fonts + global CSS (was unstyled and loading Google Fonts externally).                      |
| 2026-12-22 | **CSP fixed at the edge** — the Cloudflare Transform Rule CSP is now in sync with `_headers` (`font-src 'self'`, `style-src 'unsafe-inline'`, analytics/Turnstile/Stripe sources). Self-hosted fonts load again.                                                                                                              |
| 2026-12-22 | **Email obfuscation disabled** (Scrape Shield) — Cloudflare's runtime email decoder rewrote text nodes and broke React hydration on `/ventures/`.                                                                                                                                                                             |
| 2026-12-22 | **Favicon 404 fixed** — `favicon.ico` (public) + `icon.svg` (app) added; `metadataBase` set so canonical/hreflang are absolute URLs.                                                                                                                                                                                          |
| 2026-12-22 | **Missing Arabic travel-guide page restored** (`/travel-guide/` was in sitemap + redirects but had no route); sitemap cleaned of noindex booking-confirmed URLs.                                                                                                                                                              |
| 2026-12-22 | **Admin login hardened** — Turnstile widget only renders when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set (was throwing with an invalid placeholder key).                                                                                                                                                                         |
| 2026-12-22 | **EN/MS translation gap fixed** — catalogue description typo (`مفصل` → `مفصلة`) restored the dictionary lookup; e2e translations 34/34.                                                                                                                                                                                       |
| 2026-12-22 | **Worker test harness updated for ESM worker** — 12/12 worker tests pass again.                                                                                                                                                                                                                                               |
| 2026-12-22 | **Admin panel complete** — Next.js admin (login, dashboard, orders with detail/status/notes/pagination, customers, reports with WhatsApp/print, stock with CRUD + history, users, audit, sessions, profile, chat, inquiries) on the D1/RBAC Worker; legacy `admin.html` redirects to `/admin/`.                               |
| 2026-12-22 | **Chin-Chao assistant** — client-side Qwen3.5-0.8B in a dedicated Web Worker (WebGPU, q4, HF Hub weights, download progress, 30s/90s stall watchdog, server AI fallback, manual selector), `[GO:]` whitelisted in-page navigation, package catalog in `src/data/packages.ts`.                                                 |
| 2026-12-22 | **Staff app Stage 1+2** — team chat (D1 threads/messages, department + CEO guidance), inquiry inbox with email replies, staff-only PWA (manifest + SW scoped to `/admin/`), and 1:1 audio/video calls (media-verified with Playwright fake devices; TURN configured).                                                         |
| 2026-12-22 | **Edge security & production deploy** — RBAC audit (Cf-Access header spoofing closed), Bot Fight Mode enabled, 20 req/10 s rate limit on `/admin/*` + `/api/admin/auth/*`, edge CSP synced with `_headers`; Worker + Pages deployed and verified live.                                                                        |

| 2026-12-22 | **Group calls verified** – 3-participant mesh test passes (all remote video tiles streaming). Fixed: answer route mismatch (404), duplicate peer offers from join-time initiation, and ICE candidates dropped before the remote description. Stale rooms auto-reset after 10 idle minutes. |

| 2026-12-22 | **Daily analytics email report** – cron `0 13 * * *` (21:00 MYT). Queries the GraphQL Analytics API (24h vs prior 24h + 7-day baseline, top pages/referrers/countries, RUM Core Web Vitals), builds callouts (≥20% change, slow LCP/TTFB), renders HTML + plain text and sends via `env.EMAIL` (Resend fallback). Manual dry-run: `POST /api/admin/analytics/report` `{ "send": false }` (admin+). Needs `CF_ANALYTICS_TOKEN` to go live. |

| 2026-12-22 | **Analytics queries validated against the live GraphQL API** – traffic windows (24h vs prior 24h + 7-day baseline), top pages, top countries and RUM page loads all return real data. Free-plan constraints found and handled: `httpRequests1hGroups` is capped at a 3-day range (the 7-day baseline now uses `httpRequests1dGroups` with date filters), referrer dimensions are plan-locked (queried separately so they can't break the report), and Core Web Vitals field names vary by API version (best-effort query; the email shows "غير متاحة" when absent). Worker redeployed. |

| 2026-12-22 | **Analytics email refined for real visitors** – RUM page loads/visits are the headline (with prior-24h % and drop/spike callouts), edge requests/page views demoted to a secondary line; Top Pages now hides admin/api routes, assets, robots/sitemap/favicon as well as RSC/rum noise; countries come from RUM (`countryName`) with a requests-labelled fallback; added fastest-growing page, "Suggested focus" when /ecommerce//ventures//group/ dominate, and a 24h Business Activity row (staff messages + calls from D1, new inquiries + paid orders from KV). Dry run verified; Worker redeployed (`fbd44e5e…`). |
| 2026-12-22 | **Analytics report sent in production** – the first real email was delivered to group@northstars.my via the dry-run/admin endpoint (scoped `CF_ANALYTICS_TOKEN` stored as a Worker secret). |

| 2026-12-22 | **Analytics email redesigned** – colourful, readable layout: KPI cards (real page loads with a green/red delta badge, real visits, edge requests), a muted secondary line (edge page views, 7-day avg, web vitals), colour-coded callout boxes, top-pages bar chart, country rows with flag emoji, and a 4-card business-activity strip. Table-based with inline styles for email-client compatibility; the plain-text fallback is unchanged. Worker redeployed (`47bfffc9…`). |

---

## 🔴 Blocked / Scheduled (owner input or manual action needed)

| Item                                            | Status / Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Analytics email report                          | **Done 2026-12-22** – a scoped read-only token (`northstars-analytics-readonly`) was created and stored as `CF_ANALYTICS_TOKEN`; the dry run and the real send were both verified in production and the report was **delivered to group@northstars.my**. Core Web Vitals remain best-effort (field names unavailable in this API version); top pages now hide RSC/rum noise.                                                                                                        |
| Stripe TEST-mode verification                   | Only a **live** Stripe key is present (`C:\...\stripe.key`, `rk_live_...`). No TEST key (`sk_test_...`) available yet — owner said they may provide one later; when received, record it and run test-mode verification.                                                                                                                                                                                                                                                             |
| Stripe LIVE manual verification (RM 10 product) | **Scheduled manual test:** buy the `malaysia-6:full` RM 10 product (`buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p`) to confirm payment succeeds and funds reach the bank. Record result here once done. Owner to perform or approve.                                                                                                                                                                                                                                                      |
| Stripe SANDBOX testing (no real money)          | Sandbox Payment Link available per `agent.md`: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200` ("Tour Package" RM 4,500 in Stripe sandbox). Test card: `4242 4242 4242 4242`, any future expiry, any CVC. No test API key stored — manual browser test only.                                                                                                                                                                                                                  |
| Affiliate IDs (Booking.com / Klook / Agoda)     | **Skipped for now.** Travel-guide keeps exact legacy affiliate URLs (no `aid`/`cid` params). Revisit when accounts are active.                                                                                                                                                                                                                                                                                                                                                      |
| Cloudflare Zero Trust Access                    | **Declined for /admin/** (owner decision 2026-12-22): the admin stays **OTP-only**, no Access application will be created. (Verified via API: team domain `autumn-moon-7948.cloudflareaccess.com` and a `super_admin` group exist, but no app.) The Worker ignores `Cf-Access-*` headers unless a signed JWT validates. IP allowlisting was also declined – RBAC is the control.                                                                                                    |
| Cloudflare Web Analytics                        | **Done 2026-12-22** – zone-linked RUM site with automatic installation (beacon injected at the edge, no token needed). The duplicate manual RUM site was deleted and the manual beacon removed from the root layout to prevent double-counting.                                                                                                                                                                                                                                     |
| Cloudflare Email binding (`send_email`)         | **Partially done (free plan).** `group@northstars.my` added as destination (verification email sent – owner must click it) and `[[send_email]]` is deployed (`env.EMAIL`). Email Routing stays **disabled** because MX points at Zoho; enabling it would take over inbound mail. Resend remains the fallback.                                                                                                                                                                       |
| Cloudflare Realtime TURN                        | **Done 2026-12-22** – TURN key `cc3e59652c003a37740e628edfe59728` created via API, mint URL validated, `TURN_KEY_ID` + `TURN_KEY_API_TOKEN` stored as Worker secrets. `/api/admin/rtc/ice` serves TURN + STUN.                                                                                                                                                                                                                                                                      |
| NorthStarsApp – group calls                     | **Done (verified 2026-12-22).** 3-participant mesh test passes: every participant receives both remote video tiles with real frames. Root causes fixed: the answer was PUT to a non-existent route (404), join-time offers created duplicate peer pairs, and ICE candidates arriving before the remote description were silently dropped (now queued and flushed). Stale rooms are reset after 10 idle minutes. Cap 6, real-device testing on the office network still recommended. |
| Cloudflare Cache Rules                          | **Deployed via \_headers.** Static assets cached 1yr, public pages 1hr, admin pages no-cache.                                                                                                                                                                                                                                                                                                                                                                                       |
