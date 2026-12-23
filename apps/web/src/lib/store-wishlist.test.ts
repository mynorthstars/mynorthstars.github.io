import { beforeEach, describe, expect, it } from 'vitest';

import { readWishlist, toggleWishlist } from './store-wishlist';

describe('store wishlist', () => {
  beforeEach(() => window.localStorage.clear());

  it('toggles ids and persists them', () => {
    expect(readWishlist()).toEqual([]);
    toggleWishlist('soya-250');
    toggleWishlist('soya-500');
    expect(readWishlist()).toEqual(['soya-250', 'soya-500']);
    toggleWishlist('soya-250');
    expect(readWishlist()).toEqual(['soya-500']);
  });

  it('ignores corrupt storage', () => {
    window.localStorage.setItem('ns_store_wishlist', '{not json');
    expect(readWishlist()).toEqual([]);
  });
});
