# Migration Handoff – read this first in a new session

> **Historical record.** This document captures the migration session. The legacy
> static site has since been retired. For current state read `README.md`,
> `agent.md` and `docs/access-control.md`.

Last updated: end of the long migration session · Repository: `mynorthstars/mynorthstars.github.io`
Working folder: `C:\Users\fucha\Desktop\Maryam\NorthStars_Website`

## Where we are

- **Branch:** `migration/nextjs` · **Last commit:** `c007605`
- **Production is untouched:** `main` still serves the legacy static site on GitHub Pages
  (`northstars.my`), with the Cloudflare Worker on `/api/*`. Nothing was deployed or merged.
- The Next.js migration lives entirely on the migration branch.

## Architecture in the branch

```
apps/web/                 Next 16 (App Router) + React 19 + TS strict, static export (out/)
  src/app/(ar)/           Arabic default routes (root URLs kept)
  src/app/(en)/en/…       English routes via one catch-all page
  src/app/(ms)/ms/…       Malay routes
  src/catalogue/          Single product source (22 packages + 15 services, 28 bookable)
  src/booking/            Booking domain (types, wizard logic, use-booking)
  src/components/travel/  Travel shell, sections, booking wizard UI
  src/components/corporate/ Corporate shell (parent header + business tabs)
  src/experiences/        One experience per page (travel, medical, ecommerce, ventures, group, legal, guide…)
packages/                 branding · i18n · travel-core · ui · config
workers/api/              The existing Cloudflare Worker (unchanged logic) + wrangler configs
e2e/                      Playwright: new app, legacy baseline, parity suites
docs/                     Architecture, inventory, specs, cutover plan (see below)
```

Corporate hierarchy: **NorthStars by Alyafie Group** (parent) → NorthStar Travel,
Al-Gharamah Medical Tourism, NorthStar eCommerce, NorthStar Ventures (siblings).
Travel is the default business.

## Immediate outstanding work (in priority order)

1. **Travel-guide EN/MS translations (the only red test).**
   `e2e/translations.spec.ts` fails for `/en/travel-guide/` and `/ms/travel-guide/`.
   Some strings rendered by `apps/web/src/experiences/travel-guide-experience.tsx` are
   missing from `packages/i18n/dictionaries/en.json` and `ms.json`.
   Fix: run `pnpm exec playwright test e2e/translations.spec.ts --project=desktop`,
   take the reported Arabic strings, add EN/MS entries to both dictionaries (keep the
   two files in sync – a unit test enforces parity), rebuild, rerun.
2. Stripe TEST-mode verification (needs owner credentials – see below).
3. Legal text review by the owner/lawyer before `/privacy/` and `/terms/` become canonical.
4. Affiliate IDs (Booking.com, Klook, Agoda) when the accounts are active – the guide keeps
   the exact legacy URLs meanwhile.
5. Admin panel: authentication review is complete (OTP + RBAC, no Cloudflare Access).
6. Production cutover – only with explicit owner approval (`docs/cutover-plan.md`).

## Owner-dependent items (asked once, recorded here)

- Stripe TEST-mode secret key (and test webhook secret) for payment verification.
- Legal approval of privacy/terms text.
- Affiliate account IDs.
- Cloudflare Access decision for the admin panel.
- Explicit production deployment approval.

## Test status at handoff

- Unit (Vitest): **110 passed** · Worker (node:test): **12 passed**
- Playwright: **297 passed, 2 failed** (the travel-guide locale checks above)
- ESLint / Prettier / strict TypeScript: clean
- Commands: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`,
  `pnpm test:worker`, `pnpm build`, `pnpm test:e2e`

## Environment gotchas (learned the hard way)

- **Never edit UTF-8 files with PowerShell** `Get-Content`/`Set-Content` – Arabic gets
  corrupted. Use the editor or Node.
- PowerShell execution policy blocks `npm.ps1`/`pnpm.ps1` – call `npm.cmd`/`pnpm.cmd`.
- Node/pnpm were installed with winget during the session; a fresh shell may need:
  `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
- Tailwind v4 + Turbopack: `@theme` must live in `apps/web/src/app/globals.css`, and class
  detection uses the inline modifier `@import 'tailwindcss' source('../../../../')`.
- Windows static export writes RSC segment files into nested folders (upstream Next bug).
  `scripts/fix-rsc-segments.mjs` runs after every build and is a no-op on Linux.
- Playwright: wait for `[data-ready="true"]` before interacting with the booking wizard.
- Cloudflare preview (isolated, Workers-based Pages): site
  `https://northstars-preview.northstars-my.workers.dev`, API
  `https://northstar-api-preview.northstars-my.workers.dev` (own KV namespace, no
  production route). Credentials live in Windows Credential Manager – never print them.

## Credentials – locations only, never values

| Service | Where |
| --- | --- |
| GitHub | Windows Credential Manager `git:https://github.com` |
| Cloudflare | Windows Credential Manager `git:https://api.cloudflare.com` |
| Stripe live key | `C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (NEVER in the repo) |
| Admin token | Workers KV `config:admin_token` (+ gitignored local file) |
| Preview admin token | Workers secret of `northstar-api-preview` (+ gitignored local file) |

## Key documents

`docs/architecture-recommendation.md` · `docs/travel-inventory.md` ·
`docs/travel-wizard-spec.md` · `docs/travel-booking-boundary.md` ·
`docs/design-system.md` · `docs/cutover-plan.md` ·
`docs/migration-phase-1.md` · `agent.md` · `PENDING.md` · `USED_SERVICES.md`

## Suggested first message in the new chat

> Read `docs/migration-handoff.md` and continue the migration on `migration/nextjs`:
> fix the travel-guide EN/MS translations first, then continue with the outstanding list.
