import { describe, expect, it } from 'vitest';

import {
  BOOKABLE_PRODUCTS,
  CATALOGUE,
  COUNTRIES,
  DESTINATION_COUNTRIES,
  PACKAGES,
  PACKAGE_TYPES,
  PAYMENT_LINKS,
  SECOND_HOME_PACKAGES,
  SERVICES,
  packagesByCountry,
  productById
} from './index';

const EXPECTED_PRICE_ARRAY = [
  4900, 5900, 7900, 180, 150, 1200, 10, 2500, 2200, 5199, 5999, 9599, 2200, 5299, 6199, 8599, 2400,
  5699, 1800, 4799, 4799, 3200
];

const EXPECTED_BOOKABLE_IDS = [
  'malaysia-0',
  'malaysia-1',
  'malaysia-2',
  'malaysia-3',
  'malaysia-4',
  'malaysia-5',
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

describe('catalogue structure', () => {
  it('has 22 packages, 15 services and 25 bookable Travel products', () => {
    expect(PACKAGES).toHaveLength(22);
    expect(SERVICES).toHaveLength(15);
    expect(CATALOGUE).toHaveLength(37);
    expect(BOOKABLE_PRODUCTS).toHaveLength(25);
    expect(COUNTRIES).toHaveLength(5);
  });

  it('keeps the 3 second-home explorer packages for NorthStar Ventures only', () => {
    expect(SECOND_HOME_PACKAGES.map((p) => p.id)).toEqual([
      'malaysia-6',
      'malaysia-7',
      'malaysia-8'
    ]);
    for (const id of ['malaysia-6', 'malaysia-7', 'malaysia-8']) {
      expect(
        BOOKABLE_PRODUCTS.some((p) => p.id === id),
        id
      ).toBe(false);
    }
  });

  it('keeps unique ids and the expected bookable id set', () => {
    expect(new Set(CATALOGUE.map((p) => p.id)).size).toBe(CATALOGUE.length);
    expect(BOOKABLE_PRODUCTS.map((p) => p.id)).toEqual(EXPECTED_BOOKABLE_IDS);
  });

  it('matches the expected price array exactly', () => {
    expect(PACKAGES.map((p) => p.myr)).toEqual(EXPECTED_PRICE_ARRAY);
  });

  it('keeps the expected country associations', () => {
    expect(packagesByCountry('malaysia')).toHaveLength(6);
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

  it('maps every destination option', () => {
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
