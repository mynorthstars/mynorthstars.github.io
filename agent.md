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

- Static HTML + **precompiled Tailwind** (`assets/css/tailwind.css`, built by the
  standalone CLI from `assets/css/input.css`). The brand theme lives in
  `assets/js/tailwind-config.js` (single source of truth, read by `tailwind.config.js`
  at build time). Rebuild after changing classes:
  `tailwindcss -c tailwind.config.js -i assets/css/input.css -o assets/css/tailwind.css --minify`
- JS modules in `assets/js/`: `site.js` (core UI), `i18n.js` (AR/EN/MS engine),
  `booking.js` (4-step wizard, packages read from the cards, seasonal pricing,
  Stripe links, payment plans/channels, add-ons, marketing opt-in, quote-lead form)
- Dictionaries: `assets/i18n/en.js`, `assets/i18n/ms.js` – keys are the Arabic
  source text; add new strings there when adding Arabic text to the HTML
- Cloudflare Worker API: `workers/northstar-api/worker.mjs` (Stripe webhook +
  order status at `northstars.my/api/*`)
- Business model: `docs/business-model.md`
- Hosting: GitHub Pages from `main`, custom domain `northstars.my` (CNAME file)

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
- The `/api/stripe-webhook` Worker endpoint records paid orders (by booking
  reference and Checkout Session) in KV; `booking-confirmed.html` verifies
  `?session_id=` against it.

To add a payment link for a new package:
1. Create the product/price/payment link with the Stripe API (product name in
   Arabic, `currency=myr`, amount in cents, `metadata[package_id]` =
   `"<package-id>:full"`, redirect URL
   `https://northstars.my/booking-confirmed.html?session_id={CHECKOUT_SESSION_ID}`).
2. Add the returned `buy.stripe.com/...` URL to `PAYMENT.links.byPackage`.
3. Deposit links must be exactly 20% (the wizard falls back to WhatsApp otherwise).
4. Commit + push.

Sandbox testing (test mode, no real money):
- Existing sandbox Payment Link: `https://buy.stripe.com/test_28E14oaGj4IM4iH4cH0x200`
  ("Tour Package" RM 4,500 in the Stripe sandbox account).
- Test card: `4242 4242 4242 4242`, any future expiry date, any CVC; FPX banks are simulated.
- No Stripe *test API key* is stored on this machine. For sandbox API calls,
  create one in test mode and save it as `stripe-test.key` (not `stripe.key`).

Caveats:- FPX is only shown to customers in Malaysia paying in MYR; cards have a minimum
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
    `config:admin_phone` (plus optional `WHATSAPP_TEMPLATE` / `config:whatsapp_template`).
  - **CallMeBot** (personal WhatsApp gateway, no Meta approval): `CALLMEBOT_KEY`
    or KV `config:callmebot_key` (+ the same `ADMIN_PHONE`). Activate by messaging
    the CallMeBot number from your own WhatsApp to receive an API key.
  Set the KV config values via the Cloudflare API to activate without a redeploy.

### PENDING owner actions

Tracked in **`PENDING.md`** (read it first). It currently covers: CallMeBot key,
WhatsApp Cloud API credentials, MOTAC licence, affiliate IDs, pixel IDs, Google
Business Profile, real photos/reviews, cron verification, more SEO pages.

## Admin orders page

- **File:** `admin.html` — simple password-protected table view of all orders + leads (AR/EN switchable).
- **Worker endpoint:** `GET https://northstars.my/api/admin/orders?token=xxx`
- **Where the token lives (NEVER commit it – the repo is public):**
  - Primary: Workers KV key `config:admin_token` in namespace `northstar-orders`
    (the Worker reads it when no `ADMIN_TOKEN` secret is set).
  - Local copy for the owner: `admin-token.local.txt` in the repo root (gitignored).
  - You may also set it as a Worker secret `ADMIN_TOKEN` via the Cloudflare dashboard (Workers → northstar-api → Settings → Variables).
- What it shows: paid orders (`order:*`) and quote leads (`lead:*`), sorted newest first, with counts.
- Not public — without the correct token it returns 401.

### Admin login troubleshooting

| Problem | Cause | Fix |
|---------|-------|-----|
| "كلمة مرور غير صحيحة" (wrong password) | Typed token doesn't match the stored token | Re-enter carefully. Case-sensitive. Get the current token from `admin-token.local.txt`. |
| `401 unauthorized` from API | Token missing, wrong, or was rotated | Use the token from `admin-token.local.txt` (KV `config:admin_token`). |
| Page loads but tables empty | No orders/leads yet | Normal if nobody has booked or requested a quote. Counts show `0`. |

### Rotating the admin token

1. Generate a new random token (e.g. 28 letters/numbers).
2. Write it to KV `config:admin_token` via the Cloudflare API
   (`PUT /accounts/<account>/storage/kv/namespaces/<ns>/values/config:admin_token`)
   or the Cloudflare dashboard (Workers KV → northstar-orders).
3. Update `admin-token.local.txt` locally.
4. No redeploy needed – the Worker reads the token from KV on each request.

**Never put the token in a committed file, chat, or the website files.**
The repo is public: anything committed is readable by anyone.

## Multi-account Stripe (future – do not be surprised if asked)

Today **all revenue goes to one Stripe account** (NORTH STAR SERVICES) and that is
intentional. The owner has said eCommerce has another bank account and Ventures may
follow, so a request to **separate Stripe accounts per thread** may come later.

The code is already flexible:
- **Dynamic checkout** (`/api/checkout`): uses `stripeKeyFor(pkgId)` – it reads
  `config:stripe_key_<thread>` first (`<thread>` = `travel` or `ecommerce`;
  `services-*` package IDs map to `ecommerce`), then falls back to `config:stripe_key`.
- **Webhook**: `/api/stripe-webhook` accepts signatures from the main
  `STRIPE_WEBHOOK_SECRET` **or** any `config:stripe_webhook_secret_<thread>` in KV.
- **Fixed Payment Links**: just create them under the new Stripe account and paste
  the new `buy.stripe.com` URLs into `booking.js` (`PAYMENT.links.byPackage`) or
  `products.html`.

To split an account later (no code change needed):
1. Store the new account's secret key in KV: `config:stripe_key_ecommerce`
   (or `config:stripe_key_ventures` etc.).
2. In the new Stripe account, add a webhook endpoint
   `https://northstars.my/api/stripe-webhook` for `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`, and store its signing secret as
   `config:stripe_webhook_secret_ecommerce`.
3. Recreate the fixed Payment Links under the new account and update their URLs.

## Architecture decision – no VPS for the store

Reviewed 2026-12-21: **do not get a VPS** for NorthStar eCommerce. The current stack
already matches the recommended serverless storefront:
- Frontend: static HTML on **GitHub Pages** (served via Cloudflare CDN/proxy).
- Backend logic: **Cloudflare Worker** (`northstar-api`) + **Workers KV**.
- Payments/orders: **Stripe** Payment Links + dynamic Checkout Sessions + webhook.
- Email notifications: **Resend**. Admin dashboard: `admin.html`.

A VPS would only make sense if the catalog grows to thousands of SKUs with complex
custom inventory rules, or if a database-heavy platform (WooCommerce/Magento/Odoo)
is adopted later. Current gap vs. a full platform: no automatic stock/inventory
counts (Payment Links don't track stock) – handle stock manually via WhatsApp, or
add a KV-based stock counter / Snipcart / Lemon Squeezy when the catalog grows.

## Infrastructure identifiers (not secrets)

- Cloudflare zone `northstars.my`: `c590dec8a10975f4d9741dcd6fdedeb5`
- Cloudflare account: `8b68b0bca686504f41c713b6a7f5fed0`
- Workers KV namespace `northstar-orders`: `99b19ad8234842c2a142a0f3a4e07624`
- Worker name: `northstar-api` (route `northstars.my/api/*`)
- GitHub repo: `mynorthstars/mynorthstars.github.io`
- Stripe account: NORTH STAR SERVICES (Malaysia, MYR)
- Stripe shipping rates (used by product Payment Links):
  - `shr_1UotoeRGnsR6KcrLDz89Qbew` – Malaysia delivery RM 10
  - `shr_1UotoeRGnsR6KcrL6dYw4MOE` – International shipping RM 30
- Product store: `ecommerce/index.html` (soya milk 250/500/1000 ml, RM 3/6/12) with Stripe buy links;
  ideas use WhatsApp interest links. `ventures/index.html` = Yusof Business Partnership.

## Common operations

- Deploy the site: `git add -A; git commit -m "..."; git push` (Pages rebuilds in ~1 min)
- Local preview: `python -m http.server 8765` → http://localhost:8765
- Check live: `Invoke-WebRequest https://northstars.my/ -UseBasicParsing`
- Check API: `Invoke-RestMethod https://northstars.my/api/order/NS-XXXXXX-XXX` → 404 = unknown order
- Redeploy the Worker: see README "Order API" section (Cloudflare Workers API with
  multipart upload via curl)

## Gotchas learned the hard way

- PowerShell 5.1 reads `.ps1` files without a BOM as ANSI → Arabic literals get
  mangled. Keep scripts pure ASCII and read Arabic from UTF-8 JSON files instead.
- `Invoke-WebRequest` in PS 5.1 needs `-UseBasicParsing`.
- `Invoke-RestMethod` in PS 5.1 mis-decodes UTF-8 JSON responses (Arabic looks like
  mojibake) – verify Arabic in the real browser, not in the console.
- After editing CSS/JS, reload the preview with cache bypass before judging.
- JS/CSS files are cached by Cloudflare for ~10 minutes, so after a deploy the
  browser can run OLD JS against NEW HTML (the booking wizard appeared empty
  this way). The script tags carry a version query (`?v=20261220a`) – **bump the
  version in every HTML file whenever JS changes**, then commit.
- Tailwind is precompiled: after adding/removing classes in HTML or JS, rebuild
  with the standalone CLI (see README) or the new classes will not exist.
- Stripe shows FPX only to customers in Malaysia paying in MYR; cards have a
  minimum amount (RM 1 was GrabPay-only, RM 10 works).
