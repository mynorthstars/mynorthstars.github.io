# Development Guide

Northstar Travel website monorepo. The project is in the middle of migrating from a static HTML/JS marketing site (GitHub Pages) to a Next.js app with shared packages and a Cloudflare Workers API.

Live site: **https://northstars.my** (Cloudflare Pages, Next.js static export)

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Tech Stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Getting Started](#getting-started)
5. [Available Scripts](#available-scripts)
6. [Developing the Next.js Web App](#developing-the-nextjs-web-app)
7. [Developing the Cloudflare Workers API](#developing-the-cloudflare-workers-api)
8. [Shared Packages](#shared-packages)
9. [The Static Site (Current Production)](#the-static-site-current-production)
10. [Testing](#testing)
11. [Linting & Formatting](#linting--formatting)
12. [Type Checking](#type-checking)
13. [Environment Variables](#environment-variables)
14. [Internationalization (i18n)](#internationalization-i18n)
15. [Payments (Stripe)](#payments-stripe)
16. [Deployment](#deployment)
17. [Useful Docs](#useful-docs)

---

## Project Structure

```
NorthStars_Website/
├── apps/
│   └── web/                # Next.js app (migration target)
│       ├── src/
│       │   ├── app/        # Next.js App Router pages
│       │   ├── booking/    # Booking wizard
│       │   ├── catalogue/  # Package catalogue
│       │   ├── experiences/# Experiences pages
│       │   ├── components/ # Shared React components
│       │   ├── lib/        # Utilities
│       │   └── types/      # TypeScript types
│       ├── public/         # Static assets
│       ├── next.config.ts
│       ├── tailwind.config.js
│       ├── tsconfig.json
│       └── package.json
├── packages/               # Shared workspace packages
│   ├── branding/           # Brand colors, fonts, type scale
│   ├── config/             # Prettier/ESlint config
│   ├── i18n/               # Translation dictionaries
│   ├── travel-core/        # Travel domain logic (seasons, pricing)
│   └── ui/                 # Shared UI components
├── workers/
│   └── api/                # Cloudflare Workers API (orders, Stripe webhook, stats)
│       ├── src/
│       ├── test/
│       ├── migrations/
│       ├── wrangler.toml
│       └── package.json
├── assets/                 # Static site assets (CSS, JS, images)
│   ├── css/
│   ├── js/
│   └── img/
├── docs/                   # Migration & architecture docs
├── e2e/                    # Playwright end-to-end tests
├── scripts/                # Build & utility scripts
├── index.html              # Static site homepage (current production)
├── admin.html              # Static site admin page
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
└── README.md               # Static site user-facing docs
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Package manager | pnpm 12.30.1 |
| Node.js | >=22 |
| Web app | Next.js 16.5 (App Router), React 19 |
| Styling | Tailwind CSS 4 |
| Shared packages | TypeScript workspace packages |
| API | Cloudflare Workers + Workers KV |
| Testing | Vitest (unit), Playwright (e2e) |
| Linting | ESLint + TypeScript ESLint |
| Formatting | Prettier |
| Deployment (web) | Cloudflare Pages (`northstars-my`, production branch `main`) |
| Deployment (worker) | Cloudflare Workers (wrangler) |

---

## Prerequisites

- **Node.js** >= 22
- **pnpm** 12 (comes bundled with the repo via `packageManager`)
- A **Cloudflare account** (for the Workers API) – optional for local dev
- A **Stripe account** (for payments) – optional, payments fall back to WhatsApp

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

Run from the repo root:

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

The Next.js app lives in `apps/web/` and is the migration target for the static site.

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
- `booking/` – Booking wizard logic and UI
- `catalogue/` – Travel package catalogue
- `experiences/` – Experience/tour pages
- `components/` – Reusable React components
- `lib/` – Utilities, API clients, helpers
- `types/` – Shared TypeScript type definitions

The web app consumes the shared workspace packages (`@northstars/ui`, `@northstars/branding`, `@northstars/i18n`, `@northstars/travel-core`). Changes to a package are picked up automatically via pnpm workspace symlinks.

---

## Developing the Cloudflare Workers API

The API worker lives in `workers/api/` and handles:

- `POST /api/stripe-webhook` – Stripe webhook ingestion (order fulfillment)
- `GET /api/order/:ref` – Public order status lookup
- `GET /api/order/session/:id` – Order status by Stripe session
- `POST /api/event/:name` – Anonymous funnel analytics
- `GET /api/stats` – Funnel counter read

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

## The Static Site (legacy, kept for rollback)

The root directory contains the original static site (plain HTML/CSS/JS, no build step). It was the production site on GitHub Pages and is kept as a rollback; `northstars.my` now serves the Next.js export.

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

## Testing

### Unit tests (Vitest)

```powershell
# All web app tests
pnpm test

# Worker API tests (Node test runner)
pnpm test:worker

# Both
pnpm test:all
```

### End-to-end tests (Playwright)

```powershell
pnpm test:e2e
```

E2E tests live in `e2e/` and run against a built/deployed version of the site. Configure `playwright.config.ts` for your target URL.

---

## Linting & Formatting

```powershell
# Lint everything
pnpm lint

# Format with Prettier
pnpm format

# Check formatting (CI-friendly)
pnpm format:check
```

Prettier config is shared via `@northstars/config/prettier`. ESLint config is at the root (`eslint.config.mjs`) and extends Next.js and TypeScript rules.

---

## Type Checking

```powershell
# Check shared packages + web app
pnpm typecheck
```

TypeScript project references are configured in `tsconfig.packages.json` for the shared packages and `apps/web/tsconfig.json` for the web app.

---

## Environment Variables

### Web app (`apps/web/.env.local`)

See `apps/web/.env.example`. Typical variables:

```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:8787
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Worker API (`workers/api/.dev.vars`)

See `workers/api/.dev.vars.example`. Typical variables:

```
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_SECRET_KEY=sk_test_...
KV_NAMESPACE_ID=...
```

Production Worker secrets are set with `wrangler secret put` (not committed to git).

---

## Internationalization (i18n)

Arabic is the source language; English and Malay are target locales.

- **Web app (`apps/web/`)**: translations via `@northstars/i18n` package
- **Static site**: dictionaries in `assets/i18n/en.js`, `assets/i18n/ms.js`; engine in `assets/js/i18n.js`

To add a new locale to the static site:
1. Add the locale code to `LOCALES` in `assets/js/i18n.js`
2. Create `assets/i18n/<code>.js` with the same keys as the Arabic source
3. Add the script tag to the pages

The language switcher in the top bar builds itself from the registry. Note: static site translations are client-side only, so search engines index the Arabic version.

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

---

## Deployment

### Web app (Next.js)

The Next.js app is the production site on `northstars.my` (Cloudflare Pages).

```powershell
pnpm build
# Deploy the static export (apps/web/out) to Cloudflare Pages:
pnpm exec wrangler pages deploy apps/web/out --project-name northstars-my --branch main
```

### Worker API

```powershell
cd workers/api
pnpm deploy
```

Requires Cloudflare authentication (`wrangler login`).

### Static site (current production)

```powershell
git add .
git commit -m "Update website"
git push
```

Publishes from `main` branch root to GitHub Pages (northstars.my).

---

## Useful Docs (in `docs/`)

| Doc | Description |
|-----|-------------|
| `architecture-recommendation.md` | Target architecture for the migration |
| `business-model.md` | Segments, package ladder, payment schemes |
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

---

## Contributing

1. Create a feature branch from `main`
2. Make changes, run `pnpm typecheck`, `pnpm lint`, `pnpm format`
3. Run relevant tests (`pnpm test` or `pnpm test:worker`)
4. Open a pull request
5. For static site changes, also test locally with `python -m http.server 8765`

For questions about the migration, see `docs/migration-handoff.md` and `docs/cutover-plan.md`.