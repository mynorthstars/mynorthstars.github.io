# Northstar Travel website

Marketing site for **Northstar Travel** (نورث ستار للسياحة والسفر), a travel
agency in Kuala Lumpur that designs halal-friendly trips for Arabic-speaking
travellers across Malaysia, Southeast Asia, Turkey and beyond.

Live at: **https://northstars.my** (GitHub Pages + Namecheap DNS)

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Main one-page site (hero, services, destinations, packages, booking wizard) |
| `privacy.html` | Privacy policy (Arabic) |
| `terms.html` | Terms and conditions (Arabic) |
| `404.html` | Not-found page (GitHub Pages serves it automatically) |
| `robots.txt`, `sitemap.xml` | Search-engine files |
| `CNAME` | Custom domain (`northstars.my`) for GitHub Pages |

## Architecture

- **Static site** – plain HTML, no build step, no server.
- **Business model** (segments, package ladder, payment schemes, metrics):
  `docs/business-model.md`.
- **Tailwind CSS is compiled**, not the Play CDN: `assets/css/tailwind.css` is built
  from `assets/css/input.css` with the brand theme in
  `assets/js/tailwind-config.js` (single source of truth, read by
  `tailwind.config.js`). Rebuild after changing HTML/JS classes:
  `tailwindcss -c tailwind.config.js -i assets/css/input.css -o assets/css/tailwind.css --minify`
  (Tailwind standalone CLI – no Node needed).
- **Fonts**: Cairo (headings) + Tajawal (body) from Google Fonts.
- **Icons**: Lucide (loaded from unpkg).
- **Images**: self-hosted in `assets/img/` (no hotlinking).

### JavaScript modules

| File | Responsibility |
| --- | --- |
| `assets/js/site.js` | Header, mobile menu, package tabs, currency toggle, toast. Exposes `window.Northstar`. |
| `assets/js/i18n.js` | Language engine (AR/EN/MS), persisted in localStorage, dispatches `langchange`. |
| `assets/i18n/en.js`, `ms.js` | Translation dictionaries (keyed by the Arabic source text). |
| `assets/js/booking.js` | 4-step booking wizard, package data from the cards, payment handoff. |

### Languages (i18n)

Arabic is the source language and the HTML is written in Arabic. The engine
translates text nodes and attributes (placeholder, aria-label, title, alt) by
looking up the Arabic source in the active dictionary, and flips the layout
direction per locale.

To **add a locale**: add it to `LOCALES` in `assets/js/i18n.js`, create
`assets/i18n/<code>.js` with the same keys, and add the script tag to the pages.
The switcher in the top bar builds itself from the registry.

Note: translations are client-side, so search engines still index the Arabic
version only. Per-language pages (`/en/`, `/ms/`) would be the next SEO step.

### Booking journey

Hero search → package cards → 4-step wizard (package → dates → contact →
review/payment) → success screen with a booking reference. The wizard reads
its package list from the rendered cards, so **editing a package card updates
the wizard automatically**. Drafts are kept in sessionStorage; submitted
orders are appended to `localStorage['northstar-orders']`.

## Payments (Stripe Malaysia – FPX + cards)

The payment layer is wired but **needs your Stripe account** to go live.
`booking.js` starts with a `PAYMENT` config:

1. Create a Stripe account for Malaysia (business details, Maybank account
   for payouts).
2. Enable **FPX** and **card** payments in the Stripe dashboard (MYR).
3. Create two **Payment Links** (Products → Payment Links): one for the full
   amount, one for the 20% deposit. Payment Links need no server.
4. Paste the links into `PAYMENT.links.full` and `PAYMENT.links.deposit` in
   `assets/js/booking.js`.

When links are set, the wizard opens the secure Stripe checkout with the
booking reference attached (`client_reference_id`), and the review step shows
the Pay button instead of the WhatsApp handoff. Until then, the wizard hands
the order over to WhatsApp. A Maybank manual-transfer option appears in
the review step if `PAYMENT.bank.accountNumber` is filled in. The
The display rates (`RATES`: SAR, USD) are in `site.js`; the deposit rate is in
`booking.js`.

`PAYMENT.links.byPackage` allows per-package links (e.g. a different Payment
Link per tour), while `full`/`deposit` are used as the generic fallback.

### Seasonal pricing

Hotel rates rise in peak periods, so the wizard price follows the chosen
travel date. The `SEASONS` array in `booking.js` holds the rules:

- `MM-DD` ranges repeat every year and may wrap over New Year
  (Christmas/New Year peak is preconfigured at +30%).
- `YYYY-MM-DD` ranges pin exact dates for holidays that move every year
  (Eid al-Fitr is preconfigured for 2027 – update it each year).
- The first matching rule wins; the customer sees the season label and the
  percentage in the review step, and it is included in the WhatsApp message.

The cards keep showing the base "starting from" price; the seasonal quote is
calculated in the wizard.

## Editing

- Texts, packages, prices, testimonials: `index.html` (then update the
  dictionaries if you add new Arabic strings).
- Brand colors / fonts / type scale: `assets/js/tailwind-config.js`.
- Images: drop files into `assets/img/` and reference them relatively.
- The WhatsApp number appears in several links – search for `601157829925`.

## Local preview

```powershell
python -m http.server 8765
```

then open http://localhost:8765.

## Deployment

The repository is `mynorthstars/mynorthstars.github.io` (GitHub Pages,
publish from the `main` branch root):

```powershell
git add .
git commit -m "Update website"
git push
```

Pages rebuilds automatically within a minute. HTTPS is enforced in the repo's
Pages settings.

## DNS (Cloudflare)

The domain is registered at Namecheap but DNS is served by **Cloudflare**
(nameservers `chase.ns.cloudflare.com`, `fish.ns.cloudflare.com`).

- `northstars.my` → 4 A records for GitHub Pages, **proxied** (orange cloud) through Cloudflare
- `www.northstars.my` → CNAME `mynorthstars.github.io`, proxied
- Email (Zoho): MX `mx/mx2/mx3.zoho.com`, SPF, Zoho verification TXT, DKIM
  (`northstars._domainkey`), DMARC (`_dmarc`, currently `p=none`)
- SSL/TLS mode: **Full (strict)**, Always Use HTTPS on, HSTS enabled
- Security headers are set with a Cloudflare **Transform Rule**
  (Rules → Transform Rules → Modify Response Header): HSTS, CSP,
  X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy

## Order API (Cloudflare Worker)

`workers/northstar-api/worker.mjs` runs at `https://northstars.my/api/*`
(Cloudflare Worker + Workers KV namespace `northstar-orders`):

- `POST /api/stripe-webhook` – receives Stripe events (`checkout.session.completed`,
  `checkout.session.async_payment_succeeded`), verifies the signature and stores
  paid orders by booking reference and checkout session.
- `GET /api/order/:ref` and `GET /api/order/session/:id` – public payment
  status (returns only `paid`, `ref`, `amount`, `currency`).
- `POST /api/event/:name` – anonymous funnel counter; `GET /api/stats` – the counters
  (e.g. `wizard_start`, `pay_online`, `order_whatsapp`, `lang_en`). No cookies, no personal data.

`booking-confirmed.html` reads `?session_id={CHECKOUT_SESSION_ID}` (Stripe
substitutes it in the redirect) and shows a verified "Payment confirmed"
badge only when the Worker confirms the payment. The Stripe webhook signing
secret is stored as a Worker secret (`STRIPE_WEBHOOK_SECRET`).

Deploying a Worker change requires the Cloudflare account (wrangler or the
Workers API); everything else on the site deploys with git push.

## Notes / TODO

- Legal texts are drafts (AR/EN/MS) – have them reviewed by a lawyer before relying on them.
- Social profiles other than Instagram: add when available.
- English/Malay SEO pages: see the i18n note above.
- Product images: replace the Unsplash photos with real trip photos.
- GitHub token for pushing is stored in Windows Credential Manager
  (helper: `manager-core`); the helper script lives outside this repo.
