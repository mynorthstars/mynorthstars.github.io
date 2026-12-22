# Northstar Travel – NorthStars Group website

Marketing site for **NorthStar Travel** (نورث ستار للسياحة والسفر), a travel agency in Kuala Lumpur that designs halal-friendly trips for Arabic-speaking travellers across Malaysia, Southeast Asia, Turkey and beyond.

**Live site:** https://northstars.my  
**Admin panel:** https://northstars.my/admin/ (OTP-protected, RBAC: super_admin / admin / staff)  
**Worker API:** `https://northstars.my/api/*` (Cloudflare Worker + D1)

---

## 🏗️ Architecture

This is a **monorepo** containing three layers:

| Layer | Location | Technology |
|-------|----------|------------|
| **Public website** (production) | `apps/web/` | Next.js App Router, Tailwind CSS 4, AR/EN/MS i18n |
| **Legacy static site** (rollback) | Root (`index.html`, `ecommerce/`, etc.) | Static HTML + Tailwind (compiled), vanilla JS |
| **Admin panel** | `apps/web/src/app/admin/` | Next.js App Router (React 19), Tailwind CSS 4 |
| **API Worker** | `workers/api/src/worker.mjs` | Cloudflare Worker + D1 database + Workers KV |

### Project structure

```
NorthStars_Website/
├── apps/
│   └── web/                # Next.js admin app (App Router)
│       ├── src/app/admin/  # Admin pages: dashboard, login, orders, reports,
│       │                   # stock, users, audit, sessions, profile, chat, inquiries
│       └── ...             # Next.js app configuration
├── workers/
│   └── api/                # Cloudflare Worker API (orders, leads, stock, reports, analytics)
│       ├── src/worker.mjs   # Main Worker entry point
│       ├── test/            # Vitest tests
│       ├── migrations/      # D1 database migrations
│       ├── wrangler.toml
│       └── package.json
├── packages/               # Shared workspace packages
│   ├── branding/           # Brand colors, fonts, type scale tokens
│   ├── config/             # Prettier/ESLint config
│   ├── i18n/               # Translation dictionaries
│   ├── travel-core/        # Travel domain logic (seasons, pricing)
│   └── ui/                 # Shared UI components
├── assets/                 # Static site assets (CSS, JS, images)
├── e2e/                    # Playwright end-to-end tests
├── scripts/                # Build & utility scripts
├── docs/                   # Migration & architecture docs
├── index.html              # Static site homepage (current production)
├── admin.html              # Static site admin page (redirects to /admin/)
├── booking-confirmed.html  # Stripe redirect return page
├── group.html
├── partnership.html
├── privacy.html
├── products.html
├── terms.html
├── travel-guide.html
├── tailwind.config.js      # Static site Tailwind config
├── package.json            # Root workspace config
├── pnpm-workspace.yaml
├── PENDING.md              # Open tasks & completed items
└── README.md               # This file
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Package manager | pnpm 12 |
| Node.js | >=22 |
| Web app | Next.js 16.5 (App Router), React 19 |
| Styling | Tailwind CSS 4 |
| Shared packages | TypeScript workspace packages |
| API | Cloudflare Workers + Workers KV + D1 |
| Testing | Vitest (unit), Playwright (e2e) |
| Linting | ESLint + TypeScript ESLint |
| Formatting | Prettier |
| Deployment (web) | Cloudflare Pages (static) |
| Deployment (worker) | Cloudflare Workers (wrangler) |

---

## Getting Started

```powershell
# Clone the repo
git clone https://github.com/mynorthstars/mynorthstars.github.io.git
cd NorthStars_Website

# Install dependencies
pnpm install
```

### First-time setup

```powershell
# Copy environment examples
copy apps/web\.env.example apps/web\.env.local
copy workers\api\.dev.vars.example workers\api\.dev.vars
```

Then edit `.env.local` and `.dev.vars` with your local values (see [Environment Variables](#environment-variables)).

---

## Available Scripts (Root)

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start Next.js dev server (`apps/web`) |
| `pnpm build` | Build Next.js app for production |
| `pnpm typecheck` | TypeScript check on packages + web app |
| `pnpm test` | Run Vitest unit tests |
| `pnpm test:worker` | Run Worker API tests |
| `pnpm test:all` | Run both Vitest and Worker tests |
| `pnpm test:e2e` | Run Playwright end-to-end tests |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format with Prettier |
| `pnpm format:check` | Check Prettier formatting |

---

## Developing the Next.js Web App

The Next.js app lives in `apps/web/` and is the administration panel for Northstar Travel.

```powershell
# Start dev server (http://localhost:3000)
pnpm dev

# Build for production
pnpm --filter @northstars/web build

# Typecheck the web app
pnpm --filter @northstars/web typecheck
```

Key folders in `apps/web/src/`:

- `app/` – Next.js App Router routes (pages, layouts, loading/error states)
- `app/admin/` – Admin pages (dashboard, login, orders, reports, stock, users, audit, sessions, profile, chat, inquiries)
- `components/` – Reusable React components
- `lib/` – Utilities, API clients, helpers
- `types/` – Shared TypeScript type definitions

The web app consumes the shared workspace packages (`@northstars/ui`, `@northstars/branding`, `@northstars/i18n`, `@northstars/travel-core`). Changes to a package are picked up automatically via pnpm workspace symlinks.

---

## Developing the Cloudflare Workers API

The API worker lives in `workers/api/` and handles:

- `POST /api/stripe-webhook` – Stripe webhook ingestion (order fulfillment)
- `GET /api/order/:ref` and `GET /api/order/session/:id` – public payment status
- `POST /api/event/:name` – anonymous funnel counter
- `GET /api/stats` – funnel counter read
- `GET /api/admin/orders` – list paid orders + leads (RBAC)
- `GET /api/admin/orders/:ref` – order detail
- `PUT /api/admin/orders/:ref/status` – order status lifecycle (paid → fulfilled/cancelled/refunded) + notes
- `GET /api/admin/reports` – daily funnel reports
- `POST /api/admin/reports/run` – on-demand report generation
- `DELETE /api/admin/reports/:date` – delete a daily report (super_admin)
- `GET /api/admin/reports/settings` / `PUT` – automatic daily report toggle
- `GET /api/admin/stats` – dashboard statistics
- `GET /api/admin/stats/revenue` – 30-day revenue series
- `GET /api/admin/alerts/low-stock` / `PUT` – low-stock alerts toggle
- `GET /api/admin/stock` – list stock items (RBAC)
- `POST /api/admin/stock` – create stock item (admin+)
- `PUT /api/admin/stock/:id` – edit stock item (admin+)
- `DELETE /api/admin/stock/:id` – delete stock item (super_admin)
- `GET /api/admin/stock/history` – adjustment history
- `POST /api/admin/stock/adjust` – adjust stock quantity (RBAC: admin+)
- `GET /api/admin/users` – list admin users (super_admin only)
- `POST /api/admin/users` – create admin user (super_admin only)
- `PUT /api/admin/users/:id` – update user (activate/deactivate, name, alias, role) (super_admin)
- `DELETE /api/admin/users/:id` – delete admin user (super_admin)
- `GET /api/admin/sessions` / `DELETE /api/admin/sessions/:id` – session management
- `GET /api/admin/audit` – audit logs (super_admin/admin) with date filters + pagination
- `GET /api/admin/auth/me` / `PUT` – current session user + profile update
- `POST /api/admin/auth/refresh` – sliding session refresh
- `GET /api/admin/health` – DB/KV/integrations health check

```powershell
cd workers/api

# Local dev (wrangler)
pnpm dev

# Run tests (Node test runner)
pnpm test

# Deploy to Cloudflare
pnpm deploy
```

Requires a Cloudflare account and `wrangler` authentication (`wrangler login`). Secrets like `STRIPE_WEBHOOK_SECRET` are set via `wrangler secret put`.

---

## Shared Packages

Packages in `packages/` are published as workspace dependencies (`workspace:*`) and consumed by the web app and worker.

| Package | Purpose |
|---------|---------|
| `@northstars/branding` | Brand colors, fonts, type scale tokens |
| `@northstars/config` | Shared Prettier/ESLint configs |
| `@northstars/i18n` | Translation dictionaries (AR/EN/MS) |
| `@northstars/travel-core` | Seasonal pricing, package data, travel domain logic |
| `@northstars/ui` | Shared React UI components |

To add a new shared package, create it under `packages/` with a `package.json`, then add it to the consuming package's `dependencies` and run `pnpm install`.

---

## The Static Site (Current Production)

The root directory contains the current live static site (GitHub Pages, `northstars.my`). It is plain HTML/CSS/JS with no build step.

### Editing the static site

| What | Where |
|------|-------|
| Texts, packages, prices, testimonials | `index.html` |
| Brand colors / fonts / type scale | `assets/js/tailwind-config.js` |
| Images | `assets/img/` |
| Translations (AR/EN/MS) | `assets/i18n/*.js` |
| Booking wizard, payments | `assets/js/booking.js` |
| i18n engine | `assets/js/i18n.js` |
| Site UI (header, tabs, currency, toast) | `assets/js/site.js` |

### Rebuilding Tailwind (static site)

Tailwind is compiled from `assets/css/input.css` using the standalone CLI:

```powershell
tailwindcss -c tailwind.config.js -i assets/css/input.css -o assets/css/tailwind.css --minify
```

### Local preview (static site)

```powershell
python -m http.server 8765
# open http://localhost:8765
```

### Deploying the static site

```powershell
git add .
git commit -m "Update website"
git push
```

GitHub Pages rebuilds automatically from the `main` branch root.

---

## DNS (Cloudflare)

The domain is registered at Namecheap but DNS is served by **Cloudflare** (nameservers `chase.ns.cloudflare.com`, `fish.ns.cloudflare.com`).

- `northstars.my` → 4 A records for GitHub Pages, **proxied** (orange cloud) through Cloudflare
- `www.northstars.my` → CNAME `mynorthstars.github.io`, proxied
- Email (Zoho): MX `mx/mx2/mx3.zoho.com`, SPF, Zoho verification TXT, DKIM (`northstars._domainkey`), DMARC (`_dmarc`, currently `p=none`)
- SSL/TLS mode: **Full (strict)**, Always Use HTTPS on, HSTS enabled
- Security headers are set with a Cloudflare **Transform Rule** (Rules → Transform Rules → Modify Response Header): HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy

## Order API (Cloudflare Worker)

`workers/api/src/worker.mjs` runs at `https://northstars.my/api/*` (Cloudflare Worker + Workers KV namespace `northstar-orders` + D1 database `northstar-admin`):

- `POST /api/stripe-webhook` – receives Stripe events (`checkout.session.completed`, `checkout.session.async_payment_succeeded`), verifies the signature and stores paid orders by booking reference and checkout session.
- `GET /api/order/:ref` and `GET /api/order/session/:id` – public payment status (returns only `paid`, `ref`, `amount`, `currency`).
- `POST /api/event/:name` – anonymous funnel counter; `GET /api/stats` – the counters (e.g. `wizard_start`, `pay_online`, `order_whatsapp`, `lang_en`). No cookies, no personal data.

`booking-confirmed.html` reads `?session_id={CHECKOUT_SESSION_ID}` (Stripe substitutes it in the redirect) and shows a verified "Payment confirmed" badge only when the Worker confirms the payment. The Stripe webhook signing secret is stored as a Worker secret (`STRIPE_WEBHOOK_SECRET`).

Deploying a Worker change requires the Cloudflare account (wrangler or the Workers API); everything else on the site deploys with git push.

---

## Admin Panel (`/admin/`)

The admin panel is a Next.js application at `apps/web/src/app/admin/` with the following pages:

| Page | Path | Description |
|------|------|-------------|
| Dashboard | `/admin/dashboard/` | KPI stats (orders, leads, revenue, low stock), recent orders, API health indicator |
| Login | `/admin/login/` | OTP email login with rate limiting and lockout |
| Orders | `/admin/orders/` | View all orders + leads, detail drill-down, status lifecycle (paid→fulfilled/cancelled/refunded), internal notes, search, date filter, pagination, CSV export, bulk status updates |
| Reports | `/admin/reports/` | Daily funnel reports, WhatsApp share, print view, delete (super_admin), date range, CSV export |
| Stock | `/admin/stock/` | Add/edit/delete stock items, adjustment history, CSV export, low-stock alerts toggle |
| Users | `/admin/users/` | List users, create/delete, activate/deactivate, change role (super_admin), edit name/alias |
| Audit Log | `/admin/audit/` | All admin actions with filters (user, action, date range, resource type), pagination, CSV export |
| Sessions | `/admin/sessions/` | View active sessions, revoke sessions (except current) |
| Profile | `/admin/profile/` | View and edit own name and profile photo URL |
| Customers | `/admin/customers/` | Aggregate orders + leads by customer (email/phone matching), WhatsApp contact links, export |
| Chat | `/admin/chat/` | 1:1 real-time chat between admin users via WebRTC signaling through the Worker |
| Inquiries | `/admin/inquiries/` | View quote leads, reply by email |

Authentication: OTP email login with rate limiting (5 wrong codes → 15-minute lockout) and sliding session refresh (24-hour TTL with 15-minute warning).

---

## Payments (Stripe)

Stripe Malaysia (FPX + cards) is wired but needs your Stripe account to go live.

1. Create a Stripe account for Malaysia (business details, Maybank account for payouts)
2. Enable **FPX** and **card** payments in the Stripe dashboard (MYR)
3. Create two **Payment Links** (Products → Payment Links): one for the full amount, one for the 20% deposit
4. Paste the links into the payment config:
   - Web app: `apps/web/src/booking/` (or the payment config file)
   - Static site: `PAYMENT.links.full` and `PAYMENT.links.deposit` in `assets/js/booking.js`
5. Set `STRIPE_WEBHOOK_SECRET` as a Worker secret for webhook verification

Until payment links are configured, the booking wizard hands orders over to WhatsApp. A Maybank manual-transfer option appears if `PAYMENT.bank.accountNumber` is filled in.

Seasonal pricing rules live in the `SEASONS` array (booking logic) – first matching rule wins.

### Multi-account Stripe (future – do not be surprised if asked)

Today **all revenue goes to one Stripe account** (NORTH STAR SERVICES) and that is intentional. The owner has said eCommerce has another bank account and Ventures may follow, so a request to **separate Stripe accounts per thread** may come later.

The code is already flexible:
- **Dynamic checkout** (`/api/checkout`): uses `stripeKeyFor(pkgId)` – it reads `config:stripe_key_<thread>` first (`<thread>` = `travel` or `ecommerce`; `services-*` package IDs map to `ecommerce`), then falls back to `config:stripe_key`.
- **Webhook**: `/api/stripe-webhook` accepts signatures from the main `STRIPE_WEBHOOK_SECRET` **or** any `config:stripe_webhook_secret_<thread>` in KV.
- **Fixed Payment Links**: just create them under the new Stripe account and paste the new `buy.stripe.com` URLs into `booking.js` (`PAYMENT.links.byPackage`) or `products.html` (`products.html`).

To split an account later (no code change needed):
1. Store the new account's secret key in KV: `config:stripe_key_ecommerce` (or `config:stripe_key_ventures` etc.).
2. In the new Stripe account, create a webhook endpoint `https://northstars.my/api/stripe-webhook` and store its signing secret as `config:stripe_webhook_secret_ecommerce`.
3. Recreate the fixed Payment Links under the new account and update their URLs.

## Architecture decision – no VPS for the store

Reviewed 2026-12-21: **do not get a VPS** for NorthStar eCommerce. The current stack already matches the recommended serverless storefront:
- Frontend: static HTML on **GitHub Pages** (served via Cloudflare Pages proxy)
- Backend logic: **Cloudflare Worker** (`northstar-api`) + **Workers KV** + **D1**
- Payments/orders: **Stripe** Payment Links + dynamic Checkout Sessions + webhook
- Email notifications: **Resend**. Admin dashboard: `admin.html` → now Next.js admin panel.

A VPS would only make sense if the catalog grows to thousands of SKUs with complex inventory rules, or if a database-heavy platform (WooCommerce/Magento/Odoo) is adopted later. Current gap vs. a full platform: no automatic stock/inventory counts (Payment Links do not track stock) – handle stock manually via WhatsApp, or add a KV-based stock counter / Snipcart / Lemon Squeezy when the catalog grows.

## Infrastructure identifiers (not secrets)

| Service | Value |
|---------|-------|
| Cloudflare zone `northstars.my` | `c590dec8a10975f4d9741dcd6fdedeb5` |
| Cloudflare account | `8b68b0bca686504f41c713b6a7f5fed0` |
| Workers KV namespace `northstar-orders` | `99b19ad8234842c2a142a0f3a4e07624` |
| Worker name | `northstar-api` (route `northstars.my/api/*`) |
| Stripe account | NORTH STAR SERVICES (Malaysia, MYR) |
| Stripe shipping rates | `shr_1UotoeRGnsR6KcrLDz89Qbew` (KLIA → Kuala Lumpur hotel), `shr_1UotoeRGnsR6KcrL6dYw4MOE` (international shipping) |

## Common operations

- Deploy the site: `git add .; git commit -m "..."; git push` (Pages rebuilds within a minute)
- Local preview: `python -m http.server 8765` → http://localhost:8765
- Check live: `Invoke-WebRequest https://northstars.my/ -UseBasicParsing`
- Check API: `Invoke-RestMethod https://northstars.my/api/order/NS-XXXXXX-XXX` → 404 = unknown order
- Redeploy the Worker: see README "Order API" section (Cloudflare Workers API with `wrangler deploy`)
- Deploy the website: `git push` (Cloudflare Pages auto-deploys from `main`)

## DNS (Cloudflare)

The domain is registered at Namecheap but DNS is served by **Cloudflare** (nameservers `chase.ns.cloudflare.com`, `fish.ns.cloudflare.com`).

- `northstars.my` → 4 A records for GitHub Pages, **proxied** (orange cloud) through Cloudflare
- `www.northstars.my` → CNAME `mynorthstars.github.io`, proxied
- Email (Zoho): MX `mx/mx2/mx3.zoho.com`, SPF, Zoho verification TXT, DKIM (`northstars._domainkey`), DMARC (`_dmarc`, currently `p=none`)
- SSL/TLS mode: **Full (strict)**, Always Use HTTPS on, HSTS enabled
- Security headers are set with a Cloudflare **Transform Rule** (Rules → Transform Rules → Modify Response Header): HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy

## Payment architecture in the site:

- `assets/js/booking.js` → `PAYMENT.links.byPackage` maps `"<package-id>:<mode>"` (mode = `full` | `deposit`) to Stripe Payment Links. Missing entry = WhatsApp fallback.
- Package IDs come from the cards: `<country>-<index>` (e.g. `malaysia-0`, `thailand-2`, `singapore-0`, `turkey-1`, `malaysia-6` = the RM 10 trial product).
- Current package index map (order = card order in `index.html`):

| Country | Index | Package | Price | Stripe link |
|---------|-------|---------|-------|-------------|
| malaysia | 0 | 7 days / 6 nights | RM 4,900 | live |
| malaysia | 1 | 8 days / 7 nights | RM 5,900 | live |
| malaysia | 2 | 10 days / 9 nights | RM 7,900 | live |
| malaysia | 3 | KL City Day Tour | RM 180 | live |
| malaysia | 4 | Airport Transfer | RM 150 | live |
| malaysia | 5 | Langkawi 3-Day Escape | RM 1,200 | live (+ deposit) |
| malaysia | 6 | RM 10 trial product | RM 10 | live |
| thailand | 0 | 7 days / 6 nights | RM 5,199 | live |
| thailand | 1 | 8 days / 7 nights | RM 5,999 | live |
| thailand | 2 | 10 days / 9 nights | RM 9,599 | live |
| thailand | 3 | Bangkok 4-Day Quick Escape | RM 2,200 | live (+ deposit) |
| indonesia | 0 | 7 days / 6 nights | RM 5,299 | live |
| indonesia | 1 | 8 days / 7 nights | RM 6,199 | live |
| indonesia | 2 | 10 days / 9 nights | RM 8,599 | live |
| indonesia | 3 | Bali 4-Day Quick Escape | RM 2,400 | live (+ deposit) |
| singapore | 0 | 5 days / 4 nights | RM 5,699 | live |
| singapore | 1 | Singapore 3-Day City Break | RM 1,800 | live (+ deposit) |
| turkey | 0 | Istanbul | RM 4,799 | live |
| turkey | 1 | Trabzon | RM 4,799 | live |
| turkey | 2 | Cappadocia 4-Day Tour | RM 3,200 | live (+ deposit) |

**Tooling:** `stripe-packages.json` + `create-stripe-links.ps1` create Product/Price/Payment Link for each listed package via the Stripe API (key from the temp path, never printed). Deposits (20%) are created for packages of RM 1,000 or more.

Sandbox testing (test mode, no real money):
- Existing sandbox Payment Link: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200` ("Tour Package" RM 4,500 in Stripe sandbox).
- Test card: `4242 4242 4242 4242`, any future expiry date, any CVC; FPX banks are simulated.
- No Stripe **test** API key is stored on this machine. For sandbox API calls, create one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:
- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum amount (RM 1 was GrabPay-only, RM 10 shows cards).
- Fixed-amount links cannot reflect seasonal surcharges → the wizard falls back to WhatsApp during peak seasons.
- Test links (`buy.stripe.com/test_...`) and live links are different objects – keep live ones only.
- The Stripe webhook endpoint is configured in the Stripe dashboard for `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

## Documentation (in `docs/`)

| Doc | Description |
|-----|-------------|
| `architecture-recommendation.md` | Target architecture for the migration |
| `business-model.md` | Segments, package ladder, payment schemes, metrics |
| `company-structure.md` | Team/org structure |
| `cutover-plan.md` | Plan for cutting over from static site to Next.js |
| `design-system.md` | Design tokens and component standards |
| `gap-analysis-architecture.md` | Architecture gaps to address |
| `legacy-page-inventory.md` | Inventory of existing static pages |
| `migration-handoff.md` | Handoff notes for migration work |
| `migration-phase-1.md` | Phase 1 migration scope |
| `platform-governance.md` | Deployment and operations governance |
| `remaining-pages-assessment.md` | Pages still to be migrated |
| `revenue-analysis.md` | Revenue and pricing analysis |
| `security-audit.md` | Security findings and recommendations |
| `travel-booking-boundary.md` | Booking system boundaries |
| `travel-inventory.md` | Travel product inventory |
| `travel-wizard-spec.md` | Booking wizard specification |

## Contributing

1. Create a feature branch from `main`
2. Make changes, run `pnpm typecheck`, `pnpm lint`, `pnpm format`
3. Run relevant tests (`pnpm test` or `pnpm test:worker`)
4. Open a pull request
5. For static site changes, also test locally with `python -m http.server 8765`

For questions about the migration, see `docs/migration-handoff.md` and `docs/cutover-plan.md`.