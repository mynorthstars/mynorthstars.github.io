// Adds the current product slugs (and the heritage store page) to the static
// sitemap. Idempotent: run it after adding products to storeProducts.ts.
//
// Usage: node scripts/sync-sitemap.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const sitemapPath = resolve(root, 'apps/web/public/sitemap.xml');
const productsPath = resolve(root, 'apps/web/src/data/storeProducts.ts');

const sitemap = readFileSync(sitemapPath, 'utf8');
const productsSource = readFileSync(productsPath, 'utf8');

// Product slugs are the unique `slug: '...'` values of the snapshot array.
const slugs = [...new Set([...productsSource.matchAll(/^\s*slug: '([^']+)'/gm)].map((m) => m[1]))];
if (!slugs.length) {
  console.error('No product slugs found in storeProducts.ts');
  process.exit(1);
}

const altLinks = (path) =>
  `<xhtml:link rel="alternate" hreflang="ar" href="https://northstars.my${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="en" href="https://northstars.my/en${path}"/>` +
  `<xhtml:link rel="alternate" hreflang="ms" href="https://northstars.my/ms${path}"/>`;

const entries = [];
const pagePaths = ['/ecommerce/heritage/'];
for (const path of pagePaths) {
  if (!sitemap.includes('https://northstars.my' + path + '</loc>')) {
    entries.push(
      `  <url><loc>https://northstars.my${path}</loc>${altLinks(path)}</url>`,
      `  <url><loc>https://northstars.my/en${path}</loc>${altLinks(path)}</url>`,
      `  <url><loc>https://northstars.my/ms${path}</loc>${altLinks(path)}</url>`
    );
  }
}
for (const slug of slugs) {
  const path = `/products/${slug}/`;
  if (sitemap.includes('https://northstars.my' + path + '</loc>')) continue;
  entries.push(
    `  <url><loc>https://northstars.my${path}</loc>${altLinks(path)}<xhtml:link rel="alternate" hreflang="x-default" href="https://northstars.my${path}"/></url>`,
    `  <url><loc>https://northstars.my/en${path}</loc>${altLinks(path)}</url>`,
    `  <url><loc>https://northstars.my/ms${path}</loc>${altLinks(path)}</url>`
  );
}

if (!entries.length) {
  console.log('Sitemap already up to date.');
  process.exit(0);
}

const next = sitemap.replace('</urlset>', entries.join('\n') + '\n</urlset>');
writeFileSync(sitemapPath, next);
console.log(`Added ${entries.length} URLs to sitemap.xml`);
