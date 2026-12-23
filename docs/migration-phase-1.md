# Migration Phase 1 – Monorepo foundation & Worker baseline

> **Historical record.** The migration is complete and the legacy static site is
> retired. Current state: `README.md`, `agent.md`, `docs/access-control.md`.

Status: **Completed on `migration/nextjs`** (local branch, not pushed)
Date: 2025-12-21

## Baseline

- Tag `baseline-migration` → commit `9246ccb12526881284633967112c87e24a040044`
  (verified corporate shell + tests in the browser before tagging).
- `main` holds the committed baseline; **nothing was pushed**, so the live
  GitHub Pages deployment is unchanged.

## What Phase 1 delivered

| Area | Result |
| --- | --- |
| Workspace | pnpm 12.30.1 monorepo (`apps/*`, `packages/*`, `workers/*`), lockfile committed |
| Toolchain | Node LTS 26.15.1 installed via winget (owner-approved), TypeScript 7.1.2 |
| Next.js foundation | `apps/web` – Next 16.5.3 App Router, React 19.3.1, TS strict, static export (`output: 'export'`, `trailingSlash: true`) |
| Route structure | `/` (Travel), `/ecommerce/`, `/ventures/`, `/group/` placeholders mirroring the corporate architecture |
| Worker in monorepo | `workers/api/src/worker.mjs` (moved with `git mv`, history preserved), `wrangler.toml`, `.dev.vars.example`, Wrangler 4.176.0 |
| Worker tests | 11 baseline tests (`node --test`), real Worker source with mocked KV/secrets/fetch |
| CI | `.github/workflows/ci.yml` – pnpm install, typecheck, test, build on `main`, `migration/**` and PRs |
| Environment config | `apps/web/.env.example`, `workers/api/.dev.vars.example`, `.gitignore` for env files |

## Verification results

- `pnpm typecheck` → exit 0
- `pnpm test` → 11 pass, 0 fail
- `pnpm build` → static export of `/`, `/ecommerce`, `/group`, `/ventures`, `/_not-found`
- Static export served locally and validated in the browser:
  - direct navigation to `/ecommerce/` → OK
  - refresh on a nested route → OK
  - client-side navigation (no full reload, marker preserved) → OK
  - deep link `/group/` → OK
- Legacy site smoke test before the baseline commit: parent header, 3 business
  tabs, Travel default, wizard with 26 packages, 3 languages, tab switching,
  zero console errors.

## Worker compatibility status

- Source code **unchanged** – only relocated. API routes, KV keys, Stripe
  webhook verification and admin auth are exactly as deployed.
- Deployment config is new and has **not** been deployed. `compatibility_date`
  in `wrangler.toml` must be aligned with the production Worker before the first
  `wrangler deploy`.
- Tests run the Worker in a VM with mocked bindings, not in workerd. Runtime-level
  integration tests (wrangler dev / miniflare) are a later refinement.

## Discovered problems and deviations

- **No Node.js on the machine** – installed Node LTS via winget with owner approval.
- **PowerShell execution policy** blocks `npm.ps1`/`pnpm.ps1` – use `.cmd` shims or a
  process-scoped bypass.
- **pnpm v10+ blocks dependency build scripts** – `esbuild`, `workerd`, `sharp`
  approved in `pnpm-workspace.yaml`.
- **ESLint deferred**: no lint script was added in Phase 1 (Next 16 flat-config
  setup is better introduced together with `packages/config` in Phase 2).
  CI currently gates on typecheck, tests and build.
- **CI not yet executed on GitHub** – the workflow is committed locally only;
  it runs once the branch is pushed.
- **CORS**: the Worker only allows `https://northstars.my`, so preview
  deployments (`*.pages.dev`) cannot call the API yet – addressed in Phase 5.

## Before Phase 2

1. Push `migration/nextjs` (or the baseline) so CI runs on GitHub.
2. Confirm the production `compatibility_date` of the Worker.
3. Approve the Phase 2 scope: shared packages (`ui`, `branding`, `i18n`,
   `travel-core`) and the ESLint/Prettier config package.
