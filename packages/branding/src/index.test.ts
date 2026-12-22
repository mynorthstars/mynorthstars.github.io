import { describe, expect, it } from 'vitest';

import { BUSINESS_ORDER, BUSINESSES, GROUP, brandFor, businessForPath } from './index';

describe('businessForPath', () => {
  it('returns Travel only for the home page', () => {
    expect(businessForPath('/')).toBe('travel');
    expect(businessForPath('/index.html')).toBe('travel');
  });

  it('returns null for pages that belong to no business', () => {
    expect(businessForPath('/privacy/')).toBeNull();
    expect(businessForPath('/terms/')).toBeNull();
    expect(businessForPath('/travel-guide/')).toBeNull();
    expect(businessForPath('/booking-confirmed/')).toBeNull();
  });

  it('returns the matching sibling for its route', () => {
    expect(businessForPath('/ecommerce/')).toBe('ecommerce');
    expect(businessForPath('/ecommerce')).toBe('ecommerce');
    expect(businessForPath('/ecommerce/checkout/')).toBe('ecommerce');
    expect(businessForPath('/ventures/')).toBe('ventures');
  });

  it('returns null on the group page', () => {
    expect(businessForPath('/group/')).toBeNull();
    expect(businessForPath('/group')).toBeNull();
    expect(businessForPath('/group.html')).toBeNull();
  });

  it('keeps Travel as the default business', () => {
    expect(BUSINESS_ORDER[0]).toBe('travel');
  });
});

describe('brands', () => {
  it('exposes the parent and the three siblings exactly once', () => {
    expect(GROUP.name).toBe('NorthStars Group');
    expect(BUSINESS_ORDER.map((key) => BUSINESSES[key].name)).toEqual([
      'NorthStar Travel',
      'NorthStar eCommerce',
      'NorthStar Ventures'
    ]);
  });

  it('resolves every brand key', () => {
    expect(brandFor('group')).toBe(GROUP);
    expect(brandFor('travel')).toBe(BUSINESSES.travel);
  });
});
