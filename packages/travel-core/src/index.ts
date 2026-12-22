// Travel domain logic, extracted from the legacy booking module
// (assets/js/booking.js) without changing its rules. Pure functions only,
// so they can be tested in isolation and reused by the Worker later.

export interface SeasonRule {
  label: string;
  from: string;
  to: string;
  multiplier: number;
}

/**
 * Seasonal pricing rules – identical to SEASONS in booking.js:
 * - MM-DD ranges repeat every year and may wrap over New Year.
 * - YYYY-MM-DD ranges pin exact dates for holidays that move.
 * - The first matching rule wins.
 */
export const SEASONS: readonly SeasonRule[] = [
  { label: 'موسم الذروة – كريسماس ورأس السنة', from: '12-15', to: '01-10', multiplier: 1.3 },
  { label: 'عيد الفطر', from: '2027-03-18', to: '2027-03-25', multiplier: 1.25 },
  { label: 'عطلة المدارس في ماليزيا', from: '05-25', to: '06-10', multiplier: 1.15 }
];

export function inDateRange(date: string, from: string, to: string): boolean {
  if (!date) return false;
  // Full-date bounds compare full dates; anything else compares month-day so
  // a mixed rule can never fall back to a meaningless lexical comparison.
  const bothFull = from.length > 5 && to.length > 5;
  const value = bothFull ? date : date.slice(5);
  const start = bothFull ? from : from.slice(-5);
  const end = bothFull ? to : to.slice(-5);
  return start <= end ? value >= start && value <= end : value >= start || value <= end;
}

export function seasonFor(date: string, rules: readonly SeasonRule[] = SEASONS): SeasonRule | null {
  if (!date) return null;
  return rules.find((rule) => inDateRange(date, rule.from, rule.to)) ?? null;
}

export function roundToTen(value: number): number {
  return Math.round(value / 10) * 10;
}

export interface QuoteInput {
  base: number;
  date?: string;
  addonTotal?: number;
  rules?: readonly SeasonRule[];
  /** Standalone services never get seasonal pricing. */
  isService?: boolean;
  /** Stock-checked quantity requested (for stock validation). */
  requestedQty?: number;
  /** Available stock from D1 (null = unmanaged). */
  availableStock?: number | null;
}

export interface Quote {
  total: number;
  /** Base price after the seasonal multiplier. */
  base: number;
  season: SeasonRule | null;
  addonTotal: number;
  /** Stock status after quote. */
  stock?: {
    available: number | null;
    requested: number;
    sufficient: boolean;
    lowStock: boolean;
  };
}

export function quote({
  base,
  date = '',
  addonTotal = 0,
  rules = SEASONS,
  isService = false,
  requestedQty = 1,
  availableStock = null
}: QuoteInput): Quote {
  // Seasonal rules apply to trips only – never to symbolic amounts or services.
  const season = base >= 50 && !isService && date ? seasonFor(date, rules) : null;
  const adjusted = base * (season?.multiplier ?? 1);
  const total = roundToTen(adjusted + addonTotal);

  // Stock status.
  let stock;
  if (availableStock !== null && availableStock !== undefined) {
    const sufficient = availableStock >= requestedQty;
    const lowStock = availableStock <= 5 && availableStock >= 0;
    stock = { available: availableStock, requested: requestedQty, sufficient, lowStock };
  }

  return { total, base: adjusted, season, addonTotal, ...(stock ? { stock } : {}) };
}

export function depositAmount(total: number, rate: number): number {
  return roundToTen(total * rate);
}

/* ---------- Payment schemes (mirrors booking.js) ---------- */

export interface PaymentSchemeConfig {
  depositRate: number;
  installments: { enabled: boolean; months: number; minTotal: number };
  /** Per-package overrides, e.g. `{ 'turkey-1': { depositRate: 0.3 } }`. */
  packageSchemes: Record<string, { depositRate?: number; installments?: boolean }>;
}

/** Same defaults as PAYMENT in the legacy booking module. */
export const DEFAULT_PAYMENT_SCHEME: PaymentSchemeConfig = Object.freeze({
  depositRate: 0.2,
  installments: Object.freeze({ enabled: true, months: 3, minTotal: 3000 }),
  packageSchemes: Object.freeze({})
});

export interface ResolvedScheme {
  depositRate: number;
  installments: boolean;
  installmentMonths: number;
  installmentMin: number;
}

export function resolveScheme(
  packageId: string,
  config: PaymentSchemeConfig = DEFAULT_PAYMENT_SCHEME
): ResolvedScheme {
  const override = config.packageSchemes[packageId] ?? {};
  return {
    depositRate: override.depositRate ?? config.depositRate,
    installments: override.installments ?? config.installments.enabled,
    installmentMonths: config.installments.months || 3,
    installmentMin: config.installments.minTotal || 0
  };
}

/** Installments are offered only when enabled for the package and above the minimum. */
export function canUseInstallments(total: number, scheme: ResolvedScheme): boolean {
  return scheme.installments && total >= scheme.installmentMin;
}

/* ---------- Currency display ---------- */

export type Currency =
  'MYR' | 'SAR' | 'AED' | 'QAR' | 'KWD' | 'BHD' | 'OMR' | 'EGP' | 'JOD' | 'USD';

/**
 * Approximate display-only rates from MYR. Real charges always happen in MYR.
 * Gulf currencies are pegged to the USD; rates are rounded estimates.
 */
export const RATES: Record<Currency, number> = Object.freeze({
  MYR: 1,
  SAR: 0.85,
  AED: 0.83,
  QAR: 0.822,
  KWD: 0.069,
  BHD: 0.085,
  OMR: 0.087,
  EGP: 11.5,
  JOD: 0.16,
  USD: 0.226
});

export const CURRENCY_LABELS: Record<Currency, string> = {
  MYR: 'ر.م',
  SAR: 'ر.س',
  AED: 'د.إ',
  QAR: 'ر.ق',
  KWD: 'د.ك',
  BHD: 'د.ب',
  OMR: 'ر.ع',
  EGP: 'ج.م',
  JOD: 'د.أ',
  USD: 'دولار'
};

export function convert(amountMyr: number, currency: Currency): number {
  if (currency === 'MYR') return amountMyr;
  const value = amountMyr * RATES[currency];
  // Keep cents for tiny amounts so a 1 MYR product does not round to zero.
  return value < 10 ? Math.round(value * 100) / 100 : Math.round(value);
}

export function formatAmount(amount: number): string {
  // Two decimals only when there is a fraction (6.9 -> "6.90", 4900 -> "4,900").
  const hasFraction = Math.abs(amount % 1) > 1e-9;
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2
  });
}

export function formatMoney(amountMyr: number, currency: Currency, label?: string): string {
  return formatAmount(convert(amountMyr, currency)) + ' ' + (label ?? CURRENCY_LABELS[currency]);
}

/* ---------- Booking references ---------- */

export function makeReference(now: Date = new Date(), random: () => number = Math.random): string {
  const stamp =
    String(now.getFullYear()).slice(2) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0');
  const rand = random().toString(36).slice(2).padEnd(3, '0').slice(0, 3).toUpperCase();
  return `NS-${stamp}-${rand}`;
}

/* ---------- Package ids ---------- */

export interface PackageId {
  country: string;
  index: number;
}

/** Package ids come from the cards: `<country>-<index>` (e.g. malaysia-0). */
export function parsePackageId(id: string): PackageId | null {
  const match = /^([a-z]+)-(\d+)$/.exec(id);
  if (!match) return null;
  const [, country, index] = match;
  if (!country || !index) return null;
  return { country, index: Number(index) };
}

/* ---------- Payment links ---------- */

export interface PaymentLinks {
  byPackage: Record<string, string>;
  full?: string;
  deposit?: string;
}

export function resolvePaymentLink(
  links: PaymentLinks,
  packageId: string,
  mode: 'full' | 'deposit'
): string {
  return links.byPackage[`${packageId}:${mode}`] ?? links.byPackage[packageId] ?? links[mode] ?? '';
}
