# NorthStars website

Static site for **NorthStars** – served with GitHub Pages at
[https://northstars.my](https://northstars.my).

## Structure

```
index.html            Home page
404.html              Not-found page
CNAME                 Custom domain for GitHub Pages (northstars.my)
assets/css/style.css  Styles
assets/js/main.js     Small enhancements (mobile nav, year)
assets/img/           Images and favicon
scripts/              Local helper scripts (not part of the site)
```

## Editing the content

All visible text lives in `index.html`. Placeholders are written in
`[square brackets]` – replace them with your real company text:

- Hero headline and intro paragraph
- About section
- The three service cards
- Stats (`[10+]`, `[100+]`, `[24/7]`)
- Contact email `hello@northstars.my` (replace with the real address)

## Publishing

The site is deployed from the `mynorthstars.github.io` repository:

```powershell
git add .
git commit -m "Update website"
git push
```

GitHub Pages rebuilds automatically after each push (usually within a minute).

## DNS (Namecheap → GitHub Pages)

- `northstars.my` → A records `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- `www.northstars.my` → CNAME `mynorthstars.github.io`

In the GitHub repo settings, under **Pages**, the custom domain must be
`northstars.my` and **Enforce HTTPS** should be enabled.

## Local preview

Open `index.html` directly in a browser, or run a tiny local server:

```powershell
python -m http.server 8000
```

then visit http://localhost:8000.
