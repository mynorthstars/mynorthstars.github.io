import { describe, expect, it } from 'vitest';

import {
  PACKAGES,
  depositFor,
  findPackagesInText,
  localizePackageNames,
  packageById,
  packagesPrompt,
  priceLabel
} from './packages';

describe('Chin-Chao package catalogue', () => {
  it('has unique ids and positive prices', () => {
    const ids = new Set(PACKAGES.map((p) => p.id));
    expect(ids.size).toBe(PACKAGES.length);
    PACKAGES.forEach((p) => expect(p.priceMyr).toBeGreaterThan(0));
  });

  it('matches packages mentioned by their Arabic or English name', () => {
    // The duration alone is ambiguous – only the package with a unique name wins.
    const byArabic = findPackagesInText('أنصحك بماليزيا · 7 أيام / 6 ليالٍ لأنها مناسبة');
    expect(byArabic.map((p) => p.id)).toEqual(['malaysia-0']);

    const byEnglish = findPackagesInText('Try the Cappadocia 4 days / 3 nights option.');
    expect(byEnglish.map((p) => p.id)).toEqual(['turkey-2']);

    expect(findPackagesInText('مرحبا كيف حالك')).toEqual([]);
  });

  it('computes the 20% deposit rounded to the nearest RM 10', () => {
    expect(depositFor(4900)).toBe(980);
    expect(depositFor(180)).toBe(40); // 36 → 40
    expect(depositFor(10)).toBe(0); // 2 → 0
  });

  it('rewrites Arabic package names on non-Arabic pages', () => {
    const pkg = PACKAGES[0]!;
    expect(localizePackageNames('جرب ' + pkg.name, 'en')).toBe('جرب ' + pkg.nameEn);
    // A quoted pair collapses to the English name once.
    expect(localizePackageNames(`"${pkg.name}" (${pkg.nameEn})`, 'en')).toBe(pkg.nameEn);
    // Arabic pages keep the source text.
    expect(localizePackageNames(pkg.name, 'ar')).toBe(pkg.name);
  });

  it('includes every package in the prompt block', () => {
    const prompt = packagesPrompt();
    PACKAGES.forEach((p) => expect(prompt).toContain(p.name));
  });

  it('keeps the English prompt free of Arabic package names', () => {
    const prompt = packagesPrompt('en');
    PACKAGES.forEach((p) => {
      expect(prompt).toContain(p.nameEn);
      expect(prompt).not.toContain(p.name);
    });
  });

  it('resolves packages by id and formats a price label', () => {
    const pkg = packageById('thailand-2');
    expect(pkg?.name).toContain('تايلاند');
    expect(priceLabel(pkg!)).toContain('9,599 RM');
  });
});
