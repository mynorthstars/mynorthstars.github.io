# agent.md – context for AI assistants working on this project

This file helps any AI tool (in any chat) work on this repo safely and consistently.
It must NEVER contain secrets – only where to find them.

## Project

Northstar Travel (نورث ستار للسياحة والسفر) – marketing + booking website for an
Arabic-first travel agency based in Kuala Lumpur, Malaysia.
Live: https://northstars.my (GitHub Pages, proxied by Cloudflare)

## Stack

- Static HTML + Tailwind Play CDN (`assets/js/tailwind-config.js` = brand theme)
- JS modules in `assets/js/`: `site.js` (core UI), `i18n.js` (AR/EN/MS engine),
  `booking.js` (4-step wizard, packages read from the cards, seasonal pricing,
  Stripe links, payment plans/channels)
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

## Infrastructure identifiers (not secrets)

- Cloudflare zone `northstars.my`: `c590dec8a10975f4d9741dcd6fdedeb5`
- Cloudflare account: `8b68b0bca686504f41c713b6a7f5fed0`
- Workers KV namespace `northstar-orders`: `99b19ad8234842c2a142a0f3a4e07624`
- Worker name: `northstar-api` (route `northstars.my/api/*`)
- GitHub repo: `mynorthstars/mynorthstars.github.io`
- Stripe account: NORTH STAR SERVICES (Malaysia, MYR)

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
- Tailwind is precompiled: after adding/removing classes in HTML or JS, rebuild
  with the standalone CLI (see README) or the new classes will not exist.
- Stripe shows FPX only to customers in Malaysia paying in MYR; cards have a
  minimum amount (RM 1 was GrabPay-only, RM 10 works).
