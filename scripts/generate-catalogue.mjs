#!/usr/bin/env node
// Regenerates the storefront fallback catalogue and the Stripe link list from D1.
//
// D1 is the source of truth for the store. This script turns a catalogue export
// into the two checked-in files the build and the Stripe-link tooling read:
//   apps/web/src/data/storeProducts.ts   (build-time fallback snapshot)
//   stripe-packages.json                 (input of create-stripe-links.ps1)
//
// Usage:
//   node scripts/generate-catalogue.mjs <catalogue.json>
//
// catalogue.json is the JSON body of GET /api/admin/products (the same shape the
// admin Products page consumes):
//   { "products": [ { "id": "soya", "nameAr": "…", "nameEn": "…",
//                     "descriptionAr": "…", "descriptionEn": "…",
//                     "variants": [ { "id": "soya-250", "nameAr": "250 مل",
//                                     "nameEn": "250 ml", "priceCents": 300,
//                                     "link": "https://buy.stripe.com/…" } ] } ] }
//
// Fetch it (admin session token required):
//   curl -H "Authorization: Bearer <token>" https://northstars.my/api/admin/products > catalogue.json
//
// Only active products/variants are written. Ids must match the Stripe metadata
// ids and the stock item ids – the script refuses duplicates.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const STORE_FILE = resolve(ROOT, 'apps/web/src/data/storeProducts.ts');
const STRIPE_FILE = resolve(ROOT, 'stripe-packages.json');

const input = process.argv[2];
if (!input) {
  console.error('Usage: node scripts/generate-catalogue.mjs <catalogue.json>');
  process.exit(1);
}

const data = JSON.parse(readFileSync(resolve(input), 'utf8'));
const products = Array.isArray(data.products) ? data.products : [];
if (!products.length) {
  console.error('catalogue.json has no products – refusing to write an empty store.');
  process.exit(1);
}

const seen = new Set();
const entries = [];
for (const product of products) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  for (const variant of variants) {
    if (variant.status && variant.status !== 'active') continue;
    if (!variant.id || !variant.link) {
      console.error(`variant ${product.id}/${variant.id || '?'} has no id or Stripe link`);
      process.exit(1);
    }
    if (seen.has(variant.id)) {
      console.error(`duplicate variant id: ${variant.id}`);
      process.exit(1);
    }
    seen.add(variant.id);
    const name = [product.nameAr, variant.nameAr].filter(Boolean).join(' – ');
    const nameEn = [product.nameEn, variant.nameEn].filter(Boolean).join(' – ');
    entries.push({
      id: variant.id,
      name,
      nameEn,
      priceMyr: Number(variant.priceCents || 0) / 100,
      link: variant.link,
      summary: product.descriptionAr || '',
      summaryEn: product.descriptionEn || ''
    });
  }
}
if (!entries.length) {
  console.error('no active variants with a Stripe link – nothing written.');
  process.exit(1);
}

const q = (value) => "'" + String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

const tsSource = readFileSync(STORE_FILE, 'utf8');
const startMarker = 'export const STORE_PRODUCTS: readonly StoreProduct[] = [';
const start = tsSource.indexOf(startMarker);
const end = tsSource.indexOf('\n];', start);
if (start === -1 || end === -1) {
  console.error('could not find the STORE_PRODUCTS block in storeProducts.ts');
  process.exit(1);
}
const body = entries
  .map(
    (e) => `  {
    id: ${q(e.id)},
    name: ${q(e.name)},
    nameEn: ${q(e.nameEn)},
    priceMyr: ${e.priceMyr},
    link: ${q(e.link)},
    summary: ${q(e.summary)},
    summaryEn: ${q(e.summaryEn)}
  }`
  )
  .join(',\n');
const nextTs =
  tsSource.slice(0, start) + startMarker + '\n' + body + '\n];' + tsSource.slice(end + 3);
writeFileSync(STORE_FILE, nextTs);

// Physical products are shipped; the store has no digital SKUs yet.
const stripePackages = entries.map((e) => ({
  pkg: e.id,
  name: e.name,
  amount: e.priceMyr,
  shipping: true
}));
writeFileSync(STRIPE_FILE, JSON.stringify(stripePackages, null, 2) + '\n');

console.log(`Wrote ${entries.length} products to storeProducts.ts and stripe-packages.json`);
