import { describe, expect, it } from 'vitest';

import en from '../dictionaries/en.json';
import ms from '../dictionaries/ms.json';
import {
  LOCALES,
  detectLocale,
  dirFor,
  isLocale,
  localeFromPath,
  localizePath,
  stripLocale,
  translate
} from './index';

describe('locales', () => {
  it('registers Arabic, English and Malay with their direction', () => {
    expect(Object.keys(LOCALES)).toEqual(['ar', 'en', 'ms']);
    expect(dirFor('ar')).toBe('rtl');
    expect(dirFor('en')).toBe('ltr');
    expect(dirFor('ms')).toBe('ltr');
  });

  it('validates locale codes', () => {
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale(null)).toBe(false);
  });
});

describe('detectLocale', () => {
  it('prefers the stored choice', () => {
    expect(detectLocale('ms', ['en-US'])).toBe('ms');
  });

  it('falls back to the browser languages', () => {
    expect(detectLocale(null, ['en-GB'])).toBe('en');
    expect(detectLocale(null, ['fr-FR', 'ms-MY'])).toBe('ms');
  });

  it('defaults to Arabic', () => {
    expect(detectLocale(null, ['fr-FR'])).toBe('ar');
    expect(detectLocale('not-a-locale', [])).toBe('ar');
  });
});

describe('translate', () => {
  it('keeps the Arabic source for the Arabic locale', () => {
    expect(translate('السياحة والسفر', 'ar')).toBe('السياحة والسفر');
  });

  it('uses the existing dictionaries', () => {
    expect(translate('السياحة والسفر', 'en')).toBe('Travel & tourism');
    expect(translate('المجموعة', 'ms')).toBe('Kumpulan');
  });

  it('falls back to the source when a key is missing', () => {
    expect(translate('نص غير مترجم', 'en')).toBe('نص غير مترجم');
    expect(translate('', 'en')).toBe('');
  });

  it('keeps the English and Malay dictionaries in sync', () => {
    const enKeys = Object.keys(en).sort();
    const msKeys = Object.keys(ms).sort();
    expect(msKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(400);
  });
});

describe('URL-based locales', () => {
  it('reads the locale from the path (Arabic when unprefixed)', () => {
    expect(localeFromPath('/')).toBe('ar');
    expect(localeFromPath('/ecommerce/')).toBe('ar');
    expect(localeFromPath('/en/')).toBe('en');
    expect(localeFromPath('/en/ecommerce/')).toBe('en');
    expect(localeFromPath('/ms/ventures/')).toBe('ms');
  });

  it('strips the locale prefix', () => {
    expect(stripLocale('/en/ecommerce/')).toBe('/ecommerce/');
    expect(stripLocale('/ms/')).toBe('/');
    expect(stripLocale('/ventures/')).toBe('/ventures/');
  });

  it('maps a page to another locale', () => {
    expect(localizePath('/ecommerce/', 'en')).toBe('/en/ecommerce/');
    expect(localizePath('/en/ecommerce/', 'ms')).toBe('/ms/ecommerce/');
    expect(localizePath('/en/ecommerce/', 'ar')).toBe('/ecommerce/');
    expect(localizePath('/', 'ms')).toBe('/ms/');
  });
});
