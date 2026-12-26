# agent.md – context for AI assistants working on this project

This file helps any AI tool (in any chat) work on this repo safely and consistently.
It must NEVER contain secrets – only where to find them.

> **Pending work:** always read `PENDING.md` at the start of a session. It lists open
> tasks (owner-blocked and AI-doable). When you finish one, move it to the
> "Completed" section there with the date. Never delete an item without recording why.
>
> **Services registry:** `USED_SERVICES.md` lists every service the project depends
> on and where each credential is stored. Update it when a service is added or removed.

## Project

**Alyafie Group** – multi-business website for an Arabic-first group based in
Kuala Lumpur, Malaysia. Live: https://alyafie.my (Cloudflare Pages).
Admin panel: https://alyafie.my/admin/. API: https://alyafie.my/api/*.

**Group structure:** the mother company **Alyafie Group** is owned and led by
**Yusof Nasir Al-Gharamah** (founder & CEO) and owns four businesses with
independent revenue:

- **NorthStar Travel** – `/` (travel agency: packages, guide, booking)
- **Al-Gharamah Medical Tourism** – `/medical/` (medical tourism: Malaysian hospitals, health screening & treatment packages, visa, stay, Arabic companion)
- **Alyafie eCommerce** – `/ecommerce/` (umbrella: **Alyafie Online Store** plus the Al-Gharamah grocery with its physical storeroom and dropshipping; the Al-Gharamah restaurant is at `/restaurant/`) – see `docs/business-guidelines.md`
- **Yusof Ventures** – `/ventures/` (business partnership, company setup, consulting, and second-home scouting / MM2H — "Venture & Second Home")

The group overview is `/group/`. Staff of one company do not expect revenue from the others.

## Stack

| Layer | Technology |
|-------|-----------|
| Public website + admin | Next.js App Router, static export (`apps/web/`) |
| API Worker | Cloudflare Workers + Workers KV + D1 (`workers/api/`) |
| Shared packages | TypeScript workspace packages (`packages/`) |
| Package manager | pnpm 12 |
| Node.js | >=22 |

## Repo layout

### `apps/web/` (Next.js, static export)
- `src/app/` – App Router routes, including `admin/`
- `src/booking/` – booking wizard state
- `src/catalogue/` – Travel catalogue (single source of truth for products and Payment Links)
- `src/components/` – shared React components (`travel/`, `corporate/`, `admin/`, …)
- `src/experiences/` – page experiences (travel, ecommerce, ventures, group, legal…)
- `src/lib/` – metadata, JSON-LD, helpers
- `src/workers/` – Khadem Zurbian Web Worker protocol and implementation
- `public/` – `_headers`, `_redirects`, robots, sitemap, brand assets, staff PWA

### `workers/api/` (Cloudflare Worker)
- `src/worker.mjs` – all admin, orders, leads, stock, reports, analytics, chat/calls endpoints
- `test/worker.test.mjs` – Worker tests (node:test)
- `migrations/` – D1 schema migrations
- `wrangler.toml` – deployment config (bindings, cron)
- `wrangler.e2e.toml` – local dev config (no remote bindings)
- `.dev.vars.example` – local dev vars example

### `packages/`
- `branding/` – brand definitions and the per-business email matrix
- `i18n/` – AR/EN/MS dictionaries and translation helper
- `travel-core/` – seasons, pricing, deposits, currency, references
- `ui/` – shared React components
- `config/` – shared Prettier/ESLint config

## Email architecture

Every business owns `info`, `sales` and `contact` mailboxes; the Group uses
`group@` for everything. The matrix lives in `packages/branding/src/index.ts`
(`EMAILS`, `GROUP_EMAIL`) and is mirrored in the Worker
(`BUSINESS_EMAILS`, `businessEmail()`, `senderFor()`). Cloudflare's send binding
allowlist is in `workers/api/wrangler.toml`. Full details:
`docs/email-architecture.md`.

## Business units

Staff belong to one business unit (`admin_users.business`: `group`, `travel`,
`ecommerce`, `ventures`). Department chat channels, calls and mailboxes are
scoped to it; the two Supreme Leaders (super admins) can reach every unit.
Assign people on `/admin/users/`. The Group unit uses `group@northstars.my`.

## Access control (RBAC)

Roles set defaults – `super_admin` (everything, bypasses overrides), `admin`,
`staff` – and per-user overrides live in `user_permissions`. The Supreme
Leaders tick individual permissions on `/admin/users/` (Permissions button);
overrides can both grant and deny. Nobody can change their own role or
permissions, a Supreme Leader's permissions cannot be edited, and role changes
stay super-admin only. A delegated manager can never exceed their own
authority (no granting permissions they do not hold, no promoting anyone to
Supreme Leader, no deleting or editing a Supreme Leader). The catalogue is
`PERMISSION_KEYS` in `worker.mjs`, mirrored in
`apps/web/src/lib/permissions.ts`. Full record: `docs/access-control.md`.

## In-house assistant (Khadem Zurbian)

- UI: `apps/web/src/components/chin-chao/chin-chao-chat.tsx`
- Server: `POST /api/chin-chao` in `workers/api/src/worker.mjs` using Workers AI
  `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- Prompt and data: `apps/web/src/data/chinChaoPrompt.ts`, `packages.ts`,
  `storeProducts.ts`, `navigationTargets.ts`, `company.ts`, `knowledgeVault.ts`,
  `chatFaq.ts`.
- Language-specific prompts (Arabic-only for `/`, English-only for `/en/` and `/ms/`),
  local greeting fast-path and leader facts, typo-tolerant knowledge retrieval,
  and Arabic stripping on non-Arabic pages.
- Common visitor FAQ intents (`chatFaq.ts`) are answered instantly on the client
  (fuzzy, Arabic-normalized) without a Workers AI call — including polite
  handling for romantic/sensitive messages — and are also part of the vault
  used by the model.
- Full record: `KHADEM_ZURBIAN_CHATBOT.md`.

### Keeping the chatbot's knowledge current (required)

The assistant's knowledge vault is generated from the website data, and
`docs/knowledge/website.md` is its committed snapshot. Whenever you change
something the vault covers, do it in the same change:

| Change | Source |
| --- | --- |
| Package/service, price, summary | `apps/web/src/data/packages.ts` |
| Store product, price, link | `apps/web/src/data/storeProducts.ts` |
| Page or navigation target | `apps/web/src/data/navigationTargets.ts` |
| Company, CEO, leaders, address | `apps/web/src/data/company.ts` |
| Mailbox addresses | `packages/branding/src/index.ts` |
| Policies or other prose facts | `apps/web/src/data/knowledgeVault.ts` |
| Common FAQ intents / instant answers | `apps/web/src/data/chatFaq.ts` |

Then regenerate the snapshot and commit it:

```powershell
$env:UPDATE_KNOWLEDGE = '1'; pnpm exec vitest run knowledgeVault
```

Never edit `docs/knowledge/website.md` by hand. `pnpm test` fails when the
snapshot is stale or when a package/product/page is missing from the vault, so a
forgotten update cannot reach production silently. If you change the chatbot's
behaviour or model, update `chinChaoPrompt.ts` and `KHADEM_ZURBIAN_CHATBOT.md`
too.

## Credentials – LOCATIONS ONLY (never copy values into files or chat)

| Service | Where | Notes |
| --- | --- | --- |
| GitHub | Windows Credential Manager `git:https://github.com` | used automatically by git |
| Cloudflare | Windows Credential Manager `git:https://api.cloudflare.com` | username = Cloudflare account email, password = Global API Key |
| Stripe | `C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` | LIVE secret key (`sk_live_...`) – handle with care |

Safe retrieval pattern (capture into a variable, never echo):

```powershell
$lines = ("protocol=https`nhost=api.cloudflare.com`n`n" | git credential-manager-core get) -split "`n"
$email = ($lines | Where-Object { $_ -like 'username=*' }) -replace '^username=', ''
$key   = ($lines | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
# use "$email" / "$key" in API headers; do NOT print them
```

Rules:
- Never commit or print API keys, webhook secrets or tokens.
- Never put secrets in the website files (they are public).
- Stripe webhook signing secret lives only in the Worker secret `STRIPE_WEBHOOK_SECRET`.

## Stripe – you HAVE API access in this project

A live Stripe secret key is available at
`C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (see the table above).
Use it to read/create Stripe objects via `https://api.stripe.com/v1/...`
(`Authorization: Bearer <key>`). Read it into a variable and never print it:

```powershell
$key = (Get-Content -LiteralPath 'C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key' -Raw).Trim()
$headers = @{ Authorization = "Bearer $key" }
```

Payment architecture:
- Fixed Payment Links: `PAYMENT_LINKS` in `apps/web/src/catalogue/index.ts`.
- Dynamic checkout: `POST /api/checkout`; `stripeKeyFor(pkgId)` reads
  `config:stripe_key_<thread>` (`travel` or `ecommerce`; `services-*` maps to
  `ecommerce`) then falls back to `config:stripe_key`.
- Webhook: `/api/stripe-webhook` verifies `STRIPE_WEBHOOK_SECRET` or
  `config:stripe_webhook_secret_<thread>` and stores paid orders in KV.
- Tooling: `stripe-packages.json` + `create-stripe-links.ps1` create
  Product/Price/Payment Link objects via the Stripe API.

Sandbox testing (test mode, no real money):
- Test card: `4242 4242 4242 4242`, any future expiry, any CVC; FPX banks are simulated.
- No Stripe **test** API key is stored on this machine. For sandbox API calls, create
  one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:
- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum amount.
- Fixed-amount links cannot reflect seasonal surcharges → the wizard falls back to WhatsApp during peak seasons.
- Test links (`buy.stripe.com/test_...`) and live links are different objects – keep live ones only.
- The Stripe webhook endpoint is configured for `checkout.session.completed` and
  `checkout.session.async_payment_succeeded`.

## Cloudflare – you HAVE API access in this project

A Cloudflare Global API Key is stored in Windows Credential Manager under
`git:https://api.cloudflare.com` (see the credentials table above: username =
Cloudflare account email, password = Global API Key). AI tools can use it with
`wrangler` (`wrangler login`, `wrangler pages deploy`, `wrangler deploy`) or with
direct Cloudflare API calls to `https://api.cloudflare.com/v4/...`
(`Authorization: Bearer <key>` or `X-Auth-Email` + `X-Auth-Key` headers).

For **non-interactive wrangler use, set `CLOUDFLARE_EMAIL` + `CLOUDFLARE_API_KEY`**
— the Global API Key pair is accepted as-is (no `CLOUDFLARE_API_TOKEN` needed).
**Always use the global wrangler** (`%APPDATA%\npm\wrangler.cmd`); the repo's
`workers/api/node_modules/wrangler` install is broken. See "Routing &
deployment" at the end of this file for the exact PowerShell commands.

Retrieve it into a variable and never print it:

```powershell
$lines = ("protocol=https`nhost=api.cloudflare.com`n`n" | git credential-manager-core get) -split "`n"
$email = ($lines | Where-Object { $_ -like 'username=*' }) -replace '^username=', ''
$key   = ($lines | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
# use "$email" / "$key" for Cloudflare API access; do NOT print them
```

Never commit or print the Global API Key.

## Admin panel

Next.js app at `apps/web/src/app/admin/`, live at `https://alyafie.my/admin/`.
OTP email login and RBAC (super_admin / admin / staff).

UI: shared `AdminShell` (`apps/web/src/components/admin/admin-shell.tsx`) with a
grouped collapsible sidebar, sticky top bar, account menu, AR/EN + dark-mode
toggles, command palette (`Ctrl/⌘+K` or `/`), mobile drawer and permission-aware
navigation. See `docs/design-system.md` §7a.

First-party analytics: `apps/web/src/lib/analytics.ts` + `analytics-tracker.tsx`
(consent-gated, auto page views/scroll/engagement/outbound clicks + GA4/Meta
pixel bridge) → `POST /api/collect` → D1 `analytics_events` /
`analytics_sessions` → `GET /api/admin/analytics/overview` → `/admin/analytics/`.
Event catalogue, privacy rules and schema: `docs/analytics.md`.

Site-wide typography (public pages and admin) is **Sora** (display) +
**Manrope** (body) loaded in
`apps/web/src/components/corporate/root-document.tsx`; Arabic glyphs fall back
to Cairo / Tajawal (declared in the `@theme` font stacks of `globals.css`).

| Page | Path | Description |
|------|------|-------------|
| Dashboard | `/admin/dashboard/` | KPI stats, recent orders, API health |
| Assistant | `/admin/assistant/` | On-device WebGPU assistant (AR/EN/MS, voice) |
| Social media | `/admin/social/` | AI social media coordinator & manager (local Qwen3.5 4B): generate drafts → edit → queue/publish (uses `/admin/social/posts`) |
| Login | `/admin/login/` | OTP email login with rate limiting and lockout |
| Orders | `/admin/orders/` | Orders + leads, detail, status lifecycle, notes, search, export |
| Reports | `/admin/reports/` | Daily funnel reports, WhatsApp share, print, delete (super_admin) |
| Analytics | `/admin/analytics/` | First-party site analytics: KPIs, traffic, funnel, acquisition, pages, devices, countries, products, events, realtime |
| Stock | `/admin/stock/` | Stock CRUD, history, low-stock alerts |
| Products | `/admin/products/` | Store catalogue, variants, photos, discounts, review moderation |
| Store | `/admin/ecommerce/` | KPIs, funnel, reconciliation, QR, social queue, site settings |
| Users | `/admin/users/` | Users, roles, activation, alias |
| Audit Log | `/admin/audit/` | Admin actions with filters and pagination |
| Sessions | `/admin/sessions/` | Active sessions, revoke |
| Profile | `/admin/profile/` | Name, photo, backup codes, session revoke |
| Customers | `/admin/customers/` | Orders + leads aggregated by customer |
| Chat | `/admin/chat/` | 1:1 chat between admin users |
| Inquiries | `/admin/inquiries/` | Quote leads, email reply, WhatsApp links |

Auth: OTP email login (Resend), 5 wrong codes → 15-minute lockout, sliding
24-hour session with a 15-minute warning, RBAC enforced in the Worker.

**Admin mode on public pages:** once the stored admin session is verified via
`/api/admin/auth/me` (`lib/site-admin.ts` + `components/site-admin/`), the
public site shows a floating admin bar (Edit page, edit-content link, share
sheet, admin panel link) and inline product editing on product pages/cards
(Modify product: fields, photos, variants, share). **Edit page** (requires
`settings.manage`) turns on the full-site visual editor: click any text block
or content photo in `<main>` to edit it; overrides live in D1
`content_overrides` (migration `009_content_overrides.sql`, per path + locale)
via `/api/admin/content` (`GET`/`PUT`) and `/api/admin/content/image` (R2
upload), and are read publicly from `GET /api/content?scope=`. Visitors never
see the controls; server RBAC still gates every write.

**Customer accounts (public users):** separate from admin RBAC. The parent
header shows **دخول العملاء / Customer login** next to the Admin/Staff login
(`components/customer/customer-account-button.tsx` → `CustomerAuthModal`) and
switches to the signed-in email + sign-out menu. APIs: `/api/auth/register`,
`/api/auth/login`, `/api/auth/recover` (recovery-code password reset, rotates
the code, revokes sessions), `/api/auth/logout`, `/api/profile`,
`/api/profile/password`. Passwords/recovery codes are hashed in D1 `users`;
sessions are HttpOnly cookies (`sessions` table). Sign-in/out fires
`ns-customer-session` so the quote form updates live.

## Worker routes

> **Full route map: `docs/api-map.md`** – every endpoint (public, admin,
> staff) with its method and permission. The list below is the short version.

### Public
- `POST /api/stripe-webhook` – Stripe webhook, stores paid orders by booking reference + checkout session
- `GET /api/order/:ref` / `GET /api/order/session/:id` – public payment status (paid/ref/amount/currency only)
- `POST /api/event/:name` – anonymous funnel counter
- `GET /api/stats` – funnel counters
- `POST /api/lead` – quote lead (stored in KV, emailed to the selected business inbox)
- `POST /api/visit` / `GET /api/visitors` – country visitor counter (no IP stored)
- `POST /api/track` – daily funnel aggregates

### Admin (RBAC: super_admin/admin/staff)
- Orders: `GET /api/admin/orders`, `GET /api/admin/orders/:ref`,
  `PUT /api/admin/orders/:ref/status`, `POST /api/admin/orders/:ref/receipt`,
  `POST /api/admin/orders/:ref/refund` (super_admin)
- Reports: `GET /api/admin/reports`, `POST /api/admin/reports/run`,
  `DELETE /api/admin/reports/:date` (super_admin),
  `GET/PUT /api/admin/reports/settings`
- Stats: `GET /api/admin/stats`, `GET /api/admin/stats/revenue`
- Analytics: `POST /api/collect` (public, consent-gated first-party events),
  `GET /api/admin/analytics/overview?days=28` (reports.view) – see `docs/analytics.md`
- Stock: `GET /api/admin/stock`, `POST /api/admin/stock`,
  `PUT/DELETE /api/admin/stock/:id`, `GET /api/admin/stock/history`,
  `POST /api/admin/stock/adjust`, `GET/PUT /api/admin/alerts/low-stock`
- Users: `GET/POST /api/admin/users`, `PUT/DELETE /api/admin/users/:id`,
  `POST /api/admin/users/:id/send-otp`- Auth/sessions: `GET/PUT /api/admin/auth/me`, `POST /api/admin/auth/refresh`,
  `GET/POST /api/admin/auth/backup-codes`,
  `GET /api/admin/sessions`, `DELETE /api/admin/sessions/:id`
- Audit/security: `GET /api/admin/audit`,
  `GET/PUT /api/admin/security/ip-allowlist`
- Health: `GET /api/admin/health`

### Staff chat & calls (WebRTC)
- Threads/messages: `GET/POST /api/admin/staff/threads`,
  `GET/POST /api/admin/staff/messages`, archive/unarchive,
  `POST /api/admin/staff/inquiries/reply`
- Calls: `POST /api/admin/staff/calls`, `GET /api/admin/staff/calls/incoming`,
  `GET /api/admin/staff/calls/:id`, and `offer` / `answer` / `status` / `ice`
- Call rooms: `GET/POST /api/admin/staff/call-rooms`,
  `GET /api/admin/staff/call-rooms/:id`,
  `PUT /api/admin/staff/call-rooms/:id/status|delete`,
  peers and ICE under `/api/admin/staff/call-rooms/:id/peers/...`

## Routing & deployment

- `northstars.my/*` → Cloudflare Pages project `northstars-my` (Next.js static export)
- `northstars.my/api/*` → Cloudflare Worker `northstar-api`

### Deploy commands (verified 2026-12-24)

Wrangler 4 **accepts the Global API Key** — no `CLOUDFLARE_API_TOKEN` is needed,
and do NOT try to create a token with the Global API Key (that endpoint is not
available to it). The env var names matter:

- ✅ `CLOUDFLARE_EMAIL` + `CLOUDFLARE_API_KEY` → works (Global API Key pair)
- ❌ `CLOUDFLARE_AUTH_EMAIL` → ignored by Wrangler (it then demands a token)

```powershell
# load the Global API Key from Windows Credential Manager (never print it)
$cred = ("protocol=https`nhost=api.cloudflare.com`n`n" | git credential-manager-core get) -split "`n"
$env:CLOUDFLARE_EMAIL   = ($cred | Where-Object { $_ -like 'username=*' }) -replace '^username=', ''
$env:CLOUDFLARE_API_KEY = ($cred | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''

$W = "$env:APPDATA\npm\wrangler.cmd"          # use the GLOBAL wrangler

# 1. Site (Pages) — rebuild first, then deploy the static export
pnpm build
& $W pages deploy apps/web/out/ --project-name=northstars-my --branch=main

# 2. API Worker — run from workers/api (wrangler.toml lives there)
cd workers/api
& $W deploy

# 3. D1 (remote): apply a migration or inspect tables
& $W d1 execute northstar-admin --remote --file=migrations/002_customer_auth.sql
& $W d1 execute northstar-admin --remote --command "SELECT name FROM sqlite_master WHERE type='table'"
```

Notes for future sessions:

- ⚠️ The repo's local `workers/api/node_modules/wrangler` is **broken**
  (`Cannot find module .../workers/wrangler.js`). Always use the **global**
  `%APPDATA%\npm\wrangler.cmd` (or `npx wrangler` from the repo root, which
  resolves a working copy).
- PowerShell 5.1 does not support `&&`; chain with `;` or put commands on
  separate lines.
- After deploying, sanity-check: Pages loads (`https://alyafie.my/`),
  `GET https://alyafie.my/api/profile` → `401 {"error":"not_authenticated"}`.

### Schema gotcha (`ensureSchema`)

`ensureSchema()` splits one big SQL template literal on `;` and runs each
statement. **Never put JS `//` comments inside that template** — SQLite rejects
them, the whole `ensureSchema()` throws, and `ensureSchemaOnce()` swallows the
error silently. Result: newly-added tables are never created and any route that
touches them answers `400 {"error":"invalid payload"}`. Use `--` SQL comments
instead. If a new D1 route returns `invalid payload` right after deploy, check
the tables with `d1 execute ... "SELECT name FROM sqlite_master WHERE type='table'"`.
