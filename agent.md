# agent.md – context for AI assistants working on this project

This file helps any AI tool (in any chat) work on this repo safely and consistently.
It must NEVER contain secrets – only where to find them.

> **Pending work:** always read `PENDING.md` at the start of a session. It lists open
> tasks (owner-blocked and AI-doable). When you finish one, move it to the
> "Completed" section there with the date. Never delete an item without recording why.
>
> **Services registry:** `USED_SERVICES.md` lists every service the project depends
> on (GitHub, Cloudflare, Stripe, Resend, CallMeBot, WhatsApp API, Zoho…) and where
> each credential is stored. Update it when a service is added or removed.

## Project

Northstar Travel (نورث ستار للسياحة والسفر) – marketing + booking website for an
Arabic-first travel agency based in Kuala Lumpur, Malaysia.
Live: https://northstars.my (GitHub Pages, proxied by Cloudflare)

**Group structure** (shown on `group.html`): the mother company **NorthStars Group** is
owned and led by **Yusof Nasir Al-Bangurama** (founder & CEO) and owns three businesses with independent
revenue, each on its own path: **NorthStar Travel** (`/` – this site),
**NorthStar eCommerce** (`/ecommerce/` – store), **NorthStar Ventures**
(`/ventures/` – business partnership/consulting/restaurants). Staff of one company
do not expect revenue from the others. Old URLs `products.html` and
`partnership.html` now redirect.

## Stack

| Layer | Technology |
|-------|-----------|
| Static site | HTML/Tailwind (root `/`, GitHub Pages) |
| Admin panel | Next.js App Router (`apps/web/`) |
| API Worker | Cloudflare Workers + Workers KV + D1 (`workers/api/`) |
| Package manager | pnpm 12 |
| Node.js | >=22 |

### Static site (current production, root dir)
- `index.html` – home page (hero, services, destinations, packages, booking wizard)
- `assets/js/booking.js` – core UI, 4-step wizard, packages read from cards, seasonal pricing, Stripe links, payment plans/channels, add-ons, marketing opt-in, quote-lead form
- `assets/js/site.js` – header, mobile menu, package tabs, currency toggle, toast. Exposes `window.Northstar`.
- `assets/js/i18n.js` – language engine (AR/EN/MS)
- `assets/i18n/en.js`, `assets/i18n/ms.js` – dictionaries (keys are Arabic source text)
- `assets/css/input.css` → `assets/css/tailwind.css` via standalone Tailwind CLI
- `tailwind.config.js` – Tailwind config
- `package.json` (root) – workspace config

### Next.js admin app (`apps/web/`)
- `src/app/admin/` – dashboard, login, orders, reports, stock, users, audit, sessions, profile, chat, inquiries
- `src/components/admin/` – shared shell (`admin-shell.tsx`), stock page, users page, audit page, stock page, users page, profile page, sessions page, chat page, inquiry page, stock page
- `src/components/chin-chao/` – «خادم زربيان» (Khadem Zurbian) chatbot component
- `src/data/` – packages catalogue, navigation targets, Khadem Zurbian prompt, chin-chao fallback config (GitHub-stored backup: system prompt, model list, payment URLs, navigation whitelist)
- `src/workers/` – Khadem Zurbian Web Worker protocol and implementation

### Cloudflare Worker API (`workers/api/`)
- `src/worker.mjs` – all admin, orders, leads, stock, reports, analytics, chat signaling, reports endpoints
- `src/test/worker.test.mjs` – Worker tests (node:test)
- `migrations/` – D1 schema migrations
- `wrangler.toml` – deployment config
- `wrangler.e2e.toml` – local dev config (no remote bindings)
- `.dev.vars.example` – local dev vars example

### Routes (admin, RBAC: super_admin/admin/staff)
- `GET /api/admin/orders` – list orders + leads
- `GET /api/admin/orders/:ref` – order detail
- `PUT /api/admin/orders/:ref/status` – status lifecycle (paid→fulfilled/cancelled/refunded) + notes
- `GET /api/admin/reports` – daily reports
- `POST /api/admin/reports/run` – on-demand report generation
- `DELETE /api/admin/reports/:date` – delete daily report (super_admin)
- `GET /api/admin/reports/settings` / `PUT` – automatic report toggle
- `GET /api/admin/stats` – dashboard stats (orders, leads, revenue, low stock)
- `GET /api/admin/stats/revenue` – 30-day revenue series
- `GET /api/admin/alerts/low-stock` / `PUT` – low-stock alerts toggle
- `GET /api/admin/stock` – list stock items (admin+)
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
- `GET/POST /api/admin/auth/backup-codes` – 2FA backup codes (generate shows codes once)
- `POST /api/admin/orders/:ref/receipt` – resend booking receipt email
- `POST /api/admin/orders/:ref/refund` – initiate a Stripe refund (super_admin)
- `POST /api/admin/users/:id/send-otp` – resend login OTP (super_admin)
- `GET/PUT /api/admin/security/ip-allowlist` – admin IP allowlist (super_admin)
- `GET /api/admin/audit` – audit logs (super_admin/admin) with date filters + pagination
- `GET /api/admin/auth/me` / `PUT` – current session user + profile update
- `POST /api/admin/auth/refresh` – sliding session refresh
- `GET /api/admin/health` – DB/KV/integrations health check

### Routes (admin/calls)
- `POST /api/admin/staff/calls` – start a call (validates session membership + callee, ends stale calls)
- `GET /api/admin/staff/calls/incoming` – ringing calls for callee (2-min window)
- `GET /api/admin/staff/calls/:id` – call state
- `PUT/POST /api/admin/staff/calls/:id/offer` – set Stripe offer (caller only)
- `PUT/POST /api/admin/staff/calls/:id/answer` – set Stripe answer (callee only)
- `PUT/POST /api/admin/staff/calls/:id/status` – accepted/declined/ended
- `PUT/POST /api/admin/staff/calls/:id/ice` – exchange ICE candidates
- `GET /api/admin/staff/call-rooms` – list/create stock rooms
- `POST /api/admin/staff/call-rooms` – create stock room
- `GET /api/admin/staff/call-rooms/:id` – room details
- `PUT /api/admin/staff/call-rooms/:id/status` – activate/deactivate (super_admin)
- `PUT /api/admin/staff/call-rooms/:id/delete` – delete room (super_admin)

### Routes (public)
- `POST /api/stripe-webhook` – Stripe webhook, stores paid orders by booking reference + checkout session
- `GET /api/order/:ref` / `GET /api/order/session/:id` – public payment status (paid/ref/amount/currency only)
- `POST /api/event/:name` – anonymous funnel counter
- `GET /api/stats` – funnel counters (wizard_start, pay_online, order_whatsapp, lang_*)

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

Payment architecture in the site:
- `assets/js/booking.js` → `PAYMENT.links.byPackage` maps `"<package-id>:<mode>"`
  (mode = `full` | `deposit`) to Stripe Payment Links. Missing entry = WhatsApp fallback.
- Package IDs come from the cards: `<country>-<index>` (e.g. `malaysia-0`,
  `thailand-2`, `singapore-0`, `turkey-1`, `malaysia-6` = the RM 10 trial product).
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

**Tooling:** `stripe-packages.json` + `create-stripe-links.ps1` create Product/Price/Payment
Link for each listed package via the Stripe API (key from the temp path, never printed).
Deposits (20%) are created for packages of RM 1,000 or more.

Sandbox testing (test mode, no real money):
- Existing sandbox Payment Link: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200`
  ("Tour Package" RM 4,500 in the Stripe sandbox account).
- Test card: `4242 4242 4242 4242`, any future expiry date, any CVC; FPX banks are simulated.
- No Stripe **test API key** is stored on this machine. For sandbox API calls,
  create one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:
- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum
  amount (RM 1 was GrabPay-only, RM 10 shows cards).
- Fixed-amount links cannot reflect seasonal surcharges → the wizard falls back
  to WhatsApp during peak seasons.
- Test links (`buy.stripe.com/test_...`) and live links are different objects –
  keep live ones only.
- The Stripe webhook endpoint is configured in the Stripe dashboard/API for
  `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

## New Revenue Features (added 2026-12-20)

### Quote lead form (`#quote` section in `index.html`)
- Free quote request form captures: name, phone, email, destination, notes,
  marketing opt-in.
- Submits POST to `https://northstars.my/api/lead` (Worker endpoint).
- On success: opens WhatsApp with lead details, shows confirmation toast.
- Worker stores lead in KV as `lead:<timestamp>-<random>` and increments
  `stat:quote_request` counter.
- Frontend handler in `booking.js` (`QUOTE_ENDPOINT = '/api/lead'`).

### Add-ons in booking wizard (step 4)
- Configured in `booking.js` as `ADDONS` array: insurance (RM 120), room
  upgrade (RM 200/night), airport Fast Track (RM 80/direction), photographer
  (RM 350), extra eSIM (RM 50).
- Stored in `state.addons` (object keyed by addon ID), shown as checkboxes in
  `paymentOptionsHtml()`, added to order total and WhatsApp message.

### Marketing opt-in
- Checkbox in wizard step 4 (`wizMarketing`) and quote form (`qMarketing`).
- Stored in `state.marketingOptIn`, appended to WhatsApp order message.

### Analytics pixels (placeholders in `index.html`)
- `window.NorthstarAnalytics.metaPixelId` and `.googleTagId` — fill in your IDs.
- `nsTrackEvent('page_view')` fires on load via `/api/event/page_view`.
- Existing funnel counters: `wizard_start`, `pay_online`, `order_whatsapp`,
  `quote_request` (new), viewable at `GET /api/stats`.

### Visitor counter by country (footer)
- Footer widget `#visitorCounter` (logic in `site.js`).
- `POST /api/visit` – increments `visit:<country>` and `visit:total` in KV.
  Country comes from Cloudflare's `request.cf.country`; **no IP is stored**.
- `GET /api/visitors` – returns `{ total, countryCount, countries: [{code, count}] }`
  sorted by count. Shown as flag chips + total visits.
- Counted once per browser session (`sessionStorage['ns-visit-counted']`).
- Country names localized via `Intl.DisplayNames`; labels come from the i18n
  dictionaries (`زوّار موقعنا:`, `زيارة من`, `دولة`).

### Funnel tracking & daily reports
- `POST /api/track` with `{event}` records daily aggregates `d:<YYYY-MM-DD>:e:<event>`
  (Malaysia date, UTC+8). Events sent by the site: `visit`, `package_click`,
  `wizard_start`, `wizard_step_2/3/4`, `pay_click`, `order_whatsapp`, `lang_*`.
- `GET /api/reports?token=` (admin) – stored reports from KV `report:<date>`, plus a
  live view of today until the scheduled report is stored.
- `POST /api/reports/run?token=` (admin) – generate today's report now and attempt
  the WhatsApp send. Also the "إنشاء تقرير الآن" button in `admin.html`.
- **Scheduled report (21:00 Malaysia = 13:00 UTC):** configured via the API –
  cron trigger `0 13 * * *` on `northstar-api`. To change it:
  `PUT /accounts/<account>/workers/scripts/northstar-api/schedules` with body
  `[{"cron":"0 13 * * *"}]` (a JSON **array of objects**, not `{"crons":...}`).
  The account also needed a workers.dev subdomain (`northstars-my`), created via
  `PUT /accounts/<account>/workers/subdomain` with `{"subdomain":"..."}`.
- **WhatsApp sending** (optional until configured): the Worker sends on EVERY
  configured channel at once and records each result in the report (`channels`):
  - **Meta Cloud API**: `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, `ADMIN_PHONE` from
    Worker secrets/vars or KV `config:whatsapp_token`, `config:phone_number_id`,
    `config:admin_phone` (plus optional `WHATSAPP_TEMPLATE` /
    `config:whatsapp_template`).
  - **CallMeBot** (personal WhatsApp gateway, no Meta approval): `CALLMEBOT_KEY`
    or KV `config:callmebot_key` (+ the same `ADMIN_PHONE`). Activate by messaging
    the CallMeBot number from your own WhatsApp to receive an API key.
  Set the KV config values via the Cloudflare API to activate without a redeploy.

### PENDING owner actions

Tracked in **`PENDING.md`** (read it first). It currently covers: CallMeBot key,
WhatsApp Cloud API credentials, MOTAC licence, affiliate IDs, pixel IDs, Google
Business Profile, real photos/reviews, cron verification, more SEO pages.

## Admin panel

The admin panel is a Next.js application at `apps/web/src/app/admin/` with
OTP email login and RBAC (super_admin / admin / staff). Live at
`https://northstars.my/admin/`.

### Pages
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
| Inquiries | `/admin/inquiries/` | View quote leads, reply by email, WhatsApp links |

### Auth
- **OTP email login**: email → OTP (Resend) → verify → session token (24h TTL)
- **Rate limiting**: 5 wrong OTP codes → 15-minute lockout
- **Session refresh**: sliding 24-hour TTL with 15-minute warning before expiry
- **RBAC**: super_admin / admin / staff role hierarchy enforced in the Worker

## Cloudflare Workers API (`workers/api/`)

The Worker runs at `https://northstars.my/api/*` and handles:

### Orders & Leads
- `POST /api/stripe-webhook` – Stripe webhook, stores paid orders by booking reference
- `GET /api/order/:ref` / `GET /api/order/session/:id` – public payment status

### Funnel & Stats
- `POST /api/event/:name` – anonymous funnel counter
- `GET /api/stats` – funnel counters

### Admin (RBAC)
- `GET /api/admin/orders` – list orders + leads
- `GET /api/admin/orders/:ref` – order detail
- `PUT /api/admin/orders/:ref/status` – status lifecycle + notes
- `GET /api/admin/reports` – daily funnel reports
- `POST /api/admin/reports/run` – on-demand report generation
- `DELETE /api/admin/reports/:date` – delete daily report (super_admin)
- `GET /api/admin/reports/settings` / `PUT` – automatic report toggle
- `GET /api/admin/stats` – dashboard statistics
- `GET /api/admin/stats/revenue` – 30-day revenue series
- `GET /api/admin/alerts/low-stock` / `PUT` – low-stock alerts toggle
- `GET /api/admin/stock` – list stock items (admin+)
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
- `GET/POST /api/admin/auth/backup-codes` – 2FA backup codes (generate shows codes once)
- `POST /api/admin/orders/:ref/receipt` – resend booking receipt email
- `POST /api/admin/orders/:ref/refund` – initiate a Stripe refund (super_admin)
- `POST /api/admin/users/:id/send-otp` – resend login OTP (super_admin)
- `GET/PUT /api/admin/security/ip-allowlist` – admin IP allowlist (super_admin)
- `GET /api/admin/audit` – audit logs (super_admin/admin) with date filters + pagination
- `GET /api/admin/auth/me` / `PUT` – current session user + profile update
- `POST /api/admin/auth/refresh` – sliding session refresh
- `GET /api/admin/health` – DB/KV/integrations health check

### Staff calls (WebRTC)
- `POST /api/admin/staff/calls` – start a call (validates session membership + callee)
- `GET /api/admin/staff/calls/incoming` – ringing calls for callee (2-min window)
- `GET /api/admin/staff/calls/:id` – call state
- `PUT/POST /api/admin/staff/calls/:id/offer` – set Stripe offer (caller only)
- `PUT/POST /api/admin/staff/calls/:id/answer` – set Stripe answer (callee only)
- `PUT/POST /api/admin/staff/calls/:id/status` – accepted/declined/ended
- `PUT/POST /api/admin/staff/calls/:id/ice` – exchange ICE candidates
- `POST /api/admin/staff/call-rooms` – create stock room
- `GET /api/admin/staff/call-rooms/:id` – room details
- `PUT /api/admin/staff/call-rooms/:id/status` – activate/deactivate (super_admin)
- `PUT /api/admin/staff/call-rooms/:id/delete` – delete room (super_admin)
- `POST /api/admin/staff/call-rooms/:id/peers` – create peer offer
- `PUT/POST /api/admin/staff/call-rooms/:id/peers/:peerId/answer` – set peer answer
- `POST/GET /api/admin/staff/call-rooms/:id/peers/:peerId/ice` – exchange ICE candidates

### Routing & Deployment
- `northstars.my/admin/*` → Next.js admin app (Cloudflare Pages)
- `northstars.my/api/*` → Cloudflare Worker (`northstar-api`)
- `northstars.my/*` → Static site (GitHub Pages via Cloudflare Pages)

### Routes & Deploy
- `northstars.my/api/*` → Cloudflare Worker (`northstar-api`)
- `northstars.my/admin/*` → Next.js admin app (Cloudflare Pages)
- `northstars.my/*` → Static site (GitHub Pages via Cloudflare Pages)

Deploying a Worker change requires the Cloudflare account (wrangler or the Workers API); everything else on the site deploys with git push.

---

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
- `ADMIN_TOKEN` (admin panel password) lives only in Cloudflare KV `config:admin_token`.
- `ADMIN_TOKEN` (admin panel password) lives only in Cloudflare KV `config:admin_token`.
- `ADMIN_TOKEN` (admin panel password) lives only in Cloudflare KV `config:admin_token`.

## Stripe – you HAVE API access in this project

A live Stripe secret key is available at
`C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (see the table above).
Use it to read/create Stripe objects via `https://api.stripe.com/v1/...`
(`Authorization: Bearer <key>`). Read it into a variable and never print it:

```powershell
$key = (Get-Content -LiteralPath 'C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key' -Raw).Trim()
$headers = @{ Authorization = "Bearer $key" }
```

Payment architecture in the site:
- `assets/js/booking.js` → `PAYMENT.links.byPackage` maps `"<package-id>:<mode>"`
  (mode = `full` | `deposit`) to Stripe Payment Links. Missing entry = WhatsApp fallback.
- Package IDs come from the cards: `<country>-<index>` (e.g. `malaysia-0`,
  `thailand-2`, `singapore-0`, `turkey-1`, `malaysia-6` = the RM 10 trial product).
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

**Tooling:** `stripe-packages.json` + `create-stripe-links.ps1` create Product/Price/Payment
Link for each listed package via the Stripe API (key from the temp path, never printed).
Deposits (20%) are created for packages of RM 1,000 or more.

Sandbox testing (test mode, no real money):
- Existing sandbox Payment Link: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200`
  ("Tour Package" RM 4,500 in the Stripe sandbox account).
- Test card: `4242 4242 4242 4242`, any future expiry date, any CVC; FPX banks are simulated.
- No Stripe **test API key** is stored on this machine. For sandbox API calls,
  create one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:
- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum
  amount (RM 1 was GrabPay-only, RM 10 shows cards).
- Fixed-amount links cannot reflect seasonal surcharges → the wizard falls back
  to WhatsApp during peak seasons.
- Test links (`buy.stripe.com/test_...`) and live links are different objects –
  keep live ones only.
- The Stripe webhook endpoint is configured in the Stripe dashboard/API for
  `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

## New Revenue Features (added 2026-12-20)

### Quote lead form (`#quote` section in `index.html`)
- Free quote request form captures: name, phone, email, destination, notes,
  marketing opt-in.
- Submits POST to `https://northstars.my/api/lead` (Worker endpoint).
- On success: opens WhatsApp with lead details, shows confirmation toast.
- Worker stores lead in KV as `lead:<timestamp>-<random>` and increments
  `stat:quote_request` counter.
- Frontend handler in `booking.js` (`QUOTE_ENDPOINT = '/api/lead'`).

### Add-ons in booking wizard (step 4)
- Configured in `booking.js` as `ADDONS` array: insurance (RM 120), room
  upgrade (RM 200/night), airport Fast Track (RM 80/direction), photographer
  (RM 350), extra eSIM (RM 50).
- Stored in `state.addons` (object keyed by addon ID), shown as checkboxes in
  `paymentOptionsHtml()`, added to order total and WhatsApp message.

### Marketing opt-in
- Checkbox in wizard step 4 (`wizMarketing`) and quote form (`qMarketing`).
- Stored in `state.marketingOptIn`, appended to WhatsApp order message.

### Analytics pixels (placeholders in `index.html`)
- `window.NorthstarAnalytics.metaPixelId` and `.googleTagId` — fill in your IDs.
- `nsTrackEvent('page_view')` fires on load via `/api/event/page_view`.
- Existing funnel counters: `wizard_start`, `pay_online`, `order_whatsapp`,
  `quote_request` (new), viewable at `GET /api/stats`.

### Visitor counter by country (footer)
- Footer widget `#visitorCounter` (logic in `site.js`).
- `POST /api/visit` – increments `visit:<country>` and `visit:total` in KV.
  Country comes from Cloudflare's `request.cf.country`; **no IP is stored**.
- `GET /api/visitors` – returns `{ total, countryCount, countries: [{code, count}] }`
  sorted by count. Shown as flag chips + total visits.
- Counted once per browser session (`sessionStorage['ns-visit-counted']`).
- Country names localized via `Intl.DisplayNames`; labels come from the i18n
  dictionaries (`زوّار موقعنا:`, `زيارة من`, `دولة`).

### Funnel tracking & daily reports
- `POST /api/track` with `{event}` records daily aggregates `d:<YYYY-MM-DD>:e:<event>`
  (Malaysia date, UTC+8). Events sent by the site: `visit`, `package_click`,
  `wizard_start`, `wizard_step_2/3/4`, `pay_click`, `order_whatsapp`, `lang_*`.
- `GET /api/reports?token=` (admin) – stored reports from KV `report:<date>`, plus a
  live view of today until the scheduled report is stored.
- `POST /api/reports/run?token=` (admin) – generate today's report now and attempt
  the WhatsApp send. Also the "إنشاء تقرير الآن" button in `admin.html`.
- **Scheduled report (21:00 Malaysia = 13:00 UTC):** configured via the API –
  cron trigger `0 13 * * *` on `northstar-api`. To change it:
  `PUT /accounts/<account>/workers/scripts/northstar-api/schedules` with body
  `[{"cron":"0 13 * * *"}]` (a JSON **array of objects**, not `{"crons":...}`).
  The account also needed a workers.dev subdomain (`northstars-my`), created via
  `PUT /accounts/<account>/workers/subdomain` with `{"subdomain":"..."}`.
- **WhatsApp sending** (optional until configured): the Worker sends on EVERY
  configured channel at once and records each result in the report (`channels`):
  - **Meta Cloud API**: `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, `ADMIN_PHONE` from
    Worker secrets/vars or KV `config:whatsapp_token`, `config:phone_number_id`,
    `config:admin_phone` (plus optional `WHATSAPP_TEMPLATE` /
    `config:whatsapp_template`).
  - **CallMeBot** (personal WhatsApp gateway, no Meta approval): `CALLMEBOT_KEY`
    or KV `config:callmebot_key` (+ the same `ADMIN_PHONE`). Activate by messaging
    the CallMeBot number from your own WhatsApp to receive an API key.
  Set the KV config values via the Cloudflare API to activate without a redeploy.

### PENDING owner actions

Tracked in **`PENDING.md`** (read it first). It currently covers: CallMeBot key,
WhatsApp Cloud API credentials, MOTAC licence, affiliate IDs, pixel IDs, Google
Business Profile, real photos/reviews, cron verification, more SEO pages.

## Admin panel

The admin panel is a Next.js application at `apps/web/src/app/admin/` with
OTP email login and RBAC (super_admin / admin / staff). Live at
`https://northstars.my/admin/`.

### Pages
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
| Inquiries | `/admin/inquiries/` | View quote leads, reply by email, WhatsApp links |

### Auth
- **OTP email login**: email → OTP (Resend) → verify → session token (24h TTL)
- **Rate limiting**: 5 wrong OTP codes → 15-minute lockout
- **Session refresh**: sliding 24-hour TTL with 15-minute warning before expiry
- **RBAC**: super_admin / admin / staff role hierarchy enforced in the Worker

## Cloudflare Workers API (`workers/api/`)

The Worker runs at `https://northstars.my/api/*` and handles:

### Orders & Leads
- `POST /api/stripe-webhook` – Stripe webhook, stores paid orders by booking reference
- `GET /api/order/:ref` / `GET /api/order/session/:id` – public payment status

### Funnel & Stats
- `POST /api/event/:name` – anonymous funnel counter
- `GET /api/stats` – funnel counters

### Admin (RBAC)
- `GET /api/admin/orders` – list orders + leads
- `GET /api/admin/orders/:ref` – order detail
- `PUT /api/admin/orders/:ref/status` – status lifecycle + notes
- `GET /api/admin/reports` – daily funnel reports
- `POST /api/admin/reports/run` – on-demand report generation
- `DELETE /api/admin/reports/:date` – delete daily report (super_admin)
- `GET /api/admin/reports/settings` / `PUT` – automatic report toggle
- `GET /api/admin/stats` – dashboard statistics
- `GET /api/admin/stats/revenue` – 30-day revenue series
- `GET /api/admin/alerts/low-stock` / `PUT` – low-stock alerts toggle
- `GET /api/admin/stock` – list stock items (admin+)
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
- `GET/POST /api/admin/auth/backup-codes` – 2FA backup codes (generate shows codes once)
- `POST /api/admin/orders/:ref/receipt` – resend booking receipt email
- `POST /api/admin/orders/:ref/refund` – initiate a Stripe refund (super_admin)
- `POST /api/admin/users/:id/send-otp` – resend login OTP (super_admin)
- `GET/PUT /api/admin/security/ip-allowlist` – admin IP allowlist (super_admin)
- `GET /api/admin/audit` – audit logs (super_admin/admin) with date filters + pagination
- `GET /api/admin/auth/me` / `PUT` – current session user + profile update
- `POST /api/admin/auth/refresh` – sliding session refresh
- `GET /api/admin/health` – DB/KV/integrations health check

### Staff calls (WebRTC)
- `POST /api/admin/staff/calls` – start a call (validates session membership + callee)
- `GET /api/admin/staff/calls/incoming` – ringing calls for callee (2-min window)
- `GET /api/admin/staff/calls/:id` – call state
- `PUT/POST /api/admin/staff/calls/:id/offer` – set Stripe offer (caller only)
- `PUT/POST /api/admin/staff/calls/:id/answer` – set Stripe answer (callee only)
- `PUT/POST /api/admin/staff/calls/:id/status` – accepted/declined/ended
- `PUT/POST /api/admin/staff/calls/:id/ice` – exchange ICE candidates
- `POST /api/admin/staff/call-rooms` – create stock room
- `GET /api/admin/staff/call-rooms/:id` – room details
- `PUT /api/admin/staff/call-rooms/:id/status` – activate/deactivate (super_admin)
- `PUT /api/admin/staff/call-rooms/:id/delete` – delete room (super_admin)
- `POST /api/admin/staff/call-rooms/:id/peers` – create peer offer
- `PUT/POST /api/admin/staff/call-rooms/:id/peers/:peerId/answer` – set peer answer
- `POST/GET /api/admin/staff/call-rooms/:id/peers/:peerId/ice` – exchange ICE candidates

### Routes & Deployment
- `northstars.my/api/*` → Cloudflare Worker (`northstar-api`)
- `northstars.my/admin/*` → Next.js admin app (Cloudflare Pages)
- `northstars.my/*` → Static site (GitHub Pages via Cloudflare Pages)

Deploying a Worker change requires the Cloudflare account (wrangler or the Workers API); everything else on the site deploys with git push.

---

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
- `ADMIN_TOKEN` (admin panel password) lives only in Cloudflare KV `config:admin_token`.

## Stripe – you HAVE API access in this project

A live Stripe secret key is available at
`C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (see the table above).
Use it to read/create Stripe objects via `https://api.stripe.com/v1/...`
(`Authorization: Bearer <key>`). Read it into a variable and never print it:

```powershell
$key = (Get-Content -LiteralPath 'C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key' -Raw).Trim()
$headers = @{ Authorization = "Bearer $key" }
```

Payment architecture in the site:
- `assets/js/booking.js` → `PAYMENT.links.byPackage` maps `"<package-id>:<mode>"`
  (mode = `full` | `deposit`) to Stripe Payment Links. Missing entry = WhatsApp fallback.
- Package IDs come from the cards: `<country>-<index>` (e.g. `malaysia-0`,
  `thailand-2`, `singapore-0`, `turkey-1`, `malaysia-6` = the RM 10 trial product).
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

**Tooling:** `stripe-packages.json` + `create-stripe-links.ps1` create Product/Price/Payment
Link for each listed package via the Stripe API (key from the temp path, never printed).
Deposits (20%) are created for packages of RM 1,000 or more.

Sandbox testing (test mode, no real money):
- Existing sandbox Payment Link: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200`
  ("Tour Package" RM 4,500 in the Stripe sandbox account).
- Test card: `4242 4242 4242 4242`, any future expiry date, any CVC; FPX banks are simulated.
- No Stripe **test API key** is stored on this machine. For sandbox API calls,
  create one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:
- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum
  amount (RM 1 was GrabPay-only, RM 10 shows cards).
- Fixed-amount links cannot reflect seasonal surcharges → the wizard falls back
  to WhatsApp during peak seasons.
- Test links (`buy.stripe.com/test_...`) and live links are different objects –
  keep live ones only.
- The Stripe webhook endpoint is configured in the Stripe dashboard/API for
  `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

## New Revenue Features (added 2026-12-20)

### Quote lead form (`#quote` section in `index.html`)
- Free quote request form captures: name, phone, email, destination, notes,
  marketing opt-in.
- Submits POST to `https://northstars.my/api/lead` (Worker endpoint).
- On success: opens WhatsApp with lead details, shows confirmation toast.
- Worker stores lead in KV as `lead:<timestamp>-<random>` and increments
  `stat:quote_request` counter.
- Frontend handler in `booking.js` (`QUOTE_ENDPOINT = '/api/lead'`).

### Add-ons in booking wizard (step 4)
- Configured in `booking.js` as `ADDONS` array: insurance (RM 120), room
  upgrade (RM 200/night), airport Fast Track (RM 80/direction), photographer
  (RM 350), extra eSIM (RM 50).
- Stored in `state.addons` (object keyed by addon ID), shown as checkboxes in
  `paymentOptionsHtml()`, added to order total and WhatsApp message.

### Marketing opt-in
- Checkbox in wizard step 4 (`wizMarketing`) and quote form (`qMarketing`).
- Stored in `state.marketingOptIn`, appended to WhatsApp order message.

### Analytics pixels (placeholders in `index.html`)
- `window.NorthstarAnalytics.metaPixelId` and `.googleTagId` — fill in your IDs.
- `nsTrackEvent('page_view')` fires on load via `/api/event/page_view`.
- Existing funnel counters: `wizard_start`, `pay_online`, `order_whatsapp`,
  `quote_request` (new), viewable at `GET /api/stats`.

### Visitor counter by country (footer)
- Footer widget `#visitorCounter` (logic in `site.js`).
- `POST /api/visit` – increments `visit:<country>` and `visit:total` in KV.
  Country comes from Cloudflare's `request.cf.country`; **no IP is stored**.
- `GET /api/visitors` – returns `{ total, countryCount, countries: [{code, count}] }`
  sorted by count. Shown as flag chips + total visits.
- Counted once per browser session (`sessionStorage['ns-visit-counted']`).
- Country names localized via `Intl.DisplayNames`; labels come from the i18n
  dictionaries (`زوّار موقعنا:`, `زيارة من`, `دولة`).

### Funnel tracking & daily reports
- `POST /api/track` with `{event}` records daily aggregates `d:<YYYY-MM-DD>:e:<event>`
  (Malaysia date, UTC+8). Events sent by the site: `visit`, `package_click`,
  `wizard_start`, `wizard_step_2/3/4`, `pay_click`, `order_whatsapp`, `lang_*`.
- `GET /api/reports?token=` (admin) – stored reports from KV `report:<date>`, plus a
  live view of today until the scheduled report is stored.
- `POST /api/reports/run?token=` (admin) – generate today's report now and attempt
  the WhatsApp send. Also the "إنشاء تقرير الآن" button in `admin.html`.
- **Scheduled report (21:00 Malaysia = 13:00 UTC):** configured via the API –
  cron trigger `0 13 * * *` on `northstar-api`. To change it:
  `PUT /accounts/<account>/workers/scripts/northstar-api/schedules` with body
  `[{"cron":"0 13 * * *"}]` (a JSON **array of objects**, not `{"crons":...}`).
  The account also needed a workers.dev subdomain (`northstars-my`), created via
  `PUT /accounts/<account>/workers/subdomain` with `{"subdomain":"..."}`.
- **WhatsApp sending** (optional until configured): the Worker sends on EVERY
  configured channel at once and records each result in the report (`channels`):
  - **Meta Cloud API**: `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, `ADMIN_PHONE` from
    Worker secrets/vars or KV `config:whatsapp_token`, `config:phone_number_id`,
    `config:admin_phone` (plus optional `WHATSAPP_TEMPLATE` /
    `config:whatsapp_template`).
  - **CallMeBot** (personal WhatsApp gateway, no Meta approval): `CALLMEBOT_KEY`
    or KV `config:callmebot_key` (+ the same `ADMIN_PHONE`). Activate by messaging
    the CallMeBot number from your own WhatsApp to receive an API key.
  Set the KV config values via the Cloudflare API to activate without a redeploy.

### PENDING owner actions

Tracked in **`PENDING.md`** (read it first). It currently covers: CallMeBot key,
WhatsApp Cloud API credentials, MOTAC licence, affiliate IDs, pixel IDs, Google
Business Profile, real photos/reviews, cron verification, more SEO pages.

## Admin panel

The admin panel is a Next.js application at `apps/web/src/app/admin/` with
OTP email login and RBAC (super_admin / admin / staff). Live at
`https://northstars.my/admin/`.

### Pages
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
| Inquiries | `/admin/inquiries/` | View quote leads, reply by email, WhatsApp links |

### Auth
- **OTP email login**: email → OTP (Resend) → verify → session token (24h TTL)
- **Rate limiting**: 5 wrong OTP codes → 15-minute lockout
- **Session refresh**: sliding 24-hour TTL with 15-minute warning before expiry
- **RBAC**: super_admin / admin / staff role hierarchy enforced in the Worker

## Cloudflare Workers API (`workers/api/`)

The Worker runs at `https://northstars.my/api/*` and handles:

### Orders & Leads
- `POST /api/stripe-webhook` – Stripe webhook, stores paid orders by booking reference
- `GET /api/order/:ref` / `GET /api/order/session/:id` – public payment status

### Funnel & Stats
- `POST /api/event/:name` – anonymous funnel counter
- `GET /api/stats` – funnel counters

### Admin (RBAC)
- `GET /api/admin/orders` – list orders + leads
- `GET /api/admin/orders/:ref` – order detail
- `PUT /api/admin/orders/:ref/status` – status lifecycle + notes
- `GET /api/admin/reports` – daily funnel reports
- `POST /api/admin/reports/run` – on-demand report generation
- `DELETE /api/admin/reports/:date` – delete daily report (super_admin)
- `GET /api/admin/reports/settings` / `PUT` – automatic report toggle
- `GET /api/admin/stats` – dashboard statistics
- `GET /api/admin/stats/revenue` – 30-day revenue series
- `GET /api/admin/alerts/low-stock` / `PUT` – low-stock alerts toggle
- `GET /api/admin/stock` – list stock items (admin+)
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
- `GET/POST /api/admin/auth/backup-codes` – 2FA backup codes (generate shows codes once)
- `POST /api/admin/orders/:ref/receipt` – resend booking receipt email
- `POST /api/admin/orders/:ref/refund` – initiate a Stripe refund (super_admin)
- `POST /api/admin/users/:id/send-otp` – resend login OTP (super_admin)
- `GET/PUT /api/admin/security/ip-allowlist` – admin IP allowlist (super_admin)
- `GET /api/admin/audit` – audit logs (super_admin/admin) with date filters + pagination
- `GET /api/admin/auth/me` / `PUT` – current session user + profile update
- `POST /api/admin/auth/refresh` – sliding session refresh
- `GET /api/admin/health` – DB/KV/integrations health check

### Staff calls (WebRTC)
- `POST /api/admin/staff/calls` – start a call (validates session membership + callee)
- `GET /api/admin/staff/calls/incoming` – ringing calls for callee (2-min window)
- `GET /api/admin/staff/calls/:id` – call state
- `PUT/POST /api/admin/staff/calls/:id/offer` – set Stripe offer (caller only)
- `PUT/POST /api/admin/staff/calls/:id/answer` – set Stripe answer (callee only)
- `PUT/POST /api/admin/staff/calls/:id/status` – accepted/declined/ended
- `PUT/POST /api/admin/staff/calls/:id/ice` – exchange ICE candidates
- `POST /api/admin/staff/call-rooms` – create stock room
- `GET /api/admin/staff/call-rooms/:id` – room details
- `PUT /api/admin/staff/call-rooms/:id/status` – activate/deactivate (super_admin)
- `PUT /api/admin/staff/call-rooms/:id/delete` – delete room (super_admin)
- `POST /api/admin/staff/call-rooms/:id/peers` – create peer offer
- `PUT/POST /api/admin/staff/call-rooms/:id/peers/:peerId/answer` – set peer answer
- `POST/GET /api/admin/staff/call-rooms/:id/peers/:peerId/ice` – exchange ICE candidates

### Routes & Deployment
- `northstars.my/api/*` → Cloudflare Worker (`northstar-api`)
- `northstars.my/admin/*` → Next.js admin app (Cloudflare Pages)
- `northstars.my/*` → Static site (GitHub Pages via Cloudflare Pages)

Deploying a Worker change requires the Cloudflare account (wrangler or the Workers API); everything else on the site deploys with git push.

---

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
- `ADMIN_TOKEN` (admin panel password) lives only in Cloudflare KV `config:admin_token`.

## Stripe – you HAVE API access in this project

A live Stripe secret key is available at
`C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (see the table above).
Use it to read/create Stripe objects via `https://api.stripe.com/v1/...`
(`Authorization: Bearer <key>`). Read it into a variable and never print it:

```powershell
$key = (Get-Content -LiteralPath 'C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key' -Raw).Trim()
$headers = @{ Authorization = "Bearer $key" }
```

Payment architecture in the site:
- `assets/js/booking.js` → `PAYMENT.links.byPackage` maps `"<package-id>:<mode>"`
  (mode = `full` | `deposit`) to Stripe Payment Links. Missing entry = WhatsApp fallback.
- Package IDs come from the cards: `<country>-<index>` (e.g. `malaysia-0`,
  `thailand-2`, `singapore-0`, `turkey-1`, `malaysia-6` = the RM 10 trial product).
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

**Tooling:** `stripe-packages.json` + `create-stripe-links.ps1` create Product/Price/Payment
Link for each listed package via the Stripe API (key from the temp path, never printed).
Deposits (20%) are created for packages of RM 1,000 or more.

Sandbox testing (test mode, no real money):
- Existing sandbox Payment Link: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200`
  ("Tour Package" RM 4,500 in the Stripe sandbox account).
- Test card: `4242 4242 4242 4242`, any future expiry date, any CVC; FPX banks are simulated.
- No Stripe **test API key** is stored on this machine. For sandbox API calls,
  create one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:
- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum
  amount (RM 1 was GrabPay-only, RM 10 shows cards).
- Fixed-amount links cannot reflect seasonal surcharges → the wizard falls back
  to WhatsApp during peak seasons.
- Test links (`buy.stripe.com/test_...`) and live links are different objects –
  keep live ones only.
- The Stripe webhook endpoint is configured in the Stripe dashboard/API for
  `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

## New Revenue Features (added 2026-12-20)

### Quote lead form (`#quote` section in `index.html`)
- Free quote request form captures: name, phone, email, destination, notes,
  marketing opt-in.
- Submits POST to `https://northstars.my/api/lead` (Worker endpoint).
- On success: opens WhatsApp with lead details, shows confirmation toast.
- Worker stores lead in KV as `lead:<timestamp>-<random>` and increments
  `stat:quote_request` counter.
- Frontend handler in `booking.js` (`QUOTE_ENDPOINT = '/api/lead'`).

### Add-ons in booking wizard (step 4)
- Configured in `booking.js` as `ADDONS` array: insurance (RM 120), room
  upgrade (RM 200/night), airport Fast Track (RM 80/direction), photographer
  (RM 350), extra eSIM (RM 50).
- Stored in `state.addons` (object keyed by addon ID), shown as checkboxes in
  `paymentOptionsHtml()`, added to order total and WhatsApp message.

### Marketing opt-in
- Checkbox in wizard step 4 (`wizMarketing`) and quote form (`qMarketing`).
- Stored in `state.marketingOptIn`, appended to WhatsApp order message.

### Analytics pixels (placeholders in `index.html`)
- `window.NorthstarAnalytics.metaPixelId` and `.googleTagId` — fill in your IDs.
- `nsTrackEvent('page_view')` fires on load via `/api/event/page_view`.
- Existing funnel counters: `wizard_start`, `pay_online`, `order_whatsapp`,
  `quote_request` (new), viewable at `GET /api/stats`.

### Visitor counter by country (footer)
- Footer widget `#visitorCounter` (logic in `site.js`).
- `POST /api/visit` – increments `visit:<country>` and `visit:total` in KV.
  Country comes from Cloudflare's `request.cf.country`; **no IP is stored**.
- `GET /api/visitors` – returns `{ total, countryCount, countries: [{code, count}] }`
  sorted by count. Shown as flag chips + total visits.
- Counted once per browser session (`sessionStorage['ns-visit-counted']`).
- Country names localized via `Intl.DisplayNames`; labels come from the i18n
  dictionaries (`زوّار موقعنا:`, `زيارة من`, `دولة`).

### Funnel tracking & daily reports
- `POST /api/track` with `{event}` records daily aggregates `d:<YYYY-MM-DD>:e:<event>`
  (Malaysia date, UTC+8). Events sent by the site: `visit`, `package_click`,
  `wizard_start`, `wizard_step_2/3/4`, `pay_click`, `order_whatsapp`, `lang_*`.
- `GET /api/reports?token=` (admin) – stored reports from KV `report:<date>`, plus a
  live view of today until the scheduled report is stored.
- `POST /api/reports/run?token=` (admin) – generate today's report now and attempt
  the WhatsApp send. Also the "إنشاء تقرير الآن" button in `admin.html`.
- **Scheduled report (21:00 Malaysia = 13:00 UTC):** configured via the API –
  cron trigger `0 13 * * *` on `northstar-api`. To change it:
  `PUT /accounts/<account>/workers/scripts/northstar-api/schedules` with body
  `[{"cron":"0 13 * * *"}]` (a JSON **array of objects**, not `{"crons":...}`).
  The account also needed a workers.dev subdomain (`northstars-my`), created via
  `PUT /accounts/<account>/workers/subdomain` with `{"subdomain":"..."}`.
- **WhatsApp sending** (optional until configured): the Worker sends on EVERY
  configured channel at once and records each result in the report (`channels`):
  - **Meta Cloud API**: `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, `ADMIN_PHONE` from
    Worker secrets/vars or KV `config:whatsapp_token`, `config:phone_number_id`,
    `config:admin_phone` (plus optional `WHATSAPP_TEMPLATE` /
    `config:whatsapp_template`).
  - **CallMeBot** (personal WhatsApp gateway, no Meta approval): `CALLMEBOT_KEY`
    or KV `config:callmebot_key` (+ the same `ADMIN_PHONE`). Activate by messaging
    the CallMeBot number from your own WhatsApp to receive an API key.
  Set the KV config values via the Cloudflare API to activate without a redeploy.

### PENDING owner actions

Tracked in **`PENDING.md`** (read it first). It currently covers: CallMeBot key,
WhatsApp Cloud API credentials, MOTAC licence, affiliate IDs, pixel IDs, Google
Business Profile, real photos/reviews, cron verification, more SEO pages.

## Admin panel

The admin panel is a Next.js application at `apps/web/src/app/admin/` with
OTP email login and RBAC (super_admin / admin / staff). Live at
`https://northstars.my/admin/`.

### Pages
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
| Inquiries | `/admin/inquiries/` | View quote leads, reply by email, WhatsApp links |

### Auth
- **OTP email login**: email → OTP (Resend) → verify → session token (24h TTL)
- **Rate limiting**: 5 wrong OTP codes → 15-minute lockout
- **Session refresh**: sliding 24-hour TTL with 15-minute warning before expiry
- **RBAC**: super_admin / admin / staff role hierarchy enforced in the Worker

## Cloudflare Workers API (`workers/api/`)

The Worker runs at `https://northstars.my/api/*` and handles:

### Orders & Leads
- `POST /api/stripe-webhook` – Stripe webhook, stores paid orders by booking reference
- `GET /api/order/:ref` / `GET /api/order/session/:id` – public payment status

### Funnel & Stats
- `POST /api/event/:name` – anonymous funnel counter
- `GET /api/stats` – funnel counters

### Admin (RBAC)
- `GET /api/admin/orders` – list orders + leads
- `GET /api/admin/orders/:ref` – order detail
- `PUT /api/admin/orders/:ref/status` – status lifecycle + notes
- `GET /api/admin/reports` – daily funnel reports
- `POST /api/admin/reports/run` – on-demand report generation
- `DELETE /api/admin/reports/:date` – delete daily report (super_admin)
- `GET /api/admin/reports/settings` / `PUT` – automatic report toggle
- `GET /api/admin/stats` – dashboard statistics
- `GET /api/admin/stats/revenue` – 30-day revenue series
- `GET /api/admin/alerts/low-stock` / `PUT` – low-stock alerts toggle
- `GET /api/admin/stock` – list stock items (admin+)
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
- `GET/POST /api/admin/auth/backup-codes` – 2FA backup codes (generate shows codes once)
- `POST /api/admin/orders/:ref/receipt` – resend booking receipt email
- `POST /api/admin/orders/:ref/refund` – initiate a Stripe refund (super_admin)
- `POST /api/admin/users/:id/send-otp` – resend login OTP (super_admin)
- `GET/PUT /api/admin/security/ip-allowlist` – admin IP allowlist (super_admin)
- `GET /api/admin/audit` – audit logs (super_admin/admin) with date filters + pagination
- `GET /api/admin/auth/me` / `PUT` – current session user + profile update
- `POST /api/admin/auth/refresh` – sliding session refresh
- `GET /api/admin/health` – DB/KV/integrations health check

### Staff calls (WebRTC)
- `POST /api/admin/staff/calls` – start a call (validates session membership + callee)
- `GET /api/admin/staff/calls/incoming` – ringing calls for callee (2-min window)
- `GET /api/admin/staff/calls/:id` – call state
- `PUT/POST /api/admin/staff/calls/:id/offer` – set Stripe offer (caller only)
- `PUT/POST /api/admin/staff/calls/:id/answer` – set Stripe answer (callee only)
- `PUT/POST /api/admin/staff/calls/:id/status` – accepted/declined/ended
- `PUT/POST /api/admin/staff/calls/:id/ice` – exchange ICE candidates
- `POST /api/admin/staff/call-rooms` – create stock room
- `GET /api/admin/staff/call-rooms/:id` – room details
- `PUT /api/admin/staff/call-rooms/:id/status` – activate/deactivate (super_admin)
- `PUT /api/admin/staff/call-rooms/:id/delete` – delete room (super_admin)
- `POST /api/admin/staff/call-rooms/:id/peers` – create peer offer
- `PUT/POST /api/admin/staff/call-rooms/:id/peers/:peerId/answer` – set peer answer
- `POST/GET /api/admin/staff/call-rooms/:id/peers/:peerId/ice` – exchange ICE candidates

### Routes & Deployment
- `northstars.my/api/*` → Cloudflare Worker (`northstar-api`)
- `northstars.my/admin/*` → Next.js admin app (Cloudflare Pages)
- `northstars.my/*` → Static site (GitHub Pages via Cloudflare Pages)

Deploying a Worker change requires the Cloudflare account (wrangler or the Workers API); everything else on the site deploys with git push.

---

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
- `ADMIN_TOKEN` (admin panel password) lives only in Cloudflare KV `config:admin_token`.

## Stripe – you HAVE API access in this project

A live Stripe secret key is available at
`C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key` (see the table above).
Use it to read/create Stripe objects via `https://api.stripe.com/v1/...`
(`Authorization: Bearer <key>`). Read it into a variable and never print it:

```powershell
$key = (Get-Content -LiteralPath 'C:\Users\fucha\AppData\Local\Temp\opencode\stripe.key' -Raw).Trim()
$headers = @{ Authorization = "Bearer $key" }
```

Payment architecture in the site:
- `assets/js/booking.js` → `PAYMENT.links.byPackage` maps `"<package-id>:<mode>"`
  (mode = `full` | `deposit`) to Stripe Payment Links. Missing entry = WhatsApp fallback.
- Package IDs come from the cards: `<country>-<index>` (e.g. `malaysia-0`,
  `thailand-2`, `singapore-0`, `turkey-1`, `malaysia-6` = the RM 10 trial product).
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

**Tooling:** `stripe-packages.json` + `create-stripe-links.ps1` create Product/Price/Payment
Link for each listed package via the Stripe API (key from the temp path, never printed).
Deposits (20%) are created for packages of RM 1,000 or more.

Sandbox testing (test mode, no real money):
- Existing sandbox Payment Link: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200`
  ("Tour Package" RM 4,500 in the Stripe sandbox account).
- Test card: `4242 4242 4242 4242`, any future expiry date, any CVC; FPX banks are simulated.
- No Stripe **test API key** is stored on this machine. For sandbox API calls,
  create one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:
- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum
  amount (RM 1 was GrabPay-only, RM 10 shows cards).
- Fixed-amount links cannot reflect seasonal surcharges → the wizard falls back
  to WhatsApp during peak seasons.
- Test links (`buy.stripe.com/test_...`) and live links are different objects –
  keep live ones only.
- The Stripe webhook endpoint is configured in the Stripe dashboard/API for
  `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

## New Revenue Features (added 2026-12-20)

### Quote lead form (`#quote` section in `index.html`)
- Free quote request form captures: name, phone, email, destination, notes,
  marketing opt-in.
- Submits POST to `https://northstars.my/api/lead` (Worker endpoint).
- On success: opens WhatsApp with lead details, shows confirmation toast.
- Worker stores lead in KV as `lead:<timestamp>-<random>` and increments
  `stat:quote_request` counter.
- Frontend handler in `booking.js` (`QUOTE_ENDPOINT = '/api/lead'`).

### Add-ons in booking wizard (step 4)
- Configured in `booking.js` as `ADDONS` array: insurance (RM 120), room
  upgrade (RM 200/night), airport Fast Track (RM 80/direction), photographer
  (RM 350), extra eSIM (RM 50).
- Stored in `state.addons` (object keyed by addon ID), shown as checkboxes in
  `paymentOptionsHtml()`, added to order total and WhatsApp message.

### Marketing opt-in
- Checkbox in wizard step 4 (`wizMarketing`) and quote form (`qMarketing`).
- Stored in `state.marketingOptIn`, appended to WhatsApp order message.

### Analytics pixels (placeholders in `index.html`)
- `window.NorthstarAnalytics.metaPixelId` and `.googleTagId` — fill in your IDs.
- `nsTrackEvent('page_view')` fires on load via `/api/event/page_view`.
- Existing funnel counters: `wizard_start`, `pay_online`, `order_whatsapp`,
  `quote_request` (new), viewable at `GET /api/stats`.

### Visitor counter by country (footer)
- Footer widget `#visitorCounter` (logic in `site.js`).
- `POST /api/visit` – increments `visit:<country>` and `visit:total` in KV.
  Country comes from Cloudflare's `request.cf.country`; **no IP is stored**.
- `GET /api/visitors` – returns `{ total, countryCount, countries: [{code, count}] }`
  sorted by count. Shown as flag chips + total visits.
- Counted once per browser session (`sessionStorage['ns-visit-counted']`).
- Country names localized via `Intl.DisplayNames`; labels come from the i18n
  dictionaries (`زوّار موقعنا:`, `زيارة من`, `دولة`).

### Funnel tracking & daily reports
- `POST /api/track` with `{event}` records daily aggregates `d:<YYYY-MM-DD>:e:<event>`
  (Malaysia date, UTC+8). Events sent by the site: `visit`, `package_click`,
  `wizard_start`, `wizard_step_2/3/4`, `pay_click`, `order_whatsapp`, `lang_*`.
- `GET /api/reports?token=` (admin) – stored reports from KV `report:<date>`, plus a
  live view of today until the scheduled report is stored.
- `POST /api/reports/run?token=` (admin) – generate today's report now and attempt
  the WhatsApp send. Also the "إنشاء تقرير الآن" button in `admin.html`.
- **Scheduled report (21:00 Malaysia = 13:00 UTC):** configured via the API –
  cron trigger `0 13 * * *` on `northstar-api`. To change it:
  `PUT /accounts/<account>/workers/scripts/northstar-api/schedules` with body
  `[{"cron":"0 13 * * *"}]` (a JSON **array of objects**, not `{"crons":...}`).
  The account also needed a workers.dev subdomain (`northstars-my`), created via
  `PUT /accounts/<account>/workers/subdomain` with `{"subdomain":"..."}`.
- **WhatsApp sending** (optional until configured): the Worker sends on EVERY
  configured channel at once and records each result in the report (`channels`):
  - **Meta Cloud API**: `WHATSAPP_TOKEN`, `PHONE_NUMBER_ID`, `ADMIN_PHONE` from
    Worker secrets/vars or KV `config:whatsapp_token`, `config:phone_number_id`,
    `config:admin_phone` (plus optional `WHATSAPP_TEMPLATE` /
    `config:whatsapp_template`).
  - **CallMeBot** (personal WhatsApp gateway, no Meta approval): `CALLMEBOT_KEY`
    or KV `config:callmebot_key` (+ the same `ADMIN_PHONE`). Activate by messaging
    the CallMeBot number from your own WhatsApp to receive an API key.
  Set the KV config values via the Cloudflare API to activate without a redeploy.

### PENDING owner actions

Tracked in **`PENDING.md`** (read it first). It currently covers: CallMeBot key,
WhatsApp Cloud API credentials, MOTAC licence, affiliate IDs, pixel IDs, Google
Business Profile, real photos/reviews, cron verification, more SEO pages.