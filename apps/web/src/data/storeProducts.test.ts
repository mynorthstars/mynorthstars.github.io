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
  it('has unique ids, positive prices and Stripe links', () => {
    expect(new Set(STORE_PRODUCTS.map((p) => p.id)).size).toBe(STORE_PRODUCTS.length);
    STORE_PRODUCTS.forEach((p) => {
      expect(p.priceMyr).toBeGreaterThan(0);
      expect(p.link).toMatch(/^https:\/\/buy\.stripe\.com\//);
    });
  });

  it('finds a named product or the whole soy range', () => {
    expect(findStoreProductsInText('buy soya pls').map((p) => p.id)).toEqual([
      'soya-250',
      'soya-500',
      'soya-1l'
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
});
