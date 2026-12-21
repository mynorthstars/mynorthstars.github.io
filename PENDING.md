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

| Date | Item |
| --- | --- |
| 2026-12-21 | Email sending live: domain verified on Resend; reports + every inquiry reach all 9 recipients from reports@northstars.my (tested end-to-end) |
| 2026-12-21 | Cron trigger `0 13 * * *` (21:00 MYT) configured via API |
| 2026-12-21 | Funnel tracking + daily reports + admin reports table |
| 2026-12-21 | Admin token moved out of the public repo into KV |
| 2026-12-20 | 12 live Stripe Payment Links for entry packages + deposits |
| 2026-12-20 | Extra services section (16 services, 6 bookable online) |
| 2026-12-20 | New logo, visitor counter, quote lead form, add-ons, i18n completeness |
| 2026-12-21 | **Travel-guide EN/MS translations fixed** — 24 Arabic source strings added to `packages/i18n/dictionaries/en.json` + `ms.json` (keys kept in sync); e2e translations suite 17/17 passing |
| 2026-12-21 | **Admin dashboard noindex** — `admin.html` given `robots noindex, nofollow` per security assessment (retained; not ported to Next.js) |
| 2026-12-21 | **Cloudflare Pages deployment** — Next.js static export deployed to `northstars-my.pages.dev` (153 files). Legacy URL 301 redirects added via `next.config.js`. All 11 routes return 200 on `northstars.my`. Worker API (`/api/*`) intact through the custom domain. |
| 2026-12-21 | **Custom domain cutover** — `northstars.my` attached to Pages project, verified active. DNS A records replaced with CNAME → `northstars-my.pages.dev` (proxied). Zoho MX/TXT records untouched. Worker route `northstars.my/api/*` preserved. Rollback-safe: GitHub Pages on `main` still intact. |
| 2026-12-22 | **Security hardening — rate limiting** — Worker API (`workers/api/src/worker.mjs`) now rate-limits write endpoints per IP via KV (`/api/lead`, `/api/checkout`, `/api/visit`, `/api/track`, `/api/event/`, `/api/stripe-webhook`). |
| 2026-12-22 | **Security hardening — CSRF origin check** — Worker rejects state-changing requests from origins other than `https://northstars.my`. |
| 2026-12-22 | **Security hardening — webhook amount verification** — `/api/stripe-webhook` verifies charged amount >= catalogue base price before recording as paid. |
| 2026-12-22 | **Security hardening — CSP + security headers** — `apps/web/public/_headers` now sets Content-Security-Policy; Referrer-Policy, X-Content-Type-Options, Permissions-Policy confirmed live on `northstars.my`. |
| 2026-12-22 | **Security hardening — admin token removed** — `admin-token.local.txt` and `admin-token.preview.local.txt` deleted from local disk. Token lives only in Cloudflare KV `config:admin_token`. |
| 2026-12-22 | **Security hardening — dynamic checkout URL** — `success_url` now points to `/booking-confirmed/` (not legacy `.html`). |
| 2026-12-22 | **Enterprise — JSON-LD structured data** — TravelAgency/Store/Organization schema on all pages. |
| 2026-12-22 | **Enterprise — dynamic copyright** — Footer year auto-generates via `new Date().getFullYear()`. |
| 2026-12-22 | **Enterprise — sitemap.xml + robots.txt** — All 24 localized URLs in sitemap; robots.txt references sitemap. |
| 2026-12-22 | **Enterprise — order total tracking** — `orderRecord` now stores both `amount` (deposit/full due) and `total` (full package price). |
| 2026-12-22 | **Enterprise — error beacon** — Frontend sends unhandled JS errors to `/api/event/js_error`. |
| 2026-12-22 | **Enterprise — Dependabot** — `.github/dependabot.yml` for weekly pnpm dependency updates. |
| 2026-12-22 | **Production cutover to Cloudflare Pages** — Next.js static export deployed to production on `northstars.my`. Custom domain active and verified. All 18 routes return 200. Legacy URL 301 redirects working. Worker API (`/api/*`) intact. Zoho MX/TXT records untouched. Rollback-safe: GitHub Pages on `main` still intact. |
| 2026-12-22 | **Live hydration bug fixed** — root layouts rendered a manual `<head>`; React hydration wiped the server-rendered head (no CSS, empty title, React #418). Head removed from `root-document.tsx`; admin layout now reuses the same fonts + global CSS (was unstyled and loading Google Fonts externally). |
| 2026-12-22 | **CSP fixed at the edge** — the Cloudflare Transform Rule CSP is now in sync with `_headers` (`font-src 'self'`, `style-src 'unsafe-inline'`, analytics/Turnstile/Stripe sources). Self-hosted fonts load again. |
| 2026-12-22 | **Email obfuscation disabled** (Scrape Shield) — Cloudflare's runtime email decoder rewrote text nodes and broke React hydration on `/ventures/`. |
| 2026-12-22 | **Favicon 404 fixed** — `favicon.ico` (public) + `icon.svg` (app) added; `metadataBase` set so canonical/hreflang are absolute URLs. |
| 2026-12-22 | **Missing Arabic travel-guide page restored** (`/travel-guide/` was in sitemap + redirects but had no route); sitemap cleaned of noindex booking-confirmed URLs. |
| 2026-12-22 | **Admin login hardened** — Turnstile widget only renders when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set (was throwing with an invalid placeholder key). |
| 2026-12-22 | **EN/MS translation gap fixed** — catalogue description typo (`مفصل` → `مفصلة`) restored the dictionary lookup; e2e translations 34/34. |
| 2026-12-22 | **Worker test harness updated for ESM worker** — 12/12 worker tests pass again. |

---

## 🔴 Blocked / Scheduled (owner input or manual action needed)

| Item | Status / Notes |
|------|----------------|
| Stripe TEST-mode verification | Only a **live** Stripe key is present (`C:\...\stripe.key`, `rk_live_...`). No TEST key (`sk_test_...`) available yet — owner said they may provide one later; when received, record it and run test-mode verification. |
| Stripe LIVE manual verification (RM 10 product) | **Scheduled manual test:** buy the `malaysia-6:full` RM 10 product (`buy.stripe.com/cNicN7eDf43H5O0gqQcjS0p`) to confirm payment succeeds and funds reach the bank. Record result here once done. Owner to perform or approve. |
| Stripe SANDBOX testing (no real money) | Sandbox Payment Link available per `agent.md`: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200` ("Tour Package" RM 4,500 in Stripe sandbox). Test card: `4242 4242 4242 4242`, any future expiry, any CVC. No test API key stored — manual browser test only. |
| Affiliate IDs (Booking.com / Klook / Agoda) | **Skipped for now.** Travel-guide keeps exact legacy affiliate URLs (no `aid`/`cid` params). Revisit when accounts are active. |
| Cloudflare Zero Trust Access | **Code deployed.** Requires dashboard activation: 1) Enable Zero Trust at dash.cloudflare.com → Access → 'Enable Access'. 2) Create Access Application for northstars.my/admin/*. 3) Create Access Groups (super_admin, admin, staff). 4) Add policies. 5) Set TURNSTILE_SECRET_KEY, NEXT_PUBLIC_TURNSTILE_SITE_KEY, NEXT_PUBLIC_CF_ACCESS_LOGIN_URL as secrets/env vars. |
| Cloudflare Web Analytics | **Code deployed.** Beacon script in root layout. Set NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN env var or enable in dashboard. |
| Cloudflare Cache Rules | **Deployed via _headers.** Static assets cached 1yr, public pages 1hr, admin pages no-cache. |
