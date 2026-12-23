# Development Guide

NorthStars by Alyafie Group website monorepo: a Next.js site (`apps/web`), a Cloudflare Worker API
(`workers/api`) and shared TypeScript packages (`packages`).

Live site: **https://northstars.my** (Cloudflare Pages, Next.js static export)

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Tech Stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Getting Started](#getting-started)
5. [Available Scripts](#available-scripts)
6. [Developing the Next.js App](#developing-the-nextjs-app)
7. [Developing the Cloudflare Workers API](#developing-the-cloudflare-workers-api)
8. [Shared Packages](#shared-packages)
9. [Testing](#testing)
10. [Linting & Formatting](#linting--formatting)
11. [Type Checking](#type-checking)
12. [Environment Variables](#environment-variables)
13. [Internationalization (i18n)](#internationalization-i18n)
14. [Email Architecture](#email-architecture)
15. [Payments (Stripe)](#payments-stripe)
16. [Deployment](#deployment)
17. [Useful Docs](#useful-docs)

---

## Project Structure

```
NorthStars_Website/
├── apps/
│   └── web/                # Next.js site (public pages + /admin)
│       ├── src/
│       │   ├── app/        # App Router pages
│       │   ├── booking/    # Booking wizard
│       │   ├── catalogue/  # Travel catalogue (single source of truth)
│       │   ├── experiences/# Page experiences
│       │   ├── components/ # Shared React components
│       │   ├── lib/        # Utilities, metadata, JSON-LD
│       │   └── types/      # TypeScript types
│       ├── public/         # Static assets, _headers, _redirects
│       ├── next.config.ts
│       └── package.json
├── packages/               # Shared workspace packages
│   ├── branding/           # Brands + email matrix
│   ├── config/             # Prettier/ESLint config
│   ├── i18n/               # Translation dictionaries
│   ├── travel-core/        # Travel domain logic
│   └── ui/                 # Shared UI components
├── workers/
│   └── api/                # Cloudflare Workers API
│       ├── src/
│       ├── test/
│       ├── migrations/
│       ├── wrangler.toml
│       └── package.json
├── docs/                   # Architecture & governance docs
├── e2e/                    # Playwright end-to-end tests
├── scripts/                # Build & utility scripts
├── package.json            # Root workspace config
├── pnpm-workspace.yaml
└── README.md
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
| API | Cloudflare Workers + Workers KV + D1 |
| Testing | Vitest (unit), node:test (Worker), Playwright (e2e) |
| Linting | ESLint + TypeScript ESLint |
| Formatting | Prettier |
| Deployment (web) | Cloudflare Pages (`northstars-my`, production branch `main`) |
| Deployment (worker) | Cloudflare Workers (wrangler) |

---

## Prerequisites

- **Node.js** >= 22
- **pnpm** 12 (declared via `packageManager`)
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

Then edit `.env.local` and `.dev.vars` with your local values (see
[Environment Variables](#environment-variables)).

---

## Available Scripts

Run from the repo root:

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start Next.js dev server (`apps/web`) |
| `pnpm build` | Build Next.js site for production |
| `pnpm typecheck` | TypeScript check on packages + web app |
| `pnpm test` | Run Vitest unit tests |
| `pnpm test:worker` | Run Worker API tests |
| `pnpm test:all` | Run both Vitest and Worker tests |
| `pnpm test:e2e` | Run Playwright end-to-end tests |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format with Prettier |
| `pnpm format:check` | Check Prettier formatting |

---

## Developing the Next.js App

The Next.js app lives in `apps/web/` and serves the public website and `/admin/`.

```powershell
# Start dev server (http://localhost:3000)
pnpm dev

# Build for production (static export)
pnpm --filter @northstars/web build

# Typecheck the web app
pnpm --filter @northstars/web typecheck
```

Key folders in `apps/web/src/`:

- `app/` – App Router routes (pages, layouts, loading/error states)
- `booking/` – Booking wizard logic and UI
- `catalogue/` – Travel catalogue and Payment Links
- `experiences/` – Page experiences
- `components/` – Reusable React components
- `lib/` – Metadata, JSON-LD, helpers
- `types/` – Shared TypeScript types

The web app consumes the shared workspace packages (`@northstars/ui`,
`@northstars/branding`, `@northstars/i18n`, `@northstars/travel-core`). Changes to a
package are picked up automatically via pnpm workspace symlinks.

The in-house assistant («خادم زربيان») is documented in
[`KHADEM_ZURBIAN_CHATBOT.md`](./KHADEM_ZURBIAN_CHATBOT.md) – prompt, model, language
handling, API contract and limits.

---

## Developing the Cloudflare Workers API

The API worker lives in `workers/api/` and handles orders, leads, stock, reports,
analytics, admin RBAC, chat and call signaling. See `agent.md` for the full route list.

```powershell
cd workers/api

# Local dev (wrangler)
pnpm dev

# Run tests (node:test)
pnpm test

# Deploy to Cloudflare
pnpm deploy
```

Requires a Cloudflare account and `wrangler` authentication (`wrangler login`).
Secrets such as `STRIPE_WEBHOOK_SECRET` are set via `wrangler secret put`.

---

## Shared Packages

Packages in `packages/` are workspace dependencies (`workspace:*`) consumed by the
web app and worker.

| Package | Purpose |
|---------|---------|
| `@northstars/branding` | Brand definitions and the per-business email matrix |
| `@northstars/config` | Shared Prettier/ESLint configs |
| `@northstars/i18n` | Translation dictionaries (AR/EN/MS) |
| `@northstars/travel-core` | Seasonal pricing, deposits, currency, travel domain logic |
| `@northstars/ui` | Shared React UI components |

To add a new shared package, create it under `packages/` with a `package.json`, add it
to the consuming package's `dependencies`, then run `pnpm install`.

---

## Testing

### Unit tests (Vitest)

```powershell
# Web app + packages
pnpm test

# Worker API tests (node:test)
pnpm test:worker

# Both
pnpm test:all
```

### End-to-end tests (Playwright)

```powershell
pnpm test:e2e
```

E2E tests live in `e2e/` and run against the built static export
(`apps/web/out`) served by `scripts/serve-out.mjs`.

The default run covers the desktop, tablet and mobile projects. Two heavy
projects are opt-in because they need extra resources (the system Chrome, a
local Worker or a ~500 MB model download):

```powershell
$env:E2E_HEAVY = '1'
pnpm test:e2e --project=chin-chao     # on-device assistant (downloads a model)
pnpm test:e2e --project=calls         # staff calls (needs the local Worker)
```

---

## Linting & Formatting

```powershell
pnpm lint
pnpm format
pnpm format:check
```

Prettier config is shared via `@northstars/config/prettier`. ESLint config is at the
repo root (`eslint.config.mjs`) and extends Next.js and TypeScript rules.

---

## Type Checking

```powershell
pnpm typecheck
```

TypeScript project references live in `tsconfig.packages.json` for the shared
packages and `apps/web/tsconfig.json` for the web app.

---

## Environment Variables

### Web app (`apps/web/.env.local`)

See `apps/web/.env.example`:

```
NEXT_PUBLIC_API_BASE_URL=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
NEXT_PUBLIC_CF_ACCESS_LOGIN_URL=
```

### Worker API (`workers/api/.dev.vars`)

See `workers/api/.dev.vars.example`. Production Worker secrets are set with
`wrangler secret put` and never committed.

---

## Internationalization (i18n)

Arabic is the source language; English and Malay are target locales. Translations are
in `packages/i18n/dictionaries/` and are consumed through `@northstars/i18n`
(`translate(source, locale)`). The Arabic string itself is the dictionary key. When you
change an Arabic source string, update its key in `en.json` and `ms.json` too.

---

## Email Architecture

Each business has its own `info`, `sales` and `contact` mailbox; the Group uses
`group@northstars.my` for everything. The matrix is defined in
`packages/branding/src/index.ts` and mirrored in the Worker. See
`docs/email-architecture.md` for the full table, Cloudflare binding and Zoho setup.

---

## Payments (Stripe)

Stripe Malaysia (FPX + cards) is wired through the Worker:

1. Fixed Payment Links live in `apps/web/src/catalogue/index.ts` (`PAYMENT_LINKS`).
2. Dynamic checkout: `POST /api/checkout` creates a Checkout Session.
3. The webhook `/api/stripe-webhook` verifies the signature and records paid orders.
4. `STRIPE_WEBHOOK_SECRET` is a Worker secret.

Until payment links are configured, the booking wizard hands orders over to WhatsApp.

Seasonal pricing rules live in `@northstars/travel-core` (`SEASONS`) – first matching
rule wins.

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

---

## Useful Docs

| Doc | Description |
|-----|-------------|
| `architecture-recommendation.md` | Target architecture |
| `business-model.md` | Segments, package ladder, payment schemes |
| `company-structure.md` | Team/org structure |
| `cutover-plan.md` | Cutover record |
| `design-system.md` | Design tokens and component standards |
| `access-control.md` | Business units, roles, permission catalog and chat scoping |
| `email-architecture.md` | Per-business mailboxes |
| `gap-analysis-architecture.md` | Architecture gaps |
| `migration-handoff.md` | Migration handoff notes |
| `migration-phase-1.md` | Phase 1 migration scope |
| `platform-governance.md` | Deployment and operations governance |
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
