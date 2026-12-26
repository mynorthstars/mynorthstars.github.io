# Enterprise-readiness audit — 2026-12-26

Full-system audit of the website (`apps/web`), API Worker (`workers/api`),
shared packages (`packages/`) and delivery pipeline (`.github`, scripts,
tests). Every finding marked **fixed** has a regression test or an automated
gate unless noted.

## Summary

| Area | State before | State after |
|------|--------------|-------------|
| Desktop e2e suite | **15 failing** (a11y, translations, stale specs) | 102 passed, 1 skipped |
| Worker request hardening | No body cap, no auth rate limits, no outbound timeouts | All added + tests |
| API response headers | No baseline security headers, no `Vary: Origin` | All JSON responses hardened |
| Nightly cron robustness | One report error aborted analytics + retention | Isolated per task + alerting |
| CI gates | lint, typecheck, unit, worker, build | + format check, + desktop e2e |
| Release hygiene | no disclosure policy, actions not updated | `SECURITY.md`, Dependabot for Actions |
| Public i18n | Arabic fallback leaked on `/en`, `/ms` | All tested routes clean |

## Findings fixed

### Security — Worker API (`workers/api/src/worker.mjs`)

| # | Finding | Fix |
|---|---------|-----|
| S1 | JSON responses had no baseline security headers; CORS echoes the request origin without `Vary: Origin`, so a shared cache could replay one origin's CORS headers to another. | `JSON_BASE_HEADERS` (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`) are defaults for every `json()` response (public cacheable routes override `Cache-Control` explicitly). `cors()` now sends `Vary: Origin`. |
| S2 | No request-size limit on JSON/form bodies — a huge payload was buffered before parsing. | `MAX_REQUEST_BYTES` (1 MiB): `Content-Length` over the cap is rejected with `413 payload_too_large`; `readBody()` also caps chunked bodies. |
| S3 | Customer auth/profile write routes had no per-IP rate limit (only per-email login lockout). | Added buckets for `/api/auth/login`, `/api/auth/register`, `/api/auth/recover`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/profile`, plus admin refresh/backfill/report endpoints. |
| S4 | Password inputs were unbounded (PBKDF2 work) and customer emails were validated with a bare `includes('@')`. | `validCustomerEmail()` (format + 254-char cap) and `customerPasswordError()` (8–200 chars) applied to register, login, recover, reset-password and profile password change. |
| S5 | Outbound calls to Stripe, Resend, Turnstile, GraphQL, WhatsApp, Turn and deploy hooks had no timeout — a hung upstream pinned the invocation. | `fetchT()` (`AbortSignal.timeout`, 10 s) replaces all 24 external `fetch` calls. |
| S6 | `scheduled()` awaited the daily report outside any try/catch: a report failure skipped the analytics email and every housekeeping/retention task. | Daily report is isolated with `try/catch` + `opsAlert('Daily report failed')`; the remaining job continues. |
| S7 | Schema-init failures were swallowed silently (`ensureSchemaOnce`), leaving D1 routes returning 400 with no trace. | Errors are now logged once per isolate via `console.error`. |

### Public site

| # | Finding | Fix |
|---|---------|-----|
| W1 | CSP lacked `frame-ancestors`; no HSTS/COOP header on Pages. | `frame-ancestors 'none'`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy: same-origin-allow-popups` added to `apps/web/public/_headers`. |
| W2 | `/en/` and `/ms/` rendered Arabic fallback: footer name spelling mismatch, terms paragraph, MM2H table cells not passed through `t()`, SST note, profile-form strings, cart/newsletter errors. | 52 EN + 52 MS dictionary entries added; MM2H row cells wrapped in `t()`; footer spelling aligned with the dictionary. |
| W3 | `/ventures/` had a serious axe violation: `<dt>`/`<dd>` nested inside non-allowed wrappers in the add-ons `<dl>`. | Add-ons list restructured to valid `<dl>` groups (`dt`/`dd` pairs in a row-grid group). |
| W4 | `quote-form.tsx` had a leftover non-Arabic word in an error message (`comunque`) plus untranslated password-change strings. | Message corrected (`على أي حال`) and translated in EN/MS. |
| W5 | Admin create/edit forms (Products, Stock, Users) used visual `<label>` siblings without `htmlFor`/`id`, so fields had no programmatic name. | 34 fields now have `htmlFor`/`id` pairs. |

### Tests & e2e

| # | Finding | Fix |
|---|---------|-----|
| T1 | Desktop e2e had 15 failures: stale specs (guest quote form, 16→15 services, Ventures headline), Arabic leaks on 8 locale routes, a11y violation on `/ventures/`, flaky pre-hydration click. | Specs updated to current behaviour; product code fixed where the failure was real; hydration wait added. |
| T2 | Worker hardening had no regression tests. | +4 tests: baseline security headers + `Vary`, `413` oversized body, auth rate limits, password length cap (109 worker tests total). |

### Operations & delivery

| # | Finding | Fix |
|---|---------|-----|
| O1 | CI ran no format check and no e2e; pinned pnpm 10 while `packageManager` is pnpm 12. | `format:check` + desktop Playwright job added; pnpm pinned to 12; Prettier drift in 19 files corrected. |
| O2 | Dependabot only watched pnpm dependencies. | Added `github-actions` ecosystem updates. |
| O3 | No responsible-disclosure policy. | Added `SECURITY.md` (scope, contact, controls summary). |

## Follow-up round (same day)

| # | Finding | Fix |
|---|---------|-----|
| F1 | Admin session token lived in `localStorage` (readable by any script). | OTP login now sets an `HttpOnly; Secure; SameSite=Strict` cookie (`ns_admin_session`); the token is no longer returned in the JSON body. `adminFetch`/`siteAdminFetch`/profile uploads use `credentials: 'include'`; logout and refresh keep the cookie in step; the Worker accepts a Bearer header only as an API-client fallback. Admin UI caches only the non-sensitive user object. |
| F2 | No request correlation for Worker errors. | Every response carries `X-Request-Id`; unexpected throws log a structured JSON line (requestId, path, method, error) and include `requestId` in the 500 payload and ops alert. |
| F3 | Client JS errors were only counted silently. | `/api/event/js_error` now raises a throttled (1/hour) ops alert with the message + script URL. |
| F4 | Admin panel had no e2e / axe coverage. | `e2e/admin-panel.spec.ts`: login-page axe scan, unauthenticated redirect, authenticated users-page render (mocked admin API). Runs in the CI desktop e2e job. |
| F5 | CORS headers had no `Access-Control-Allow-Credentials`. | Added for allowlisted origins only (the origin is validated before being echoed), needed for cookie sessions on subdomain admin pages. |
| F6 | `/api/admin/orders` loaded every unit's orders + all child rows, then filtered in memory. | Business-unit scope pushed into the D1 orders query; order_items / shipments / order_events are fetched via a scoped subquery (regression test added). |
| F7 | Stripe sandbox flow was unverified. | Real test-mode purchase executed against the sandbox Payment Link with the documented test card (Playwright, success page confirmed) and saved as the opt-in `e2e/stripe-sandbox.spec.ts` (`E2E_STRIPE=1 pnpm test:stripe-sandbox`). |

## Residual recommendations (not blocking)

These are larger architectural changes or owner decisions; recorded so they
are not lost.

1. **CSP `script-src 'unsafe-inline'`** — the static export inlines ~1,700
   unique Next.js bootstrap scripts, so hash-based CSP is not practical
   without a nonce-capable edge layer. Needs an edge transform / nonce
   infrastructure.
2. **Observability** — request ids, structured Worker error logs and the
   throttled client-error alert cover the basics; add Sentry (or a Tail
   Worker + Logpush consumer) for aggregation and tracing.
3. **Rate limiting inside D1** — works and is tested, but each write hits D1
   twice. At scale move to Cloudflare Rate Limiting rules for the hot paths.
4. **Orders list query** — business scope and child rows are now filtered in
   D1; the merged KV/D1 search + pagination is still in memory (fine at
   current volume).
5. **Stripe TEST-mode key** — the sandbox Payment Link purchase is verified
   (opt-in e2e); API-level sandbox contract tests still need a test API key.
6. **Worker module size** — `worker.mjs` is ~12k lines; split into
   `src/routes/*.mjs` + `src/lib/*.mjs` to reduce change risk.
7. **`AUTH_PEPPER` secret** — optional owner action; set it so D1 exports
   cannot be brute-forced into OTP/backup codes.
