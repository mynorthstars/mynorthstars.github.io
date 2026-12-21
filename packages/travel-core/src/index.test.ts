import { describe, expect, it } from 'vitest';

import {
  SEASONS,
  convert,
  depositAmount,
  formatMoney,
  inDateRange,
  makeReference,
  parsePackageId,
  quote,
  resolvePaymentLink,
  roundToTen,
  seasonFor
} from './index';

describe('seasonal rules', () => {
  it('matches MM-DD ranges', () => {
    expect(inDateRange('2026-05-25', '05-25', '06-10')).toBe(true);
    expect(inDateRange('2026-06-10', '05-25', '06-10')).toBe(true);
    expect(inDateRange('2026-06-11', '05-25', '06-10')).toBe(false);
  });

  it('wraps over New Year', () => {
    expect(inDateRange('2026-12-20', '12-15', '01-10')).toBe(true);
    expect(inDateRange('2027-01-05', '12-15', '01-10')).toBe(true);
    expect(inDateRange('2027-03-01', '12-15', '01-10')).toBe(false);
  });

  it('pins exact dates', () => {
    expect(inDateRange('2027-03-20', '2027-03-18', '2027-03-25')).toBe(true);
    expect(inDateRange('2026-03-20', '2027-03-18', '2027-03-25')).toBe(false);
  });

  it('takes the first matching rule and ignores empty dates', () => {
    expect(seasonFor('2026-12-24')?.multiplier).toBe(1.3);
    expect(seasonFor('')?.multiplier).toBeUndefined();
    expect(seasonFor('2026-07-01')).toBeNull();
  });
});

describe('quote', () => {
  it('applies the seasonal multiplier and rounds to 10', () => {
    const result = quote({ base: 4900, date: '2026-12-24' });
    expect(result.season?.multiplier).toBe(1.3);
    expect(result.total).toBe(6370);
  });

  it('keeps the base price outside the season', () => {
    expect(quote({ base: 4900, date: '2026-07-01' }).total).toBe(4900);
  });

  it('adds add-ons after the seasonal adjustment', () => {
    expect(quote({ base: 4900, date: '2026-12-24', addonTotal: 120 }).total).toBe(6490);
  });

  it('never applies seasons to symbolic amounts or services', () => {
    expect(quote({ base: 10, date: '2026-12-24' }).season).toBeNull();
    expect(quote({ base: 4900, date: '2026-12-24', isService: true }).total).toBe(4900);
  });

  it('uses custom rules when given', () => {
    const rules = [{ label: 'test', from: '01-01', to: '01-31', multiplier: 2 }];
    expect(quote({ base: 100, date: '2026-01-15', rules }).total).toBe(200);
  });
});

describe('deposit and rounding', () => {
  it('rounds to the nearest 10', () => {
    expect(roundToTen(1234)).toBe(1230);
    expect(depositAmount(4900, 0.2)).toBe(980);
    expect(depositAmount(6370, 0.2)).toBe(1270);
  });
});

describe('currency display', () => {
  it('converts from MYR', () => {
    expect(convert(100, 'MYR')).toBe(100);
    expect(convert(100, 'SAR')).toBe(85);
    expect(convert(100, 'USD')).toBe(23);
  });

  it('keeps cents for small amounts', () => {
    expect(convert(1, 'USD')).toBe(0.23);
  });

  it('formats with the currency label', () => {
    expect(formatMoney(4900, 'MYR')).toBe('4,900 ر.م');
    expect(formatMoney(4900, 'SAR')).toBe('4,165 ر.س');
  });
});

describe('booking reference', () => {
  it('builds NS-YYMMDD-XXX', () => {
    const ref = makeReference(new Date(2026, 0, 5), () => 0.123456);
    expect(ref).toMatch(/^NS-260105-[A-Z0-9]{3}$/);
  });
});

describe('package ids and payment links', () => {
  it('parses country-index ids', () => {
    expect(parsePackageId('malaysia-6')).toEqual({ country: 'malaysia', index: 6 });
    expect(parsePackageId('services-0')).toEqual({ country: 'services', index: 0 });
    expect(parsePackageId('invalid')).toBeNull();
  });

  it('resolves the most specific payment link', () => {
    const links = {
      byPackage: { 'malaysia-0:full': 'link-a', 'malaysia-1': 'link-b' },
      full: 'link-full',
      deposit: 'link-deposit'
    };
    expect(resolvePaymentLink(links, 'malaysia-0', 'full')).toBe('link-a');
    expect(resolvePaymentLink(links, 'malaysia-1', 'deposit')).toBe('link-b');
    expect(resolvePaymentLink(links, 'turkey-0', 'full')).toBe('link-full');
    expect(resolvePaymentLink(links, 'turkey-0', 'deposit')).toBe('link-deposit');
    expect(resolvePaymentLink({ byPackage: {} }, 'turkey-0', 'full')).toBe('');
  });
});

describe('season configuration', () => {
  it('keeps the three legacy rules', () => {
    expect(SEASONS).toHaveLength(3);
  });
});
