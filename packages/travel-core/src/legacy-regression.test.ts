// Differential regression tests: travel-core vs. the ORIGINAL implementation.
//
// The legacy logic below is copied verbatim (only wrapped in functions) from
// assets/js/booking.js and assets/js/site.js at the migration baseline. The
// test drives both implementations with the same inputs and requires equal
// output, so a silent change to pricing, seasonality, deposits, currency,
// references or payment-link resolution fails the suite.
//
// Additionally the SEASONS/RATES data is read from the live legacy files, so a
// change there is caught too (until the legacy site is retired in Phase 4).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import {
  RATES,
  SEASONS,
  convert,
  depositAmount,
  formatAmount,
  makeReference,
  quote,
  resolvePaymentLink,
  seasonFor,
  type PaymentLinks
} from './index';

/* ---------- Frozen copy of the legacy logic ---------- */

const legacyInRange = (dateStr: string, from: string, to: string) => {
  const md = dateStr.slice(5);
  if (from.length === 5 && to.length === 5) {
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
  }
  return dateStr >= from && dateStr <= to;
};

const legacySeasonFor = (dateStr: string, seasons: typeof SEASONS) => {
  if (!dateStr) return { label: '', multiplier: 1 };
  return seasons.find((s) => legacyInRange(dateStr, s.from, s.to)) || { label: '', multiplier: 1 };
};

const legacyQuote = (base: number, date: string, addonTotal: number, isService: boolean) => {
  const season =
    base >= 50 && !isService ? legacySeasonFor(date, SEASONS) : { label: '', multiplier: 1 };
  const raw = base * season.multiplier;
  const total = Math.round((raw + addonTotal) / 10) * 10;
  return { total, base: raw, addonTotal, seasonLabel: season.label };
};

const legacyDeposit = (total: number, rate: number) => Math.round((total * rate) / 10) * 10;

const legacyConvert = (myr: number, currency: 'MYR' | 'SAR' | 'USD', rates: typeof RATES) => {
  if (currency === 'MYR') return myr;
  const value = myr * (rates[currency] || 1);
  return value < 10 ? Math.round(value * 100) / 100 : Math.round(value);
};

const legacyMakeRef = (d: Date, random: () => number) => {
  const stamp =
    String(d.getFullYear()).slice(2) +
    String(d.getMonth() + 1).padStart(2, '0') +
    String(d.getDate()).padStart(2, '0');
  const rand = random().toString(36).slice(2, 5).toUpperCase();
  return 'NS-' + stamp + '-' + rand;
};

const legacyPaymentLink = (
  links: { byPackage: Record<string, string>; full?: string; deposit?: string },
  pkgId: string,
  mode: 'full' | 'deposit'
) => links.byPackage[pkgId + ':' + mode] || links.byPackage[pkgId] || links[mode] || '';

/* ---------- The legacy data read from the live source files ---------- */

// The legacy data read from the live source files (tests run from the repo root)
import { resolve } from 'node:path';

const bookingSource = readFileSync(resolve(process.cwd(), 'assets/js/booking.js'), 'utf8');
const siteSource = readFileSync(resolve(process.cwd(), 'assets/js/site.js'), 'utf8');

function extract<T>(source: string, pattern: RegExp): T {
  const match = pattern.exec(source);
  if (!match) throw new Error('legacy pattern not found');
  return new Function('return ' + match[1])() as T;
}

const legacySeasons = extract<typeof SEASONS>(bookingSource, /const SEASONS = (\[[\s\S]*?\]);/);
const legacyRates = extract<typeof RATES>(siteSource, /const RATES = (\{[^}]*\});/);

/* ---------- Tests ---------- */

const dates = [
  '',
  '2026-01-01',
  '2026-05-24',
  '2026-05-25',
  '2026-06-10',
  '2026-06-11',
  '2026-12-14',
  '2026-12-15',
  '2026-12-31',
  '2027-01-05',
  '2027-01-10',
  '2027-01-11',
  '2027-03-17',
  '2027-03-18',
  '2027-03-25',
  '2027-03-26',
  '2028-02-29'
];
const bases = [10, 49, 50, 180, 1200, 4900, 5199, 7900, 9599];
const addonTotals = [0, 80, 120, 370];

describe('legacy data parity', () => {
  it('keeps the same SEASONS rules as booking.js', () => {
    expect(SEASONS).toEqual(legacySeasons);
  });

  it('keeps the same currency rates as site.js', () => {
    // New currencies (Gulf, Egypt, Jordan) may be added, but every legacy
    // rate must keep its exact value.
    for (const [code, rate] of Object.entries(legacyRates)) {
      expect(RATES[code as keyof typeof RATES], code).toBe(rate);
    }
  });
});

describe('quote parity with booking.js', () => {
  it('matches the legacy quote for every combination', () => {
    for (const date of dates) {
      for (const base of bases) {
        for (const addonTotal of addonTotals) {
          for (const isService of [false, true]) {
            const legacy = legacyQuote(base, date, addonTotal, isService);
            const next = quote({ base, date, addonTotal, isService });
            expect(next.total, `${base}/${date}/${addonTotal}/${isService}`).toBe(legacy.total);
            expect(next.base).toBeCloseTo(legacy.base, 10);
            expect(next.addonTotal).toBe(legacy.addonTotal);
            expect(next.season?.label ?? '').toBe(legacy.seasonLabel);
          }
        }
      }
    }
  });
});

describe('deposit parity with booking.js', () => {
  it('matches the legacy deposit rounding', () => {
    for (const total of [10, 99, 1000, 4900, 6370, 12345]) {
      for (const rate of [0.2, 0.25, 0.3]) {
        expect(depositAmount(total, rate)).toBe(legacyDeposit(total, rate));
      }
    }
  });
});

describe('currency parity with site.js', () => {
  it('matches the legacy conversion', () => {
    for (const amount of [0, 1, 3, 6, 10, 12, 100, 180, 4900, 7900, 9599]) {
      for (const currency of ['MYR', 'SAR', 'USD'] as const) {
        expect(convert(amount, currency)).toBe(legacyConvert(amount, currency, RATES));
      }
    }
  });

  it('matches the legacy number formatting', () => {
    expect(formatAmount(4900)).toBe((4900).toLocaleString('en-US'));
  });
});

describe('reference parity with booking.js', () => {
  it('matches the legacy NS-YYMMDD-XXX format', () => {
    const fixedDate = new Date(2026, 6, 9);
    const fixedRandom = () => 0.424242;
    expect(makeReference(fixedDate, fixedRandom)).toBe(legacyMakeRef(fixedDate, fixedRandom));
    expect(makeReference(fixedDate, fixedRandom)).toMatch(/^NS-260709-[A-Z0-9]{3}$/);
  });
});

describe('payment link parity with booking.js', () => {
  it('matches the legacy fallback chain', () => {
    const scenarios: PaymentLinks[] = [
      { byPackage: { 'malaysia-0:full': 'a', 'malaysia-1': 'b' }, full: 'f', deposit: 'd' },
      { byPackage: {}, full: 'f', deposit: 'd' },
      { byPackage: {} }
    ];
    const ids = ['malaysia-0', 'malaysia-1', 'turkey-9'];
    for (const links of scenarios) {
      for (const id of ids) {
        for (const mode of ['full', 'deposit'] as const) {
          expect(resolvePaymentLink(links, id, mode)).toBe(legacyPaymentLink(links, id, mode));
        }
      }
    }
  });
});

describe('season lookup parity', () => {
  it('matches legacy seasonFor for all dates', () => {
    for (const date of dates) {
      const legacy = legacySeasonFor(date, SEASONS);
      const next = seasonFor(date);
      expect(next?.label ?? '', date).toBe(legacy.label);
      expect(next?.multiplier ?? 1).toBe(legacy.multiplier);
    }
  });
});
