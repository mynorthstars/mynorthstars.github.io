import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  STORE_PRODUCTS,
  findStoreProductsInText,
  storePitch,
  storeProductsLines,
  storeProductsPrompt,
  storeProductsShort
} from './storeProducts';

describe('store products', () => {
  it('has unique ids, positive prices and a payment or product link', () => {
    expect(new Set(STORE_PRODUCTS.map((p) => p.id)).size).toBe(STORE_PRODUCTS.length);
    STORE_PRODUCTS.forEach((p) => {
      expect(p.priceMyr).toBeGreaterThan(0);
      // Soy milk uses fixed Stripe links; the heritage range sells through the
      // cart and points at its own product page.
      expect(p.link).toMatch(/^(https:\/\/buy\.stripe\.com\/|\/products\/)/);
    });
  });

  it('finds a named product or the whole soy range', () => {
    expect(findStoreProductsInText('buy soya pls').map((p) => p.id)).toEqual([
      'soya-250',
      'soya-500',
      'soya-1000'
    ]);
    expect(findStoreProductsInText('I want soy milk – 500 ml').map((p) => p.id)).toEqual([
      'soya-500'
    ]);
    expect(findStoreProductsInText('hello')).toEqual([]);
  });

  it('writes one line per product in each language', () => {
    expect(storeProductsPrompt('ar')).toContain('حليب الصويا – 250 مل');
    expect(storeProductsPrompt('en')).toContain('Soy milk – 250 ml');
    expect(storeProductsPrompt('en')).not.toContain('حليب');
    expect(storeProductsShort('en')).toContain('Soy milk – 250 ml (3 RM)');
    expect(storeProductsLines('en')[0]).toBe('• Soy milk – 250 ml: 3 RM');
    expect(storePitch('en')).toContain('plant-based');
    expect(storePitch('ar')).toContain('حليب صويا');
  });

  it('lists every product detail page in the sitemap', () => {
    const sitemap = readFileSync(resolve(process.cwd(), 'apps/web/public/sitemap.xml'), 'utf8');
    const slugs = [...new Set(STORE_PRODUCTS.map((p) => p.slug))];
    slugs.forEach((slug) => {
      expect(sitemap, slug).toContain('https://northstars.my/products/' + slug + '/');
      expect(sitemap, slug).toContain('https://northstars.my/en/products/' + slug + '/');
      expect(sitemap, slug).toContain('https://northstars.my/ms/products/' + slug + '/');
    });
  });
});
