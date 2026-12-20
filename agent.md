# agent.md — Context for agents working on this repo

## Repository
- Path: `C:\Users\fucha\Desktop\Maryam\NorthStars_Website`
- Remote: `https://github.com/mynorthstars/mynorthstars.github.io.git` (origin, branch `main`)
- Deploy: GitHub Pages from `main` branch root; HTTPS enforced; Pages rebuilds on push within ~1 min.

## What I DO have
- Read access to the full repo contents (all HTML, JS, i18n dicts, Cloudflare Worker source, README, docs).
- The ability to run `git commit` / `git push` to `origin main` (completed successfully in this session).
- The ability to fetch the live site at `https://northstars.my/`.

## What I DO NOT have
- **No GitHub token** in my possession. Per `README.md`, the GitHub push token is stored in **Windows Credential Manager** (helper: `manager-core`); the helper script lives **outside this repo**. I was able to push because the environment already had credentials configured for the remote.
- **No Cloudflare token / wrangler config** in my possession. Per `README.md`, deploying the Worker (`workers/northstar-api/worker.mjs`) requires a Cloudflare account via wrangler or the Workers API, and the `STRIPE_WEBHOOK_SECRET` must be set as a Worker secret. Neither token nor secret is present in the repo.
- **No Stripe API keys** in my possession. Stripe Payment Links are already embedded in `assets/js/booking.js` (public `buy.stripe.com/...` URLs), but no secret keys are stored here.

## Credential storage per README (reference only, not in repo)
- GitHub token → Windows Credential Manager (`manager-core`); helper script outside repo.
- Cloudflare Worker bindings expected (not in repo): `ORDERS` (Workers KV namespace `northstar-orders`), `STRIPE_WEBHOOK_SECRET` (whsec_...).
- DNS: Namecheap registrar, Cloudflare nameservers (`chase.ns.cloudflare.com`, `fish.ns.cloudflare.com`).
- Email: Zoho (MX, SPF, DKIM, DMARC).

## Security notes
- Never commit tokens, secrets, or `.env` files to this repo.
- `stripe_backup_code.txt` exists at repo root — do not add or modify unless necessary.
- If you need to deploy the Worker, you must obtain Cloudflare credentials separately and run wrangler / Workers API outside this agent session.

## Recent session activity (this session)
- Inspected entire codebase and live site; confirmed no critical errors.
- Fixed in `index.html` and pushed commit `c4b5986`:
  - Removed stale "BOOKING CTA / CONTACT FORM" comment block.
  - Added city paragraphs to Istanbul and Trabzon package cards (booking summary was showing duration as city).
  - Fixed Singapore card title (was duration, now package name).
  - Replaced non-standard Tailwind utilities `ms-1`→`mr-1`, `border-s`→`border-r`.
