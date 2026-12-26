# Alyafie Group System Audit – Issues, Bugs, Gaps & Vulnerabilities

> **Historical record.** Several findings below have since been fixed (see
> `PENDING.md`). The legacy static site is retired. Current state: `README.md`,
> `agent.md`, `docs/access-control.md`.

**Date:** 2026-12-22  
**Scope:** `migration/nextjs` branch (Next.js + Worker API + Cloudflare Pages)  
**Auditor:** AI migration assistant  
**Status:** Draft – for owner review

---

## Executive Summary

| Metric | Value |
|--------|-------|
| Critical issues | 4 |
| High issues | 6 |
| Medium issues | 7 |
| Low issues | 5 |
| **Enterprise-readiness estimate** | **~55%** |

The system is functionally complete and well-tested for the core travel-booking flow (wizard, Stripe payment links, webhook verification, i18n, static export). However, it is **not yet enterprise-grade**. Enterprise-grade requires production-grade security controls (rate limiting, CSP, CSRF, secret rotation), observability (error monitoring, alerting, health checks), reliability (retries, circuit breakers, idempotency guarantees), and operational maturity (CI/CD gating, automated rollback, incident response). None of these are fully in place today.

---

## 1. Critical Issues (Must fix before production reliance)

### C1. No TEST-mode Stripe key – live key cannot be safely tested

**Finding:** Only a **live** Stripe secret key (`rk_live_...`) exists in `C:\...\Temp\opencode\stripe.key`. There is no TEST key (`sk_test_...`). This means:
- Test-mode payment verification (handoff item #2) cannot run safely.
- A manual RM 10 product purchase on the live key is the only way to verify end-to-end payment, which creates a real charge.
- If the test purchase fails or the webhook does not record the order, there is no safe sandbox to debug in.

**Impact:** Cannot verify payment flow without spending real money and risking real fund movement.

**Owner action needed:** Provide a Stripe TEST secret key + test webhook secret, OR approve the manual RM 10 live purchase test.

### C2. No rate limiting on any Worker API endpoint

**Finding:** The Worker (`workers/api/src/worker.mjs`) exposes `/api/lead`, `/api/checkout`, `/api/track`, `/api/visit`, `/api/event/:name`, and `/api/order/*` with **no rate limiting**. An attacker could:
- Flood `/api/lead` with fake quote submissions (KV write exhaustion, email spam via Resend).
- Flood `/api/checkout` to create excessive Stripe Checkout Sessions (Stripe API cost + noise).
- Flood `/api/visit` / `/api/track` to corrupt analytics counters.

**Impact:** KV storage exhaustion, Stripe API bill inflation, analytics data corruption, potential denial of service.

**Fix:** Add per-IP (via `request.cf.country` or a hash of `request.headers.get('cf-connecting-ip')`) rate limits in the Worker, e.g. max 10 requests/minute per IP for write endpoints.

### C3. Admin token stored in plaintext on local disk

**Finding:** `admin-token.local.txt` contains the admin token in plaintext. It is gitignored but present on the operator's machine at `C:\Users\fucha\Desktop\Maryam\NorthStars_Website\admin-token.local.txt`. If the machine is compromised, the admin dashboard is fully exposed.

**Impact:** Full access to all orders, leads, and reports if the token file is stolen.

**Fix:** Rotate the admin token, store it only in Cloudflare KV (`config:admin_token`) and Workers secrets (`ADMIN_TOKEN`), delete the local file, and consider Cloudflare Access for the admin route.

### C4. Stripe webhook does not verify order amount against expected price

**Finding:** `/api/stripe-webhook` records any `checkout.session.completed` event as paid without cross-checking `amount_total` against the catalogue price for the `client_reference_id` / `metadata[package_id]`. A manipulated Stripe session (or a test-mode key used against the live endpoint) could record a $0 order as "paid".

**Impact:** Fake "paid" orders in KV, admin dashboard shows false revenue, customer receives service without paying.

**Fix:** In the webhook handler, look up the expected amount from `config:price_map` (KV) using `metadata[package_id]` and verify `session.amount_total` matches (within tolerance for seasonal multipliers / addons). Reject mismatches.

---

## 2. High Issues (Should fix before scale)

### H1. No CSRF protection on form submissions

**Finding:** The quote form (`/api/lead`), booking wizard (`/api/checkout`), and visit/track endpoints accept POST requests with no CSRF token or `SameSite` cookie enforcement. Since these are cookie-less (API called via `fetch` from the same origin), a malicious site could potentially trigger cross-origin requests if CORS is misconfigured.

**Impact:** Cross-site request forgery on lead capture and checkout initiation.

**Fix:** Add `SameSite=Strict` to any session cookies (if introduced), verify `Origin` / `Referer` headers on state-changing endpoints, or add a CSRF token tied to the user session.

### H2. No error monitoring or alerting

**Finding:** There is no Sentry, Logtail, or equivalent client-side error boundary. Worker errors are not forwarded to any alerting channel. The daily report emails on Resend but there is no alert if the Worker crashes, if Stripe webhooks fail, or if the Pages deployment is down.

**Impact:** Production incidents go unnoticed until a customer complains.

**Fix:** Add Sentry (free tier) to the Next.js app; add Worker tail logs or a simple error beacon to email on 5xx responses; set up Cloudflare Workers alerts.

### H3. Client-side `client_reference_id` generation in BuyButton

**Finding:** `apps/web/src/experiences/buy-button.tsx` generates `client_reference_id` in the browser (`Date.now() + Math.random()`) and appends it to the Stripe Payment Link URL. A technically savvy user could forge or reuse a reference ID.

**Impact:** Order reconciliation in the admin dashboard could be confused by duplicate or forged reference IDs.

**Fix:** Generate the reference server-side (e.g. in `/api/checkout` for dynamic sessions) or accept that `client_reference_id` is advisory only (the source of truth is the webhook record). Add a uniqueness check in the webhook: if `session:<id>` already exists, skip.

### H4. No automatic stock/inventory management

**Finding:** Per `PENDING.md` item #11, Stripe Payment Links do not decrement stock. The ecommerce store (soya milk, RM 3/6/12) and travel packages have no inventory tracking. Overselling is possible if stock is limited.

**Impact:** Selling more units than available, customer dissatisfaction.

**Fix:** Implement KV-based stock counters (`stock:<product-id>`) decremented on `checkout.session.completed` webhook; show "نفد المخزون" (out of stock) when zero.

### H5. Dynamic checkout `success_url` hardcodes legacy URL

**Finding:** `workers/api/src/worker.mjs` line 267 hardcodes `https://northstars.my/booking-confirmed.html?session_id={CHECKOUT_SESSION_ID}`. After cutover, this legacy URL 301-redirects to `/booking-confirmed/`, which works, but it is an unnecessary hop and ties the Worker to the old URL structure.

**Impact:** Minor; works due to the redirect, but fragile if the redirect is ever removed.

**Fix:** Update `success_url` to `https://northstars.my/booking-confirmed/?session_id={CHECKOUT_SESSION_ID}`.

### H6. No CSP beyond basic headers

**Finding:** `apps/web/public/_headers` sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` but **no Content-Security-Policy**. The site loads Google Fonts, unpkg Lucide, Stripe links, and WhatsApp – an unrestricted CSP allows inline scripts and unauthorized origins.

**Impact:** XSS and data exfiltration via injected resources.

**Fix:** Add a `Content-Security-Policy` header via Cloudflare Transform Rule or Pages `_headers`, allowing only `self`, `https://fonts.googleapis.com`, `https://fonts.gstatic.com`, `https://unpkg.com`, `https://buy.stripe.com`, `https://wa.me`, and `https://api.stripe.com`.

---

## 3. Medium Issues (Improve before enterprise rollout)

### M1. No automated dependency scanning

**Finding:** `agent.md` mentions Dependabot as a standard, but there is no `dependabot.yml` in `.github/`. The repo uses pnpm with many transitive dependencies (Next.js 16, React 19, Tailwind v4, wrangler, etc.) with no automated vulnerability alerts.

**Impact:** Vulnerable dependencies could be introduced without detection.

**Fix:** Add `.github/dependabot.yml` for pnpm/GitHub Actions.

### M2. No Lighthouse CI or performance budgets

**Finding:** No Lighthouse CI in `.github/workflows/ci.yml`. The static export is fast, but there is no gate against performance regressions (LCP, CLS, TBT).

**Impact:** Performance regressions ship silently.

**Fix:** Add Lighthouse CI to the CI workflow.

### M3. No accessibility (axe) automated tests

**Finding:** `@axe-core/playwright` is installed but not used in any test file. The site is Arabic-first (RTL) with complex i18n – accessibility regressions are likely.

**Impact:** Accessibility barriers for users with disabilities.

**Fix:** Add axe-core checks to the Playwright suite, at least on the home page and booking wizard in all 3 locales.

### M4. No Worker API contract test against production

**Finding:** `workers/api/test/worker.test.mjs` runs with `node --test` locally but there is no CI job that deploys the Worker to preview and runs contract tests against it.

**Impact:** Worker API drift between local and production.

**Fix:** Add a CI job that runs `wrangler deploy --dry-run` or deploys to preview and hits `/api/stats`, `/api/visitors`, etc.

### M5. No monitoring/alerting for the daily cron report

**Finding:** The cron trigger `0 13 * * *` (21:00 MYT) is configured but there is no alert if it fails. `PENDING.md` item #8 asks the AI to manually check after 21:00 MYT.

**Impact:** Reports stop generating with no notice.

**Fix:** Add Cloudflare Workers triggers alerting or a simple health-check cron that verifies today's report exists in KV.

### M6. `admin.html` is still a legacy static file

**Finding:** The admin dashboard (`admin.html`) is not ported to Next.js. It is a separate static HTML file with its own token logic, not covered by the Next.js test suite or typecheck.

**Impact:** Security surface outside the main codebase; no type safety; no i18n integration beyond hardcoded AR/EN toggle.

**Fix:** Port to Next.js behind `/admin/` with Cloudflare Access, typed API client, and `noindex` (already added).

### M7. No sitemap.xml / robots.txt auto-generation for Next.js routes

**Finding:** `sitemap.xml` and `robots.txt` are static files at the repo root listing only legacy URLs. The Next.js `/en/` and `/ms/` routes are not included, so search engines may not index them properly.

**Impact:** SEO regression for EN/MS locales.

**Fix:** Generate `sitemap.xml` and `robots.txt` in the Next.js build output (or via a Pages Function) including all localized routes.

### M8. Copyright year hardcoded as 2026

**Finding:** Dictionaries contain `© 2026 Northstar Travel.` hardcoded. It will be stale in 2027.

**Impact:** Cosmetic, but looks unmaintained.

**Fix:** Use `new Date().getFullYear()` in the footer component or a build-time variable.

---

## 4. Low Issues (Polish / nice-to-have)

### L1. Stripe key stored in a temp folder

**Finding:** `C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` is a temporary location. If the temp folder is cleared, the key is lost; if another process scans temp folders, it could be exposed.

**Fix:** Move to Windows Credential Manager or a proper secrets manager.

### L2. No build-time environment validation

**Finding:** `NEXT_PUBLIC_API_BASE_URL` and Worker secrets are not validated at build time. A misconfigured env var fails silently at runtime.

**Fix:** Add a build-time check (`next.config.js` or a `.env.example` with validation).

### L3. Tailwind v4 + Turbopack is experimental

**Finding:** The handoff notes flag Tailwind v4 class detection via `@import 'tailwindcss' source(...)` and the Windows RSC segment bug (`scripts/fix-rsc-segments.mjs`). These are upstream Next.js issues.

**Impact:** Build may break on future Next.js updates; Windows-specific workaround needed.

**Fix:** Pin Next.js version; monitor upstream fixes; consider dropping the RSC segment fix if it becomes a no-op.

### L4. No structured data (JSON-LD) on Next.js pages

**Finding:** The legacy site had JSON-LD (`TravelAgency`). The Next.js `pageMetadata()` does not generate JSON-LD.

**Impact:** Reduced rich-snippet presence in search results.

**Fix:** Add JSON-LD to `pageMetadata` or a client-side component.

### L5. `orderRecord` amount is `amountDue` (deposit or full), not the final charge

**Finding:** `orderRecord()` in `wizard.ts` stores `payment.amountDue` which may be the deposit (20%) rather than the full package price. The admin dashboard shows the deposit amount as the "order amount".

**Impact:** Admin revenue figures understate actual bookings for deposit-based packages.

**Fix:** Store both `amountDue` and `total` in the order record; display total in admin.

---

## 5. What Is Working Well (Strengths)

| Area | Status |
|------|--------|
| i18n (AR/EN/MS) | Dictionaries in sync (parity test), all 3 locales render correctly, RTL/LTR handled |
| Booking wizard logic | Pure functions in `travel-core`, legacy regression tests pass (110/110) |
| Stripe Payment Links | All 12+ links verified active via Stripe API (read-only) |
| Webhook verification | HMAC-SHA256 timing-safe comparison, idempotent by KV key |
| Static export | 25/25 pages generate, RSC segment fix applied |
| E2E tests | 17/17 translation tests pass on the deployed build |
| Custom domain | `northstars.my` active on Cloudflare Pages, all 11 routes return 200 |
| Worker API | `/api/*` intact through custom domain, CORS locked to production origin |
| Redirects | All 7 legacy URL 301 redirects working |
| Security headers | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` set |
| Email | Resend domain verified, reports + leads reach 9 recipients |

---

## 6. Enterprise-Readiness Estimate: ~55%

### Breakdown by domain

| Domain | Score | Notes |
|--------|-------|-------|
| Functionality (booking, payments, i18n) | 85% | Core flow works, tested |
| Security | 40% | No rate limiting, no CSP, no CSRF, token on disk |
| Observability | 20% | No error monitoring, no alerting, manual cron checks |
| Reliability | 45% | Idempotent webhook, static hosting, but no retries/circuit breakers |
| Testing | 70% | Unit + e2e good, but no contract/load/accessibility testing |
| Operations | 30% | Manual deploy via wrangler, no auto-rollback, no Dependabot, no Lighthouse CI |
| Compliance | 35% | No PDPA/GDPR notices beyond privacy page, no accessibility automation, no audit logs |

### What is needed to reach 85%+ (enterprise-grade)

1. **Security:** Add rate limiting, CSP header, CSRF protection, rotate admin token to KV-only, add amount verification to webhook.
2. **Observability:** Add Sentry (frontend) + Worker error alerting, cron failure alerting.
3. **Reliability:** Add idempotency keys, retry logic for Resend/Stripe calls, stock management.
4. **Operations:** Add Dependabot, Lighthouse CI, axe accessibility tests, automated Worker contract tests, CI-gated deploys.
5. **Compliance:** Add PDPA cookie/banner, audit log for admin actions, auto-generated sitemap.

---

## 7. Immediate Next Steps (Priority Order)

1. **Owner:** Provide Stripe TEST key (or approve manual RM 10 live purchase) – unblocks test-mode verification.
2. **Fix:** Add rate limiting to Worker write endpoints (`/api/lead`, `/api/checkout`, `/api/visit`, `/api/track`).
3. **Fix:** Rotate admin token; delete `admin-token.local.txt`; store only in KV/Workers secrets.
4. **Fix:** Add amount verification to `/api/stripe-webhook`.
5. **Fix:** Add Content-Security-Policy header.
6. **Fix:** Add Sentry + Worker error alerting.
7. **Owner:** Approve production cutover (already done for infrastructure; manual Stripe test pending).

---

**Bottom line:** The migration is technically sound and the site is live on `northstars.my` via Cloudflare Pages. It is **not yet enterprise-grade** due to security, observability, and operational gaps listed above. With the critical fixes (C1–C4) and high-priority fixes (H1–H6), it can reach ~80% readiness.
