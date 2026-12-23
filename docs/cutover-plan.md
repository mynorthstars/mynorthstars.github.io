# Production Cutover Plan – northstars.my

Status: **executed.** Production cutover completed on 2026-12-22. Next.js static export is live on Cloudflare Pages at northstars.my. The legacy static site and the GitHub Pages rollback were retired on 2026-12-23. This document is kept as the migration record; see `README.md` and `agent.md` for the current state.

## 1. Current production architecture

- **Hosting:** GitHub Pages from `main` of `mynorthstars/mynorthstars.github.io` (static HTML, CNAME `northstars.my`).
- **Edge:** Cloudflare DNS/proxy for the zone, HSTS + security headers via a Transform Rule.
- **API:** Cloudflare Worker `northstar-api` on route `northstars.my/api/*`, KV `northstar-orders`, cron `0 13 * * *`.
- **Payments:** Stripe (Malaysia, MYR) – fixed Payment Links + dynamic `/api/checkout`; webhook → Worker.
- **Email:** Zoho Mail (MX/SPF/DKIM/DMARC `p=none`).

## 2. Legacy booking dependencies that must keep working

- Stripe return URL `https://northstars.my/booking-confirmed.html?session_id=…` (configured in Stripe; **not changed**).
- Stripe webhook endpoint `https://northstars.my/api/stripe-webhook` (Worker route unchanged).
- Payment Links `buy.stripe.com/…` (public URLs, unchanged).
- KV order data (`order:<ref>`, `session:<id>`) – untouched by hosting changes.
- Admin dashboard `admin.html` (token-gated by the Worker).

## 3. New Next.js architecture

- `apps/web` – Next App Router, static export (`out/`), locales ar (root) · /en/ · /ms/.
- `workers/api` – the same Worker source, now versioned with `wrangler.toml`.
- Preview: `https://northstars-preview.northstars-my.workers.dev` (isolated Worker; no production route).
- Preview API: `https://northstar-api-preview.northstars-my.workers.dev` (separate KV, no route).

## 4. Environment variables

- Web: `NEXT_PUBLIC_API_BASE_URL` (empty = same origin `/api`). No secrets in the web build.
- Worker: `STRIPE_WEBHOOK_SECRET`, `ADMIN_TOKEN`, `STRIPE_KEY` (+ optional WhatsApp/CallMeBot/Resend keys) – set as Worker secrets, never in the repo.
- `ALLOWED_ORIGIN` – production default `https://northstars.my`.

## 5. Worker compatibility

- Source unchanged except the CORS origin setting (production default preserved).
- `compatibility_date` in `wrangler.toml` **must be matched to the deployed Worker** before any deploy.
- The Worker does not move as part of the cutover; only the web origin changes.

## 6. Stripe configuration (owner action, not now)

- Keep the existing return URL working (`/booking-confirmed.html` → `/booking-confirmed/` redirect is already prepared).
- Optionally later: update the Payment Link / Checkout success URL to `/booking-confirmed/` directly.
- Webhook endpoint stays `https://northstars.my/api/stripe-webhook`.
- No Stripe change is required for the cutover.

## 7. DNS and hosting changes

1. Create/keep the Cloudflare preview project and verify the new build on it.
2. Attach `northstars.my` (and `www`) as a custom domain to the Cloudflare deployment – this replaces the GitHub Pages origin records.
3. Keep the Worker route `northstars.my/api/*` exactly as it is.
4. Keep Zoho email records untouched.
5. Keep SSL/TLS Full (strict) and the Transform Rule headers (or move them to `_headers`, already prepared).

## 8. Redirect requirements (already in `apps/web/public/_redirects`)

`/products.html` → `/ecommerce/` · `/partnership.html` → `/ventures/` · `/group.html` → `/group/` · `/booking-confirmed.html` → `/booking-confirmed/` · `/privacy.html` → `/privacy/` · `/terms.html` → `/terms/`.

## 9. Legal page availability

`/privacy/`, `/terms/` (+ `/en/`, `/ms/`) are migrated with the legacy text preserved. The text should be reviewed by the owner/lawyer before publishing as the canonical versions.

## 10. Rollback procedure

1. Re-attach `northstars.my` to GitHub Pages (or restore the previous DNS records) – the legacy site is still intact on `main`.
2. The Worker and KV data are unaffected.
3. Keep the previous Cloudflare deployment for a quick roll-forward.

## 11. Data integrity checks before/after

- `GET /api/order/<known-ref>` returns the same data before and after.
- Admin dashboard lists orders/leads.
- A test webhook (preview only) still records orders.
- Stripe dashboard shows the endpoint healthy.

## 12. Post-deployment smoke tests

- `/`, `/ecommerce/`, `/ventures/`, `/group/`, `/privacy/`, `/terms/` in AR, EN and MS.
- Tabs switch businesses; language switch keeps the page.
- Booking wizard in all languages → Stripe link with reference.
- `/booking-confirmed.html?session_id=…` redirects and verifies.
- `/api/stats`, `/api/visitors` respond.
- 404 page, redirects, headers (HSTS, X-Content-Type-Options…).

## 13. Deployment sequence (future)

1. Push `migration/nextjs`, CI green (owner).
2. Owner approves Stripe test-mode verification.
3. Deploy the build to the Cloudflare preview and sign off on it.
4. Owner approves the cutover window.
5. Switch the custom domain; run the smoke tests.
6. Keep GitHub Pages intact for the rollback window (e.g. 2 weeks).
7. Afterwards: update `agent.md` and retire the legacy pages.

## 14. Required approvals / credentials

| Step | Needs |
| --- | --- |
| Stripe test-mode verification | Stripe TEST key from the owner |
| Worker deploy (if ever changed) | Cloudflare credentials + verified compatibility date |
| Custom-domain cutover | Owner approval + Cloudflare access |
| Legal text publication | Owner/lawyer review |
