import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  BOOKABLE_PRODUCTS,
  CATALOGUE,
  COUNTRIES,
  DESTINATION_COUNTRIES,
  PACKAGES,
  PACKAGE_TYPES,
  PAYMENT_LINKS,
  SERVICES,
  packagesByCountry,
  productById
} from './index';

const LEGACY_PRICE_ARRAY = [
  4900, 5900, 7900, 180, 150, 1200, 10, 5199, 5999, 9599, 2200, 5299, 6199, 8599, 2400, 5699, 1800,
  4799, 4799, 3200
];

const EXPECTED_BOOKABLE_IDS = [
  'malaysia-0',
  'malaysia-1',
  'malaysia-2',
  'malaysia-3',
  'malaysia-4',
  'malaysia-5',
  'malaysia-6',
  'thailand-0',
  'thailand-1',
  'thailand-2',
  'thailand-3',
  'indonesia-0',
  'indonesia-1',
  'indonesia-2',
  'indonesia-3',
  'singapore-0',
  'singapore-1',
  'turkey-0',
  'turkey-1',
  'turkey-2',
  'services-0',
  'services-1',
  'services-2',
  'services-3',
  'services-4',
  'services-5'
];

// The legacy booking module is the reference for the commercial Stripe links
// until the old site is retired.
function legacyPaymentLinks(): Record<string, string> {
  const source = readFileSync(resolve(process.cwd(), 'assets/js/booking.js'), 'utf8');
  const match = /byPackage:\s*(\{[\s\S]*?\n {6}\})/.exec(source);
  if (!match?.[1]) throw new Error('byPackage not found in booking.js');
  return new Function('return ' + match[1])() as Record<string, string>;
}

describe('catalogue structure', () => {
  it('has 20 packages, 16 services and 26 bookable products', () => {
    expect(PACKAGES).toHaveLength(20);
    expect(SERVICES).toHaveLength(16);
    expect(CATALOGUE).toHaveLength(36);
    expect(BOOKABLE_PRODUCTS).toHaveLength(26);
    expect(COUNTRIES).toHaveLength(5);
  });

  it('keeps unique ids and the legacy bookable id set', () => {
    expect(new Set(CATALOGUE.map((p) => p.id)).size).toBe(CATALOGUE.length);
    expect(BOOKABLE_PRODUCTS.map((p) => p.id)).toEqual(EXPECTED_BOOKABLE_IDS);
  });

  it('matches the legacy price array exactly', () => {
    expect(PACKAGES.map((p) => p.myr)).toEqual(LEGACY_PRICE_ARRAY);
  });

  it('keeps the legacy country associations', () => {
    expect(packagesByCountry('malaysia')).toHaveLength(7);
    expect(packagesByCountry('thailand')).toHaveLength(4);
    expect(packagesByCountry('indonesia')).toHaveLength(4);
    expect(packagesByCountry('singapore')).toHaveLength(2);
    expect(packagesByCountry('turkey')).toHaveLength(3);
  });

  it('finds products by id', () => {
    expect(productById('malaysia-2')?.myr).toBe(7900);
    expect(productById('services-5')?.kind).toBe('service');
    expect(productById('missing')).toBeUndefined();
  });
});

describe('payments', () => {
  it('keeps the exact legacy Stripe Payment Links', () => {
    expect(PAYMENT_LINKS.byPackage).toEqual(legacyPaymentLinks());
  });

  it('only references catalogue products', () => {
    for (const key of Object.keys(PAYMENT_LINKS.byPackage)) {
      expect(productById(key.split(':')[0] ?? ''), key).toBeDefined();
    }
  });
});

describe('search integration data', () => {
  it('derives package-type options that all match products', () => {
    expect(PACKAGE_TYPES.length).toBeGreaterThan(0);
    for (const type of PACKAGE_TYPES) {
      expect(
        PACKAGES.some((p) => p.title === type),
        type
      ).toBe(true);
    }
  });

  it('maps every legacy destination option', () => {
    for (const destination of [
      'كوالالمبور',
      'لنكاوي',
      'بينانج',
      'بورنيو',
      'تايلاند',
      'إندونيسيا',
      'سنغافورة',
      'تركيا',
      'جميع الوجهات'
    ]) {
      expect(DESTINATION_COUNTRIES[destination], destination).toBeDefined();
    }
  });
});
