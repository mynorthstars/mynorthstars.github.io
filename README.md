# Northstar Travel website

Marketing site for **Northstar Travel** (نورث ستار للسياحة والسفر), a travel
agency in Kuala Lumpur that designs halal-friendly trips to Malaysia and
neighbouring countries for Arabic-speaking travellers.

Live at: **https://northstars.my** (GitHub Pages + Namecheap DNS)

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Main one-page site (hero, services, destinations, packages, booking) |
| `privacy.html` | Privacy policy |
| `terms.html` | Terms and conditions |
| `404.html` | Not-found page (GitHub Pages serves it automatically) |
| `robots.txt`, `sitemap.xml` | Search-engine files |
| `CNAME` | Custom domain (`northstars.my`) for GitHub Pages |

## Architecture

- **Static site** – plain HTML, no build step, no server.
- **Tailwind CSS** via the Play CDN; the brand theme (colors, fonts) lives in
  one shared file: `assets/js/tailwind-config.js`. Edit it once, all pages follow.
- **Fonts**: Cairo (headings) + Tajawal (body) from Google Fonts.
- **Icons**: Lucide (loaded from unpkg).
- **Images**: self-hosted in `assets/img/` (no hotlinking).
- **Forms** (`search`, `booking`): the site is static, so on submit they build a
  pre-filled message and open the business WhatsApp
  (`wa.me/601157829925`). No data is stored anywhere.
- **Prices**: base currency is MYR. The SAR toggle converts with the
  `MYR_TO_SAR_RATE` constant in the script at the bottom of `index.html`
  (display only – update it when the rate changes).

## Editing

- Texts, packages, prices, testimonials: `index.html`.
- Brand colors / fonts: `assets/js/tailwind-config.js`.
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

## DNS (Namecheap)

- `northstars.my` → A records `185.199.108.153`, `185.199.109.153`,
  `185.199.110.153`, `185.199.111.153`
- `www.northstars.my` → CNAME `mynorthstars.github.io`

## Notes / TODO

- English version: planned (the site is Arabic-only for now).
- Social profiles other than Instagram: add when available.
- Legal texts are generic drafts – have them reviewed before relying on them.
- GitHub token for pushing is stored in Windows Credential Manager
  (helper: `manager-core`); the helper script lives outside this repo.
