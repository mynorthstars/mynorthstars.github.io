# Alyafie Group website

Website for **Alyafie Group** (NorthStar Travel, Al-Gharamah Medical Tourism, Alyafie eCommerce and Yusof Ventures), based in Kuala Lumpur, Malaysia.

**Live site:** https://alyafie.my
**Admin panel:** https://alyafie.my/admin/ (OTP-protected, RBAC: super_admin / admin / staff)
**Worker API:** `https://alyafie.my/api/*` (Cloudflare Worker + D1)

---

## Architecture

Monorepo with three layers:

| Layer | Location | Technology |
|-------|----------|------------|
| **Public website + admin panel** | `apps/web/` | Next.js App Router (static export), Tailwind CSS 4, AR/EN/MS i18n |
| **API Worker** | `workers/api/src/worker.mjs` | Cloudflare Worker + D1 database + Workers KV |
| **Shared packages** | `packages/` | TypeScript workspace packages (`@northstars/*`) |

### Project structure

```
NorthStars_Website/
├── apps/
│   └── web/                 # Next.js site (public pages + /admin)
│       └── src/
│           ├── app/         # App Router routes
│           ├── booking/     # Booking wizard state
│           ├── catalogue/   # Travel catalogue (single source of truth)
│           ├── components/  # Reusable React components
│           ├── experiences/ # Page experiences (travel, ecommerce, ventures…)
│           ├── lib/         # Metadata, JSON-LD, helpers
│           └── workers/     # Browser-side helpers
├── workers/
│   └── api/                 # Cloudflare Worker API (orders, leads, stock, reports, analytics)
│       ├── src/worker.mjs   # Main Worker entry point
│       ├── test/            # Worker tests (node:test)
│       ├── migrations/      # D1 database migrations
│       ├── wrangler.toml
│       └── package.json
├── packages/
│   ├── branding/            # Brand definitions, email matrix
│   ├── config/              # Shared Prettier/ESLint config
│   ├── i18n/                # Translation dictionaries (AR/EN/MS)
│   ├── travel-core/         # Travel domain logic (seasons, pricing, deposits)
│   └── ui/                  # Shared UI components
├── e2e/                     # Playwright end-to-end tests
├── scripts/                 # Build & utility scripts
├── docs/                    # Architecture, governance and migration docs
├── package.json             # Root workspace config
├── pnpm-workspace.yaml
├── PENDING.md               # Open tasks & completed items
└── README.md                # This file
```

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Package manager | pnpm 12 |
| Node.js | >=22 |
| Web app | Next.js 16.5 (App Router, static export), React 19 |
| Styling | Tailwind CSS 4 |
| Shared packages | TypeScript workspace packages |
| API | Cloudflare Workers + Workers KV + D1 |
| Testing | Vitest (unit), node:test (Worker), Playwright (e2e) |
| Linting | ESLint + TypeScript ESLint |
| Formatting | Prettier |
| Deployment (web) | Cloudflare Pages |
| Deployment (worker) | Cloudflare Workers (`wrangler`) |

---

## Getting started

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

Then edit `.env.local` and `.dev.vars` with your local values.

---

## Available scripts (root)

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start Next.js dev server (`apps/web`) |
| `pnpm build` | Build the Next.js site for production |
| `pnpm typecheck` | TypeScript check on packages + web app |
| `pnpm test` | Run Vitest unit tests |
| `pnpm test:worker` | Run Worker API tests |
| `pnpm test:all` | Run both Vitest and Worker tests |
| `pnpm test:e2e` | Run Playwright end-to-end tests |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format with Prettier |
| `pnpm format:check` | Check Prettier formatting |

---

## Developing the Next.js app

The Next.js app lives in `apps/web/` and serves both the public website and `/admin/`.

```powershell
# Start dev server (http://localhost:3000)
pnpm dev

# Build for production (static export to apps/web/out)
pnpm --filter @northstars/web build

# Typecheck the web app
pnpm --filter @northstars/web typecheck
```

The web app consumes the shared workspace packages (`@northstars/ui`, `@northstars/branding`, `@northstars/i18n`, `@northstars/travel-core`). Changes to a package are picked up automatically via pnpm workspace symlinks.

The in-house assistant («خادم زربيان») is documented in
[`KHADEM_ZURBIAN_CHATBOT.md`](./KHADEM_ZURBIAN_CHATBOT.md) – architecture, model,
language handling, API contract and limits.

---

## Developing the Cloudflare Workers API

The API worker lives in `workers/api/` and handles:

- `POST /api/chin-chao` – Khadem Zurbian assistant (Workers AI)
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

# Run tests (node:test)
pnpm test

# Deploy to Cloudflare
pnpm deploy
```

Requires a Cloudflare account and `wrangler` authentication (`wrangler login`). Secrets like `STRIPE_WEBHOOK_SECRET` are set via `wrangler secret put`.

---

## Shared packages

Packages in `packages/` are workspace dependencies (`workspace:*`) consumed by the web app and worker.

| Package | Purpose |
|---------|---------|
| `@northstars/branding` | Brand definitions, the per-business email matrix |
| `@northstars/config` | Shared Prettier/ESLint configs |
| `@northstars/i18n` | Translation dictionaries (AR/EN/MS) |
| `@northstars/travel-core` | Seasonal pricing, deposits, currency, travel domain logic |
| `@northstars/ui` | Shared React UI components |

To add a new shared package, create it under `packages/` with a `package.json`, then add it to the consuming package's `dependencies` and run `pnpm install`.

---

## Hosting and DNS

- **DNS:** Cloudflare (domain registered at Namecheap).
- **Website:** Cloudflare Pages project `northstars-my`, custom domain `northstars.my`.
- **API:** Worker `northstar-api` on route `northstars.my/api/*`.
- **Email (inbound):** Zoho Mail – MX, SPF, DKIM and DMARC records in Cloudflare DNS. Per-business mailboxes are documented in `docs/email-architecture.md`.
- **SSL/TLS:** Full (strict), Always Use HTTPS, HSTS.
- **Security headers:** Cloudflare Transform Rule, kept in sync with `apps/web/public/_headers`.

---

## Admin panel (`/admin/`)

The admin panel is part of the Next.js app at `apps/web/src/app/admin/`:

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
| Reviews | `/admin/reviews/` | Moderate visitor reviews for destinations, cities, hotels, attractions, restaurants and malls |

Authentication: OTP email login with rate limiting (5 wrong codes → 15-minute lockout) and sliding session refresh (24-hour TTL with 15-minute warning).

---

## Payments (Stripe)

Stripe Malaysia (FPX + cards) is wired through the Worker:

- Fixed Payment Links live in `apps/web/src/catalogue/index.ts` (`PAYMENT_LINKS`).
- Dynamic checkout: `POST /api/checkout` (Worker) creates a Stripe Checkout Session; `stripeKeyFor(pkgId)` reads `config:stripe_key_<thread>` (`travel` or `ecommerce`; `services-*` products map to `ecommerce`) then falls back to `config:stripe_key`.
- The webhook `/api/stripe-webhook` verifies the signature (main `STRIPE_WEBHOOK_SECRET` or `config:stripe_webhook_secret_<thread>`) and records paid orders.
- Until payment links are configured, the booking wizard hands orders over to WhatsApp.

### Multi-account Stripe (future)

Today all revenue goes to one Stripe account (NORTH STAR SERVICES). The owner has said eCommerce has another bank account and Ventures may follow, so per-thread Stripe accounts may come later. No code change is needed to split:

1. Store the new account's secret key in KV: `config:stripe_key_ecommerce` (or `config:stripe_key_ventures`).
2. In the new Stripe account, create a webhook endpoint `https://alyafie.my/api/stripe-webhook` and store its signing secret as `config:stripe_webhook_secret_ecommerce`.
3. Recreate the fixed Payment Links under the new account and update `PAYMENT_LINKS`.

---

## Infrastructure identifiers (not secrets)

| Service | Value |
|---------|-------|
| Cloudflare zone `northstars.my` | `c590dec8a10975f4d9741dcd6fdedeb5` |
| Cloudflare account | `8b68b0bca686504f41c713b6a7f5fed0` |
| Workers KV namespace `northstar-orders` | `99b19ad8234842c2a142a0f3a4e07624` |
| Worker name | `northstar-api` (route `northstars.my/api/*`) |
| Stripe account | NORTH STAR SERVICES (Malaysia, MYR) |
| Stripe shipping rates | `shr_1UotoeRGnsR6KcrLDz89Qbew` (KLIA → Kuala Lumpur hotel), `shr_1UotoeRGnsR6KcrL6dYw4MOE` (international shipping) |

---

## Common operations

- Build the site: `pnpm build`
- Deploy the site: `wrangler pages deploy apps/web/out/ --project-name=northstars-my --branch=main`
- Deploy the Worker: `cd workers/api; pnpm deploy`
- Local dev: `pnpm dev` → http://localhost:3000
- Check live: `Invoke-WebRequest https://alyafie.my/ -UseBasicParsing`
- Check API: `Invoke-RestMethod https://alyafie.my/api/order/NS-XXXXXX-XXX` → 404 = unknown order

---

## Documentation (in `docs/`)

| Doc | Description |
|-----|-------------|
| `architecture-recommendation.md` | Target architecture |
| `business-model.md` | Segments, package ladder, payment schemes, metrics |
| `company-structure.md` | Team/org structure |
| `cutover-plan.md` | Cutover record |
| `design-system.md` | Design tokens and component standards |
| `access-control.md` | Business units, roles, permission catalog and chat scoping |
| `email-architecture.md` | Per-business mailboxes (website, Worker, Cloudflare, Zoho) |
| `gap-analysis-architecture.md` | Architecture gaps |
| `migration-handoff.md` | Migration handoff notes |
| `migration-phase-1.md` | Phase 1 migration scope |
| `platform-governance.md` | Deployment and operations governance |
| `revenue-analysis.md` | Revenue and pricing analysis |
| `security-audit.md` | Security findings and recommendations |
| `travel-booking-boundary.md` | Booking system boundaries |
| `travel-inventory.md` | Travel product inventory |
| `travel-wizard-spec.md` | Booking wizard specification |
| `competitor-gap-analysis-m-arabi.md` | Competitor crawl + gap analysis (implemented 2026-12-26) |

---

## Contributing

1. Create a feature branch from `main`
2. Make changes, run `pnpm typecheck`, `pnpm lint`, `pnpm format`
3. Run relevant tests (`pnpm test` or `pnpm test:worker`)
4. Open a pull request
