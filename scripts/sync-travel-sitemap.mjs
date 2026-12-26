// Adds the travel content hub URLs (destinations, cities, places, hotels,
// offers, blog articles and the new info pages) to the static sitemap.
// Idempotent: run after editing apps/web/src/content/travel/*.ts.
//
// Usage: node scripts/sync-travel-sitemap.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const sitemapPath = resolve(root, 'apps/web/public/sitemap.xml');
const contentDir = resolve(root, 'apps/web/src/content/travel');

const destinationsSrc = readFileSync(resolve(contentDir, 'destinations.ts'), 'utf8');
const placesSrc = readFileSync(resolve(contentDir, 'places.ts'), 'utf8');
const articlesSrc = readFileSync(resolve(contentDir, 'articles.ts'), 'utf8');

const [destBlock, citiesBlock] = destinationsSrc.split('export const CITIES');
const [articlesBlock] = articlesSrc.split('export const OFFERS');
const [attractionsBlock, restOfPlaces] = placesSrc.split('export const RESTAURANTS');
const [restaurantsBlock, mallsAndHotels] = restOfPlaces.split('export const MALLS');
const [mallsBlock, hotelsBlock] = mallsAndHotels.split('export const HOTELS');

const destSlugs = [...(destBlock || '').matchAll(/^\s{4}slug: '([^']+)'/gm)].map((m) => m[1]);
const cities = [
  ...(citiesBlock || '').matchAll(/^\s{4}slug: '([^']+)',\s*\n\s{4}country: '([^']+)'/gm)
].map((m) => ({ slug: m[1], country: m[2] }));
const poiSlugs = [
  ...(attractionsBlock || '').matchAll(/^\s{4}slug: '([^']+)',\s*\n\s{4}type: '/gm),
  ...(restaurantsBlock || '').matchAll(/^\s{4}slug: '([^']+)',\s*\n\s{4}type: '/gm),
  ...(mallsBlock || '').matchAll(/^\s{4}slug: '([^']+)',\s*\n\s{4}type: '/gm)
].map((m) => m[1]);
const hotelSlugs = [...(hotelsBlock || '').matchAll(/^\s{4}slug: '([^']+)'/gm)].map((m) => m[1]);
const articleSlugs = [...(articlesBlock || '').matchAll(/^\s{4}slug: '([^']+)'/gm)].map(
  (m) => m[1]
);

const paths = new Set([
  '/destinations/',
  '/offers/',
  '/blog/',
  '/travel-info/',
  '/booking-terms/',
  '/credentials/'
]);
for (const slug of destSlugs) {
  paths.add(`/destinations/${slug}/`);
  paths.add(`/offers/${slug}/`);
}
for (const c of cities) paths.add(`/destinations/${c.country}/${c.slug}/`);
for (const slug of poiSlugs) paths.add(`/places/${slug}/`);
for (const slug of hotelSlugs) paths.add(`/hotels/${slug}/`);
for (const slug of articleSlugs) paths.add(`/blog/${slug}/`);

const sitemap = readFileSync(sitemapPath, 'utf8');
const altLinks = (path) =>
  `<xhtml:link rel="alternate" hreflang="ar" href="https://alyafie.my${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="en" href="https://alyafie.my/en${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="ms" href="https://alyafie.my/ms${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="x-default" href="https://alyafie.my${path}"/>`;

const entries = [];
for (const path of [...paths].sort()) {
  for (const loc of ['', '/en', '/ms']) {
    entries.push(`  <url><loc>https://alyafie.my${loc}${path}</loc>${altLinks(path)}</url>`);
  }
}

const missing = entries.filter((line) => {
  const loc = line.match(/<loc>([^<]+)<\/loc>/)?.[1];
  return loc && !sitemap.includes(`<loc>${loc}</loc>`);
});

if (!missing.length) {
  console.log(`Sitemap already has all ${entries.length} travel content URLs.`);
  process.exit(0);
}

const next = sitemap.replace('</urlset>', missing.join('\n') + '\n</urlset>');
writeFileSync(sitemapPath, next);
console.log(
  `Added ${missing.length} URLs (out of ${entries.length}) for ${paths.size} travel content paths.`
);
