import { describe, expect, it } from 'vitest';

import {
  BUSINESS_ORDER,
  BUSINESSES,
  EMAILS,
  GROUP,
  GROUP_EMAIL,
  brandFor,
  businessForPath,
  emailFor
} from './index';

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
    expect(businessForPath('/medical/')).toBe('medical');
    expect(businessForPath('/medical')).toBe('medical');
    expect(businessForPath('/medical/consultation/')).toBe('medical');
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
  it('exposes the parent and the four siblings exactly once', () => {
    expect(GROUP.name).toBe('NorthStars by Alyafie Group');
    expect(BUSINESS_ORDER.map((key) => BUSINESSES[key].name)).toEqual([
      'NorthStar Travel',
      'Al-Gharamah Medical Tourism',
      'NorthStar eCommerce',
      'NorthStar Ventures'
    ]);
  });

  it('resolves every brand key', () => {
    expect(brandFor('group')).toBe(GROUP);
    expect(brandFor('travel')).toBe(BUSINESSES.travel);
  });
});

describe('email architecture', () => {
  it('gives every business its own info, sales and contact mailbox', () => {
    expect(EMAILS.travel).toEqual({
      info: 't.info@northstars.my',
      sales: 't.sales@northstars.my',
      contact: 't.contact@northstars.my'
    });
    expect(EMAILS.ecommerce).toEqual({
      info: 'e.info@northstars.my',
      sales: 'e.sales@northstars.my',
      contact: 'e.contact@northstars.my'
    });
    expect(EMAILS.ventures).toEqual({
      info: 'v.info@northstars.my',
      sales: 'v.sales@northstars.my',
      contact: 'v.contact@northstars.my'
    });
    expect(EMAILS.medical).toEqual({
      info: 'm.info@northstars.my',
      sales: 'm.sales@northstars.my',
      contact: 'm.contact@northstars.my'
    });
  });

  it('keeps group@ as the parent inbox', () => {
    expect(GROUP_EMAIL).toBe('group@northstars.my');
    expect(EMAILS.group.info).toBe(GROUP_EMAIL);
    expect(EMAILS.group.sales).toBe(GROUP_EMAIL);
    expect(EMAILS.group.contact).toBe('contact@northstars.my');
    expect(emailFor('group', 'info')).toBe(GROUP_EMAIL);
  });

  it('does not share a mailbox between businesses', () => {
    const businessEmails = BUSINESS_ORDER.flatMap((key) => Object.values(EMAILS[key]));
    expect(new Set(businessEmails).size).toBe(businessEmails.length);
  });
});
