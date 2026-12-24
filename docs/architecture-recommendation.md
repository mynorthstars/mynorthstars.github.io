# NorthStars by Alyafie Group – Architecture Audit & Migration Recommendation

> **Historical record.** This was the pre-migration proposal; it has been
> implemented and superseded. The legacy static site is retired. Current state:
> `README.md`, `agent.md`, `docs/access-control.md`.

Status: **Proposal – for owner approval before implementation**
Date: 2025-12-21 · Author: Lead Software Architect (AI-assisted)
Scope: entire `northstars.my` repository, Cloudflare/GitHub infrastructure, and the
NorthStars by Alyafie Group corporate structure.

> This document records facts found in the repository, evaluates options, and makes a
> recommendation. It does **not** authorise itself: no production change should be
> made from it without owner approval.

---

## 0. Executive summary

- The current system is a **static multi-page website** (HTML + vanilla JS +
  precompiled Tailwind) served by **GitHub Pages**, proxied by **Cloudflare DNS**,
  with a **Cloudflare Worker** (`northstar-api`) handling `/api/*`, payments
  webhooks, leads, analytics and admin data in Workers KV.
- There is **no** Next.js, React, TypeScript, package manager, test suite or CI in the
  repository. Any React migration starts from zero, not from an existing app.
- The Travel page is the business-critical asset: ~1,600 lines of HTML plus a
  910-line booking module (wizard, seasonal pricing, payment plans, Stripe links,
  WhatsApp handoff) and a 118-line i18n engine with 2 × 453-line dictionaries.
- **Recommended direction:** migrate to **Next.js (App Router) + TypeScript**
  with **static export** hosted on **Cloudflare Pages**, in a **pnpm workspace**
  monorepo, as an **incremental "strangler" migration** – not a big-bang rewrite.
  The Travel experience is ported last, slice by slice, behind Playwright parity
  tests, while the current production site stays live and untouched.
- **Not recommended now:** OpenNext/Workers SSR (no server-side requirement
  exists), four independently deployed apps, subdomains, Turborepo.

---

## 1. Repository audit

### 1.1 Stack as found

| Layer | Reality |
| --- | --- |
| Pages | Static HTML, Arabic-first (RTL), 14 HTML files |
| Styling | Precompiled Tailwind (`assets/css/tailwind.css`, 1 line minified) from `input.css` + brand theme in `assets/js/tailwind-config.js`; standalone CLI, no Node build |
| JS | Vanilla ES5-style IIFE modules, no bundler, no modules (`type="module"` absent) |
| i18n | Client-side engine, AR/EN/MS, dictionaries keyed by the Arabic source string |
| API | Cloudflare Worker (classic format, 502 lines, single file) + Workers KV `northstar-orders` |
| Payments | Stripe Malaysia – fixed Payment Links + dynamic Checkout Sessions via Worker |
| Hosting | GitHub Pages (`mynorthstars/mynorthstars.github.io`, branch `main`, CNAME `northstars.my`) |
| Edge | Cloudflare DNS/proxy, security headers via Transform Rule, `/api/*` Worker route |
| CI/CD | None. Deploy = `git push`. Tailwind rebuilt by hand. Worker deployed via Cloudflare API |
| Tests | None |
| Package manifest | None (no `package.json`, no lockfile) |

### 1.2 Routes and pages

| URL | File | Lines | Purpose |
| --- | --- | --- | --- |
| `/` | `index.html` | 1597 | Travel home: hero + search, destinations, services, packages (5 country tabs, 20+ cards), extras, testimonials, FAQ, quote form, 4-step booking wizard, visitor counter |
| `/ecommerce/` | `ecommerce/index.html` | 172 | Store: 3 products with Stripe links, ideas list, payment/shipping info |
| `/ventures/` | `ventures/index.html` | 111 | Business partnership, company setup, consulting |
| `/group.html` | `group.html` | 107 | Group structure + CEO note |
| `/travel-guide.html` | `travel-guide.html` | 112 | SEO guide + affiliate slots |
| `/privacy.html`, `/terms.html` | legal | 84 each | Policies |
| `/booking-confirmed.html` | 79 | Stripe return page; verifies `session_id` against the Worker |
| `/admin.html` | 506 | Token-gated dashboard: orders, leads, reports, CSV export, AR/EN |
| `/404.html` | 36 | Not-found |
| `/products.html`, `/partnership.html` | 14 each | Legacy redirects to `/ecommerce/`, `/ventures/` |

Support files: `CNAME`, `.nojekyll`, `robots.txt`, `sitemap.xml` (7 URLs),
`site.webmanifest`, `404.html`.

### 1.3 JavaScript modules

| Module | Lines | Responsibility |
| --- | --- | --- |
| `assets/js/site.js` | 212 | Icons, sticky-header state, back-to-top, mobile menu, mobile CTA, package country tabs, currency toggle (MYR/SAR/USD, in-memory), toast, `track()`, visitor counter, `window.Northstar` API |
| `assets/js/i18n.js` | 118 | Locale registry (ar/en/ms), translate text nodes + attributes (placeholder, aria-label, title, alt), title/meta description, localStorage persistence, `langchange` event, switcher |
| `assets/js/booking.js` | 910 | `PAYMENT` config (per-package Stripe links, deposit, installments, Maybank), `SEASONS`, `ADDONS`, package discovery from cards, 4-step wizard state machine + validation, seasonal quoting, deposit/installment logic, Payment Link resolution, dynamic checkout fallback, WhatsApp message builder, draft persistence (sessionStorage), local order history (localStorage), quote lead form (honeypot + validation), search/package prefill |
| `assets/i18n/en.js`, `ms.js` | 453 each | Translation dictionaries keyed by Arabic source |
| `assets/js/corp-shell.js` | 210 | Corporate shell + workspace tab switching (added 2025-12-21, uncommitted) |
| `assets/js/tailwind-config.js` | 68 | Brand palette, fonts, type scale, shadows |

### 1.4 Worker API (`workers/northstar-api/worker.mjs`)

Endpoints: `POST /api/stripe-webhook` (HMAC-verified), `GET /api/order/session/:id`,
`GET /api/order/:ref`, `POST /api/event/:name`, `POST /api/lead`, `GET /api/stats`,
`POST /api/visit`, `GET /api/visitors`, `POST /api/track`, `GET /api/reports`,
`POST /api/reports/run`, `POST /api/checkout`, `GET /api/admin/orders`
(+ cron `0 13 * * *` for the daily report).

Bindings/config: KV `ORDERS`, `STRIPE_WEBHOOK_SECRET`, `ADMIN_TOKEN` (or KV
`config:admin_token`), optional WhatsApp/Meta, CallMeBot, Resend, Stripe key and
price map from KV. CORS is hard-coded to `https://northstars.my`.

### 1.5 External dependencies at runtime

Google Fonts (Sora + Manrope, with Cairo / Tajawal as the Arabic fallback) and
`lucide-react`. Integrations: Stripe,
Resend, Meta WhatsApp Cloud API, CallMeBot, Zoho Mail, Instagram.

### 1.6 SEO implementation

Titles/meta descriptions, Open Graph/Twitter, canonical URLs, JSON-LD
(`TravelAgency`), `robots.txt`, `sitemap.xml`, per-page noindex on redirects,
`booking-confirmed`. Known weakness: **translations are client-side only**, so only
Arabic content is indexed (`/en/`, `/ms/` pages are an open item in `PENDING.md`).

### 1.7 Security & access control

- Cloudflare: HTTPS enforced, Full (strict), HSTS, CSP and other headers via
  Transform Rule; DMARC `p=none`.
- Secrets are **not** in the repo: Stripe key in a temp file; admin token in KV +
  gitignored local file; webhook secret as Worker secret.
- Admin page is public but API-gated by token (no `noindex` on `admin.html`).
- Stripe webhook verified with timing-safe HMAC comparison.
- Honeypot on the quote form; no server-side schema validation on Worker inputs.
- CORS locked to the production origin (preview deployments cannot call the API).

### 1.8 Infrastructure assessment

| Component | Assessment |
| --- | --- |
| GitHub Pages origin | Works, free, but no preview environments, no atomic deploys, no rollback UI |
| Cloudflare zone | Well managed: proxied records, email records, HSTS, Transform Rule |
| Worker | Sound design (KV, HMAC, admin token), but deployed manually via API – no `wrangler.toml`, no version control of bindings, no tests |
| Stripe | Well integrated; fixed links + dynamic checkout fallback is pragmatic |
| No CI | Every deploy is manual and unverified – the largest process risk |
| No tests | The booking wizard has complex rules (seasonality, deposits, add-ons) with no regression safety net |

---

## 2. Functionality inventory that must survive migration

**Travel / booking**
- [ ] Package list rendered from cards (wizard reads cards as source of truth)
- [ ] 4-step wizard: package → date/guests → contact → review
- [ ] Validation per step, date min = today, consent checkbox
- [ ] Seasonal multipliers (MM-DD repeating, YYYY-MM-DD pinned, wraparound, first match wins)
- [ ] Deposit rounding (nearest RM 10), per-package scheme overrides, installments
- [ ] Add-ons, marketing opt-in, notes
- [ ] Payment modes/channels: full/deposit/installments × online/transfer/call
- [ ] Fixed Stripe Payment Link resolution + `client_reference_id` / `prefilled_email`
- [ ] Dynamic Checkout Session fallback (peak season / no matching link)
- [ ] WhatsApp handoff message with all order data
- [ ] Draft persistence, local order history, success screen, restart
- [ ] Prefill from hero search and package cards
- [ ] Quote form: validation, honeypot, `/api/lead`, WhatsApp fallback
- [ ] Currency display conversion (MYR/SAR/USD) and translated currency labels

**Global**
- [ ] AR/EN/MS switching incl. attributes, title, meta, RTL/LTR flip, persistence
- [ ] Mobile menu, sticky header, back-to-top, toast, visitor counter
- [ ] Admin dashboard (token login, orders/leads/reports, CSV)
- [ ] Stripe webhook → KV order records; `booking-confirmed` verification
- [ ] Funnel counters, daily reports, cron delivery
- [ ] Redirects for legacy URLs, 404 page
- [ ] SEO metadata, sitemap, robots, JSON-LD
- [ ] Corporate shell: parent header + three business tabs (current reference implementation)

**API contract (must not break)**
`POST /api/lead`, `/api/visit`, `/api/track`, `/api/event/:name`, `/api/checkout`,
`GET /api/order/:ref`, `/api/order/session/:id`, `/api/visitors`, `/api/stats`,
`GET /api/admin/orders?token=`, `GET /api/reports?token=`, `POST /api/reports/run?token=`,
`POST /api/stripe-webhook` (Stripe-signed).

---

## 3. Target architecture proposal

### 3.1 Shape

```
northstars/
├─ apps/
│  └─ web/                      # one Next.js app (App Router, TS, static export)
│     └─ src/app/
│        ├─ layout.tsx           # corporate shell: ParentCompanyHeader + BusinessTabs
│        ├─ page.tsx             # Travel workspace (default) – legacy URL "/"
│        ├─ ecommerce/           # eCommerce experience – same URL as today
│        ├─ ventures/            # Ventures experience – same URL as today
│        └─ group/               # group page (group.html redirects here)
├─ packages/
│  ├─ ui/                       # design system: Tailwind preset + React primitives
│  ├─ branding/                 # logo assets, palette, typography tokens
│  ├─ i18n/                     # locale registry, dictionary JSON, helpers
│  ├─ travel-core/              # pricing, seasons, deposits, payment-link resolution (pure TS)
│  ├─ api-client/               # typed client for the Worker + shared DTOs
│  └─ config/                   # eslint / tsconfig / tailwind presets
├─ workers/
│  └─ api/                      # existing northstar-api, wrangler.toml, tests
├─ docs/
├─ package.json                 # pnpm workspace root
├─ pnpm-workspace.yaml
└─ tsconfig.base.json
```

**Why one app, not four:** the three experiences share one shell, one design system,
one deploy target and one domain today; three of them are 100–170 line microsites.
Four deployables would quadruple release, certificate, preview and dependency
overhead for no current business benefit. The route-group structure above keeps
each business modular so `apps/travel` can be split out later without a rewrite.
**Split trigger (documented):** a business gets its own team, release cadence,
runtime requirement or >~10× the traffic of the others.

**Turborepo:** not justified yet (one deployable). Add it when a second app or a
shared build cache becomes necessary. pnpm workspaces are enough now.

**Next.js on the corporate shell:** the shell is a client component
(`BusinessLayout`) holding `useState` for the active business; each business is a
real route segment and the tabs are `next/link` links, so switching is client-side
navigation that preserves the parent layout (no reload) while every workspace stays
deep-linkable and indexable. This is exactly the "ChatGPT-style tabs" behaviour with
correct URLs.

**Static export first:** `output: 'export'` – no server runtime, no OpenNext. All
dynamic behaviour already lives in the Worker.

### 3.2 Cloudflare deployment assessment

| Option | Fit | Verdict |
| --- | --- | --- |
| **Pages + static export** | No SSR needs; free; GitHub integration; preview per PR; instant rollback | **Recommended** |
| Workers + OpenNext | Needed only for SSR, server actions, ISR, middleware | Not now – revisit only if a server-side requirement appears |
| Workers static assets | Equivalent host for static output | Acceptable alternative; Pages has the mature preview/rollback UX today |

Details: `next build` → `out/`; Pages project connected to the GitHub repo
(production branch `main` after cutover); headers and redirects via `_headers` /
`_redirects` (versioned files, replacing the Transform Rule as the source of truth);
the existing Worker route `northstars.my/api/*` stays untouched and keeps serving
the API from the same zone. The Worker is **retained**, moved into the monorepo and
deployed with Wrangler via GitHub Actions.

**Domain strategy:** keep **path-based** URLs on `northstars.my` (preserves SEO and
the live API origin). Subdomains (`travel.`, `ecommerce.`, `ventures.`) buy
independent deployments at the cost of diluted authority, separate certs/CORS and
duplicated ops – not warranted now. If `northstarsgroup.com` is ever acquired,
pick **one** canonical domain and 301 the other; do not run both.

---

## 4. Migration roadmap

Each phase ends with green CI, a preview URL and a written go/no-go.

**Phase 0 – Baseline (½ day)**  ✅ audit done in this document
- Commit/tag the current tree (`legacy-site-2025-12-21`), keep `main` deployed.
- Record smoke tests: booking wizard in AR/EN/MS, currency, quote form, admin login.

**Phase 1 – Repo hygiene, no UI change (1–2 days)**
- `pnpm` workspace root, TS strict base config, ESLint/Prettier.
- Move the Worker to `workers/api` with `wrangler.toml`; add Vitest contract tests
  (signature verification, order status, admin auth) using `wrangler dev --local`.
- GitHub Actions CI (typecheck, lint, worker tests).
- Tag; deploy nothing user-facing.

**Phase 2 – Shared foundations (3–5 days)**
- `packages/branding` + `packages/ui` (Tailwind preset extracted from
  `tailwind-config.js`; the compiled CSS must stay pixel-identical).
- `packages/i18n`: dictionaries converted to JSON (same Arabic-source keys →
  1:1 migration), locale registry, `t()`, `dir`.
- `packages/travel-core`: extract pricing/season/deposit/payment-link logic as pure
  functions **mirroring booking.js exactly**, with unit tests for every rule.

**Phase 3 – Next.js shell + low-risk businesses (1 week)**
- `apps/web` with the corporate shell (ParentCompanyHeader, BusinessTabs,
  BusinessLayout) – port of `corp-shell.js`.
- Group page, eCommerce, Ventures experiences.
- Static locale routes (`/en/...`, `/ms/...`) + hreflang – fixes the open SEO item.
- Deploy to `*.pages.dev`; no production change.

**Phase 4 – Travel port in slices (1–2 weeks)**
- Static sections first (hero, destinations, services, packages, extras,
  testimonials, FAQ, footer).
- Booking wizard last, feature-flagged; Playwright parity suite against the
  legacy behaviour (same inputs → same totals, links, messages).
- Keep legacy `/` serving until parity is signed off.

**Phase 5 – Integration & cutover (2–3 days)**
- `api-client` typed against the Worker (no contract changes), CORS allowlist for
  preview origins, admin improvements (noindex + Cloudflare Access option).
- Full QA matrix, Lighthouse, Search Console baseline, custom domain switch,
  monitoring for 48h, rollback plan armed.

---

## 5. Risk assessment

| Risk | Impact | Likelihood | Mitigation |
| --- | --- | --- | --- |
| Booking-wizard behaviour drift | High | Medium | Extract pure logic first + unit tests; Playwright parity; port last |
| i18n/RTL regression | High | Medium | Dictionaries as data; key-coverage test; screenshot checks in 3 locales |
| SEO loss at cutover | High | Medium | Identical URLs, canonicals, sitemap, hreflang; Search Console before/after |
| Payment/webhook breakage | High | Low | No API contract changes; Stripe test mode; signature tests |
| Secret leaking into client bundle | High | Low | Strict env separation, `NEXT_PUBLIC_*` only for public values, secret scanning |
| Worker route vs Pages conflict | Medium | Medium | Verify `/api/*` on preview and production before cutover |
| Preview deployments blocked by CORS | Medium | High (certain) | Origin allowlist per environment, added in Phase 5 |
| Downtime during cutover | Medium | Low | Pages custom-domain pre-verification; rollback to GitHub Pages |
| Scope creep (4 apps, Turborepo) | Medium | High | Single app first; documented split triggers |
| Design drift vs current site | Medium | Medium | Design tokens in one package + visual comparison |

---

## 6. Testing & rollback strategy

**Testing pyramid**
- Unit (Vitest): travel-core pricing/seasons/deposits, payment-link resolution,
  i18n coverage (AR keys ↔ EN/MS parity), currency conversion.
- Contract (Vitest + `wrangler dev`): every Worker endpoint incl. Stripe signature.
- Component (Testing Library): wizard steps, tabs, forms.
- E2E (Playwright): full booking journey × 3 languages, currency toggle, quote
  form, corporate tabs, admin login, mobile viewport.
- Quality gates: `tsc --noEmit`, ESLint, axe accessibility checks, Lighthouse CI
  budgets, SEO check (canonical/hreflang/sitemap).

**Safety during migration**
- Production stays on GitHub Pages until Phase 5 sign-off.
- Work on `migration/nextjs`; `main` untouched.
- Tags per checkpoint; Pages preview URL per PR.
- Secrets never leave their current stores.

**Rollback**
1. Pages: instant rollback to the previous deployment (dashboard) or `git revert`.
2. DNS: re-point `northstars.my` to GitHub Pages (records documented in README).
3. Worker: Cloudflare versioned deployments → rollback in one click.
4. Data: KV/Stripe are untouched by the migration – no data rollback needed.

**Production verification checklist** – booking in 3 languages, Stripe link opens
with reference, webhook records the order, admin shows it, quote lead arrives by
email, visitor counter works, tabs switch all three workspaces, sitemap/canonicals
correct, headers present, mobile and desktop, 404 and redirects.

---

## 7. Engineering standards for the new code

TypeScript `strict`; no `any` in shared packages; Zod validation on every Worker
input; typed API DTOs shared by web and Worker; ESLint + Prettier; conventional
commits; branch protection on `main`; Dependabot; secrets only via Cloudflare/GitHub
stores; `noindex` on admin/confirmation pages; DMARC move to `quarantine` when the
owner is ready; error monitoring (Sentry free tier or Worker tail logs + a small
client error beacon); self-hosted fonts and `lucide-react` (drop the unpkg UMD);
image optimisation at build time (static export has no runtime optimiser).

---

## 8. Decision summary

| Decision | Recommendation |
| --- | --- |
| Framework | Next.js (App Router) + React + TypeScript |
| Rendering | **Static export** (`output: 'export'`) |
| Host | Cloudflare Pages (GitHub integration) |
| API | Keep the existing Worker at `/api/*` |
| Repo layout | pnpm monorepo, **one web app** + shared packages |
| Turborepo | Not yet |
| Domain | Path-based on `northstars.my` |
| Migration style | Incremental strangler with parity tests |

**Open decisions for the owner:** confirm the Next.js direction; approve the
phased plan and the `migration/nextjs` branch; decide whether `northstarsgroup.com`
should be acquired; decide when DMARC moves to quarantine.
