// Booking domain – pure wizard logic.
// No React, no browser APIs. All commercial calculations come from
// @northstars/travel-core; this module only orchestrates them.
import {
  DEFAULT_PAYMENT_SCHEME,
  canUseInstallments,
  depositAmount,
  formatAmount,
  makeReference,
  quote,
  resolvePaymentLink,
  resolveScheme,
  type PaymentLinks,
  type PaymentSchemeConfig,
  type Quote,
  type ResolvedScheme
} from '@northstars/travel-core';

import { COUNTRIES, PAYMENT_LINKS, productById, type TravelProduct } from '@/catalogue';

import {
  ADDONS,
  GUEST_OPTIONS,
  initialBookingState,
  type AddonId,
  type BookingState,
  type HandoffPlan,
  type OrderRecord,
  type SummaryRow,
  type WizardStep
} from './types';

/* ---------- Constants ---------- */

export const BOOKING_DRAFT_KEY = 'northstar-booking-draft';
export const BOOKING_ORDERS_KEY = 'northstar-orders';

/** Manual-transfer details (same as the legacy PAYMENT.bank). */
export const BANK_DETAILS = {
  bankName: 'Maybank',
  accountName: 'North Star Services',
  accountNumber: '564427998055'
} as const;

export const PHONE_PATTERN = /^\+?\d{7,15}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ---------- Validation ---------- */

export type BookingField = 'package' | 'date' | 'name' | 'phone' | 'email' | 'consent';

export interface StepValidation {
  ok: boolean;
  /** Arabic source message (dictionary key). */
  error?: string;
  field?: BookingField;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function normalizePhone(phone: string): string {
  return phone.trim().replace(/[\s\-().]/g, '');
}

/** Step-specific validation, mirroring the legacy wizard. */
export function validateStep(state: BookingState, minDate = ''): StepValidation {
  switch (state.step) {
    case 1: {
      const product = productById(state.packageId);
      // Quote-only services have no online price – they cannot be booked here.
      return product && product.myr !== null
        ? { ok: true }
        : { ok: false, error: 'الرجاء اختيار الباقة أولًا.', field: 'package' };
    }
    case 2:
      if (!state.date) return { ok: false, error: 'الرجاء تحديد تاريخ السفر.', field: 'date' };
      if (!isIsoDate(state.date))
        return { ok: false, error: 'الرجاء تحديد تاريخ سفر صحيح.', field: 'date' };
      if (minDate && state.date < minDate)
        return { ok: false, error: 'لا يمكن اختيار تاريخ في الماضي.', field: 'date' };
      return { ok: true };
    case 3:
      if (state.name.trim().length < 2)
        return {
          ok: false,
          error: 'الرجاء إدخال اسم صحيح (حرفان على الأقل).',
          field: 'name'
        };
      if (!PHONE_PATTERN.test(normalizePhone(state.phone)))
        return {
          ok: false,
          error: 'الرجاء إدخال رقم جوال صحيح مع رمز الدولة (مثال: +966 5X XXX XXXX).',
          field: 'phone'
        };
      if (!EMAIL_PATTERN.test(state.email.trim()))
        return { ok: false, error: 'الرجاء إدخال بريد إلكتروني صحيح.', field: 'email' };
      return { ok: true };
    case 4:
      return state.consent
        ? { ok: true }
        : {
            ok: false,
            error: 'الرجاء الموافقة على الشروط والأحكام للمتابعة.',
            field: 'consent'
          };
  }
}

/* ---------- Navigation ---------- */

export function goNext(state: BookingState): BookingState {
  return { ...state, step: Math.min(4, state.step + 1) as WizardStep };
}

export function goBack(state: BookingState): BookingState {
  return { ...state, step: Math.max(1, state.step - 1) as WizardStep };
}

/** The stepper only allows going back to completed steps. */
export function canJumpTo(state: BookingState, step: WizardStep): boolean {
  return step < state.step;
}

/* ---------- Add-ons ---------- */

export function addonTotal(state: BookingState): number {
  return ADDONS.reduce((sum, addon) => (state.addons[addon.id] ? sum + addon.price : sum), 0);
}

export function activeAddonIds(state: BookingState): AddonId[] {
  return ADDONS.filter((addon) => state.addons[addon.id]).map((addon) => addon.id);
}

export function toggleAddon(state: BookingState, id: AddonId): BookingState {
  return { ...state, addons: { ...state.addons, [id]: !state.addons[id] } };
}

/**
 * Keep the payment plan valid for the current selection: switching to a
 * cheaper package can remove the deposit/installment options.
 */
export function normalizePaymentPlan(state: BookingState): BookingState {
  const quoted = quoteFor(state);
  const scheme = schemeFor(state.packageId);
  const deposit = depositAmount(quoted.total, scheme.depositRate);
  if (state.payMode === 'installments' && !canUseInstallments(quoted.total, scheme)) {
    return { ...state, payMode: deposit >= 1 ? 'deposit' : 'full' };
  }
  if (state.payMode === 'deposit' && deposit < 1) return { ...state, payMode: 'full' };
  return state;
}

/* ---------- Pricing (travel-core only) ---------- */

export function quoteFor(
  state: BookingState,
  product: TravelProduct | undefined = productById(state.packageId)
): Quote {
  if (!product || product.myr === null) {
    return { total: 0, base: 0, season: null, addonTotal: addonTotal(state) };
  }
  return quote({
    base: product.myr,
    date: state.date,
    addonTotal: addonTotal(state),
    isService: product.kind === 'service'
  });
}

export function schemeFor(
  packageId: string,
  config: PaymentSchemeConfig = DEFAULT_PAYMENT_SCHEME
): ResolvedScheme {
  return resolveScheme(packageId, config);
}

export function depositFor(
  total: number,
  packageId: string,
  config: PaymentSchemeConfig = DEFAULT_PAYMENT_SCHEME
): number {
  return depositAmount(total, schemeFor(packageId, config).depositRate);
}

export interface PaymentContext {
  total: number;
  deposit: number;
  scheme: ResolvedScheme;
  canInstallments: boolean;
  /** Legacy `payAmount()`: full price, or the deposit when payable. */
  amountDue: number;
}

export function paymentContext(
  state: BookingState,
  product: TravelProduct | undefined = productById(state.packageId)
): PaymentContext {
  const quoted = quoteFor(state, product);
  const scheme = schemeFor(state.packageId);
  const deposit = depositAmount(quoted.total, scheme.depositRate);
  return {
    total: quoted.total,
    deposit,
    scheme,
    canInstallments: canUseInstallments(quoted.total, scheme),
    // Legacy quirk preserved: installments also display the deposit today
    amountDue: state.payMode === 'full' || deposit < 1 ? quoted.total : deposit
  };
}

/* ---------- Payment links ---------- */

export function paymentLinkFor(
  state: BookingState,
  product: TravelProduct | undefined = productById(state.packageId),
  links: PaymentLinks = PAYMENT_LINKS,
  schemeConfig: PaymentSchemeConfig = DEFAULT_PAYMENT_SCHEME
): string {
  if (state.payMode === 'installments') return '';
  const quoted = quoteFor(state, product);
  // Fixed-amount links cannot reflect seasonal surcharges
  if (quoted.season) return '';
  // …nor add-ons: the link would charge less than the displayed total.
  if (quoted.addonTotal > 0) return '';
  const scheme = schemeFor(state.packageId, schemeConfig);
  // The Stripe deposit links were created for exactly 20%
  if (state.payMode === 'deposit' && scheme.depositRate !== 0.2) return '';
  if (state.payMode === 'deposit' && depositAmount(quoted.total, scheme.depositRate) < 1) return '';
  return resolvePaymentLink(
    links,
    state.packageId,
    state.payMode === 'deposit' ? 'deposit' : 'full'
  );
}

export function stripeLinkWithReference(link: string, reference: string, email = ''): string {
  const params = ['client_reference_id=' + encodeURIComponent(reference)];
  if (email) params.push('prefilled_email=' + encodeURIComponent(email));
  return link + (link.includes('?') ? '&' : '?') + params.join('&');
}

export function whatsappUrl(message: string): string {
  return 'https://wa.me/601157829925?text=' + encodeURIComponent(message);
}

/* ---------- Reference lifecycle ---------- */

/**
 * The reference is generated once (on submission) and then kept: re-renders
 * or moving between steps never regenerate it.
 */
export function ensureReference(
  state: BookingState,
  now: Date = new Date(),
  random: () => number = Math.random
): BookingState {
  return state.reference ? state : { ...state, reference: makeReference(now, random) };
}

/* ---------- Labels ---------- */

export interface TextDeps {
  /** Translation function for Arabic source strings. */
  t?: (source: string) => string;
  /** MYR formatter (display currency). */
  formatMoney?: (myr: number) => string;
}

const identity = (source: string) => source;
const myrFormat = (myr: number) => formatAmount(myr) + ' ر.م';

export function guestLabel(state: BookingState): string {
  return GUEST_OPTIONS[state.guestsIndex] ?? GUEST_OPTIONS[0];
}

export function productLabel(product: TravelProduct | undefined, t = identity): string {
  if (!product) return '–';
  if (product.kind === 'service') return t(product.title);
  const country = COUNTRIES.find((entry) => entry.key === product.country);
  return t(country?.label ?? product.country) + ' · ' + t(product.title);
}

export function planLabel(state: BookingState, t = identity): string {
  if (state.payMode === 'full') return t('دفع كامل');
  if (state.payMode === 'deposit') return t('دفعة حجز');
  return t('تقسيط');
}

export function channelLabel(state: BookingState, t = identity): string {
  if (state.payChannel === 'online') return t('الدفع الإلكتروني');
  if (state.payChannel === 'transfer') return t('التحويل البنكي');
  return t('اتصال هاتفي / زيارة المكتب');
}

/* ---------- WhatsApp message (legacy format) ---------- */

export function buildMessage(
  state: BookingState,
  product: TravelProduct | undefined,
  reference: string,
  deps: TextDeps = {}
): string {
  const t = deps.t ?? identity;
  const formatMoney = deps.formatMoney ?? myrFormat;
  const quoted = quoteFor(state, product);
  const payment = paymentContext(state, product);

  const lines = [
    t('مرحبًا Northstar Travel 👋'),
    t('أرغب بتأكيد طلب حجز:'),
    '• ' + t('رقم الطلب') + ': ' + reference,
    '• ' + t('الباقة') + ': ' + productLabel(product, t),
    '• ' + t('المدن') + ': ' + (product && product.kind === 'package' ? t(product.cities) : '–'),
    '• ' + t('تاريخ السفر') + ': ' + (state.date || '–'),
    '• ' + t('الضيوف') + ': ' + t(guestLabel(state)),
    '• ' + t('الاسم') + ': ' + state.name,
    '• ' + t('الجوال') + ': ' + state.phone,
    '• ' + t('البريد') + ': ' + state.email
  ];
  if (state.notes) lines.push('• ' + t('ملاحظات') + ': ' + state.notes);
  if (quoted.season) {
    lines.push(
      '• ' +
        t('الموسم') +
        ': ' +
        t(quoted.season.label) +
        ' (+' +
        Math.round((quoted.season.multiplier - 1) * 100) +
        '%)'
    );
  }
  ADDONS.forEach((addon) => {
    if (state.addons[addon.id]) {
      lines.push('• ' + t('إضافة') + ': ' + t(addon.label) + ' (' + formatMoney(addon.price) + ')');
    }
  });
  if (quoted.addonTotal > 0) {
    lines.push('• ' + t('إجمالي الإضافات') + ': ' + formatMoney(quoted.addonTotal));
  }
  lines.push('• ' + t('السعر التقديري') + ': ' + formatMoney(quoted.total));
  lines.push(
    '• ' +
      t('دفعة اليوم') +
      ' (' +
      (state.payMode === 'full' ? '100%' : Math.round(payment.scheme.depositRate * 100) + '%') +
      '): ' +
      formatMoney(payment.amountDue)
  );
  lines.push('• ' + t('خطة الدفع') + ': ' + planLabel(state, t));
  lines.push('• ' + t('قناة الدفع المفضلة') + ': ' + channelLabel(state, t));
  if (state.marketing) lines.push('• ' + t('موافق على تلقي العروض والتحديثات') + ': ' + t('نعم'));
  return lines.join('\n');
}

/* ---------- Review summary ---------- */

export function summaryRows(
  state: BookingState,
  product: TravelProduct | undefined,
  deps: TextDeps = {}
): SummaryRow[] {
  const t = deps.t ?? identity;
  const quoted = quoteFor(state, product);
  const payment = paymentContext(state, product);

  const rows: SummaryRow[] = [
    { label: 'الباقة', value: productLabel(product, t) },
    { label: 'المدن', value: product && product.kind === 'package' ? t(product.cities) : '–' },
    { label: 'تاريخ السفر', value: state.date || '–' }
  ];
  if (quoted.season) {
    rows.push({
      label: 'الموسم',
      value: t(quoted.season.label),
      suffix: '(+' + Math.round((quoted.season.multiplier - 1) * 100) + '%)',
      emphasis: 'season'
    });
  }
  rows.push(
    { label: 'الضيوف', value: t(guestLabel(state)) },
    { label: 'الاسم', value: state.name },
    { label: 'الجوال', value: state.phone },
    { label: 'البريد', value: state.email }
  );
  if (state.notes) rows.push({ label: 'ملاحظات', value: state.notes });
  rows.push({ label: 'السعر التقديري', amount: quoted.total, emphasis: 'strong' });
  rows.push({ label: 'دفعة اليوم', amount: payment.amountDue });
  if (quoted.addonTotal > 0) rows.push({ label: 'الخدمات الإضافية', amount: quoted.addonTotal });
  return rows;
}

/* ---------- Handoff ---------- */

export function handoffFor(
  state: BookingState,
  reference: string,
  product: TravelProduct | undefined = productById(state.packageId),
  deps: TextDeps = {}
): HandoffPlan {
  const canPayNow = state.payChannel === 'online' && state.payMode !== 'installments';
  if (!canPayNow) {
    return { kind: 'whatsapp', url: whatsappUrl(buildMessage(state, product, reference, deps)) };
  }
  const link = paymentLinkFor(state, product);
  if (link)
    return { kind: 'stripe-link', url: stripeLinkWithReference(link, reference, state.email) };
  return { kind: 'stripe-dynamic', url: '' };
}

/** Body for POST /api/checkout in the dynamic Stripe path. */
export function checkoutRequestBody(state: BookingState, reference: string) {
  return {
    pkgId: state.packageId,
    date: state.date,
    mode: state.payMode === 'deposit' ? ('deposit' as const) : ('full' as const),
    ref: reference,
    email: state.email,
    addons: activeAddonIds(state)
  };
}

/* ---------- Orders and draft ---------- */

export function orderRecord(
  state: BookingState,
  reference: string,
  amountDue: number,
  total: number,
  at: Date = new Date()
): OrderRecord {
  return {
    ref: reference,
    at: at.toISOString(),
    package: state.packageId,
    date: state.date,
    name: state.name,
    amount: amountDue,
    total,
    addons: state.addons
  };
}

export function serializeDraft(state: BookingState): string {
  return JSON.stringify(state);
}

/**
 * Restores a draft safely: invalid JSON, unknown packages or invalid steps
 * are discarded instead of becoming a valid booking silently.
 */
export function parseDraft(
  raw: string | null,
  packageExists: (id: string) => boolean = (id) => productById(id) !== undefined
): BookingState | null {
  if (!raw) return null;
  let data: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    data = parsed as Record<string, unknown>;
  } catch {
    return null;
  }

  const packageId = typeof data.packageId === 'string' ? data.packageId : '';
  if (!packageId || !packageExists(packageId)) return null;

  const base = initialBookingState();
  const step = Number(data.step);
  const guestsIndex = Number(data.guestsIndex);
  const addons = (data.addons ?? {}) as Partial<Record<AddonId, boolean>>;
  const date = typeof data.date === 'string' && isIsoDate(data.date) ? data.date : '';
  // A draft without a valid date cannot be on a later step: a foreign/stale
  // draft (the key is shared with the legacy site) must not open step 3/4 with
  // an impossible date and a price computed from it.
  const restoredStep = ([1, 2, 3, 4] as const).includes(step as WizardStep)
    ? (step as WizardStep)
    : 1;

  return {
    ...base,
    packageId,
    step: date ? restoredStep : 1,
    date,
    guestsIndex: Number.isInteger(guestsIndex) && GUEST_OPTIONS[guestsIndex] ? guestsIndex : 0,
    notes: typeof data.notes === 'string' ? data.notes : '',
    name: typeof data.name === 'string' ? data.name : '',
    phone: typeof data.phone === 'string' ? data.phone : '',
    email: typeof data.email === 'string' ? data.email : '',
    payMode: data.payMode === 'deposit' || data.payMode === 'installments' ? data.payMode : 'full',
    payChannel:
      data.payChannel === 'transfer' || data.payChannel === 'call' ? data.payChannel : 'online',
    addons: ADDONS.reduce(
      (selection, addon) => ({ ...selection, [addon.id]: addons[addon.id] === true }),
      base.addons
    ),
    marketing: data.marketing === true,
    consent: data.consent === true,
    reference: typeof data.reference === 'string' && data.reference ? data.reference : null,
    started: data.started === true
  };
}
