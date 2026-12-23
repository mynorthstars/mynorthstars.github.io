import { describe, expect, it } from 'vitest';

import { DEFAULT_PAYMENT_SCHEME } from '@northstars/travel-core';

import { PAYMENT_LINKS, productById } from '@/catalogue';

import {
  ADDONS,
  GUEST_OPTIONS,
  defaultAddons,
  initialBookingState,
  type BookingState
} from './types';
import {
  BOOKING_DRAFT_KEY,
  BOOKING_ORDERS_KEY,
  EMAIL_PATTERN,
  PHONE_PATTERN,
  addonTotal,
  activeAddonIds,
  buildMessage,
  canJumpTo,
  channelLabel,
  checkoutRequestBody,
  depositFor,
  ensureReference,
  goBack,
  goNext,
  guestLabel,
  handoffFor,
  isIsoDate,
  normalizePhone,
  orderRecord,
  parseDraft,
  paymentContext,
  paymentLinkFor,
  planLabel,
  productLabel,
  quoteFor,
  schemeFor,
  serializeDraft,
  stripeLinkWithReference,
  summaryRows,
  toggleAddon,
  validateStep
} from './wizard';

const MIN_DATE = '2027-02-10';
const PEAK_DATE = '2027-12-24';
const OFF_SEASON = '2027-02-10';

const booking = (overrides: Partial<BookingState> = {}): BookingState =>
  initialBookingState({ packageId: 'malaysia-0', date: OFF_SEASON, ...overrides });

const validContact = {
  name: 'Domain Tester',
  phone: '+60123456789',
  email: 'domain@example.com'
};

describe('helpers', () => {
  it('recognises ISO dates strictly', () => {
    expect(isIsoDate('2027-02-10')).toBe(true);
    expect(isIsoDate('2027-02-31')).toBe(false);
    expect(isIsoDate('10-02-2027')).toBe(false);
    expect(isIsoDate('')).toBe(false);
  });

  it('normalizes phone numbers before matching', () => {
    expect(normalizePhone(' +60 12-345 6789 ')).toBe('+60123456789');
    expect(PHONE_PATTERN.test(normalizePhone('+60 12-345 6789'))).toBe(true);
    expect(PHONE_PATTERN.test(normalizePhone('abc'))).toBe(false);
    expect(EMAIL_PATTERN.test('a@b.co')).toBe(true);
    expect(EMAIL_PATTERN.test('nope')).toBe(false);
  });
});

describe('validateStep', () => {
  it('step 1 requires a known package', () => {
    expect(validateStep(initialBookingState()).ok).toBe(false);
    expect(validateStep(initialBookingState({ packageId: 'unknown-9' })).error).toBe(
      'الرجاء اختيار الباقة أولًا.'
    );
    expect(validateStep(booking({ step: 1 })).ok).toBe(true);
  });

  it('step 2 requires a valid, non-past date', () => {
    const step2 = (date: string) => validateStep(booking({ step: 2, date }), MIN_DATE);
    expect(step2('').error).toBe('الرجاء تحديد تاريخ السفر.');
    expect(step2('not-a-date').error).toBe('الرجاء تحديد تاريخ سفر صحيح.');
    expect(step2('2027-01-01').error).toBe('لا يمكن اختيار تاريخ في الماضي.');
    expect(step2(MIN_DATE).ok).toBe(true); // boundary is allowed
    expect(step2('2027-03-01').ok).toBe(true);
  });

  it('step 3 validates name, phone and email', () => {
    const step3 = (fields: Partial<BookingState>) =>
      validateStep(booking({ step: 3, ...validContact, ...fields }));
    expect(step3({ name: 'A' }).field).toBe('name');
    expect(step3({ phone: 'abc' }).field).toBe('phone');
    expect(step3({ email: 'nope' }).field).toBe('email');
    expect(step3({}).ok).toBe(true);
  });

  it('step 4 requires consent', () => {
    expect(validateStep(booking({ step: 4 })).field).toBe('consent');
    expect(validateStep(booking({ step: 4, consent: true })).ok).toBe(true);
  });
});

describe('navigation', () => {
  it('moves between steps within 1–4', () => {
    expect(goNext(booking({ step: 1 })).step).toBe(2);
    expect(goNext(booking({ step: 4 })).step).toBe(4);
    expect(goBack(booking({ step: 1 })).step).toBe(1);
    expect(goBack(booking({ step: 3 })).step).toBe(2);
  });

  it('only allows jumping to completed steps', () => {
    const state = booking({ step: 3 });
    expect(canJumpTo(state, 1)).toBe(true);
    expect(canJumpTo(state, 2)).toBe(true);
    expect(canJumpTo(state, 3)).toBe(false);
    expect(canJumpTo(state, 4)).toBe(false);
  });
});

describe('add-ons', () => {
  it('totals only the selected add-ons', () => {
    let state = booking();
    expect(addonTotal(state)).toBe(0);
    state = toggleAddon(state, 'insurance');
    state = toggleAddon(state, 'esim');
    expect(addonTotal(state)).toBe(170);
    expect(activeAddonIds(state)).toEqual(['insurance', 'esim']);
    state = toggleAddon(state, 'insurance');
    expect(addonTotal(state)).toBe(50);
  });

  it('defines five legacy add-ons', () => {
    expect(ADDONS.map((addon) => addon.id)).toEqual([
      'insurance',
      'room-upgrade',
      'fast-track',
      'photographer',
      'esim'
    ]);
  });
});

describe('pricing', () => {
  it('quotes the base price without a date', () => {
    expect(quoteFor(booking({ date: '' })).total).toBe(4900);
  });

  it('applies seasonal rules', () => {
    expect(quoteFor(booking({ date: PEAK_DATE })).total).toBe(6370);
    expect(quoteFor(booking({ date: '2027-01-10' })).total).toBe(6370);
    expect(quoteFor(booking({ date: '2027-01-11' })).total).toBe(4900);
  });

  it('adds add-ons after the season', () => {
    const state = toggleAddon(booking({ date: PEAK_DATE }), 'insurance');
    expect(quoteFor(state).total).toBe(6490);
  });

  it('never seasons standalone services', () => {
    const state = initialBookingState({ packageId: 'services-0', date: PEAK_DATE });
    expect(quoteFor(state).season).toBeNull();
    expect(quoteFor(state).total).toBe(250);
  });

  it('is safe for unknown products', () => {
    const state = initialBookingState({ packageId: 'unknown-9' });
    expect(quoteFor(state).total).toBe(0);
  });

  it('resolves schemes and deposits', () => {
    expect(schemeFor('malaysia-0').depositRate).toBe(0.2);
    expect(depositFor(4900, 'malaysia-0')).toBe(980);
    expect(
      depositFor(4900, 'malaysia-0', {
        depositRate: 0.2,
        installments: { enabled: true, months: 3, minTotal: 3000 },
        packageSchemes: { 'malaysia-0': { depositRate: 0.3 } }
      })
    ).toBe(1470);
  });

  it('computes the payment context including the legacy installment quirk', () => {
    const full = paymentContext(booking({ payMode: 'full' }));
    expect(full.total).toBe(4900);
    expect(full.deposit).toBe(980);
    expect(full.amountDue).toBe(4900);
    expect(full.canInstallments).toBe(true);

    expect(paymentContext(booking({ payMode: 'deposit' })).amountDue).toBe(980);
    expect(paymentContext(booking({ payMode: 'installments' })).amountDue).toBe(980);

    const cheap = paymentContext(
      initialBookingState({ packageId: 'services-0', date: OFF_SEASON })
    );
    expect(cheap.canInstallments).toBe(false);
  });
});

describe('payment links', () => {
  it('uses the exact legacy link for a full payment', () => {
    expect(paymentLinkFor(booking())).toBe(PAYMENT_LINKS.byPackage['malaysia-0:full']);
  });

  it('uses the deposit link for a deposit', () => {
    expect(paymentLinkFor(booking({ payMode: 'deposit' }))).toBe(
      PAYMENT_LINKS.byPackage['malaysia-0:deposit']
    );
  });

  it('never uses a fixed link in peak season', () => {
    expect(paymentLinkFor(booking({ date: PEAK_DATE }))).toBe('');
  });

  it('never uses a deposit link when the deposit is not 20%', () => {
    const scheme = { ...DEFAULT_PAYMENT_SCHEME, depositRate: 0.25 };
    expect(paymentLinkFor(booking({ payMode: 'deposit' }), undefined, PAYMENT_LINKS, scheme)).toBe(
      ''
    );
  });

  it('never uses a fixed link when add-ons are selected', () => {
    const withAddon = booking({ addons: { ...defaultAddons(), insurance: true } });
    expect(paymentLinkFor(withAddon)).toBe('');
  });

  it('returns nothing for installments or unknown products', () => {
    expect(paymentLinkFor(booking({ payMode: 'installments' }))).toBe('');
    expect(paymentLinkFor(initialBookingState({ packageId: 'unknown-9' }))).toBe('');
  });

  it('appends the reference and email to the Stripe URL', () => {
    const url = stripeLinkWithReference('https://buy.stripe.com/abc', 'NS-261221-ABC', 'a@b.co');
    expect(url).toBe(
      'https://buy.stripe.com/abc?client_reference_id=NS-261221-ABC&prefilled_email=a%40b.co'
    );
    expect(stripeLinkWithReference('https://buy.stripe.com/a?x=1', 'REF')).toBe(
      'https://buy.stripe.com/a?x=1&client_reference_id=REF'
    );
  });
});

describe('handoff', () => {
  const reference = 'NS-261221-ABC';

  it('opens the fixed Stripe link with the reference', () => {
    const handoff = handoffFor(booking(), reference);
    expect(handoff.kind).toBe('stripe-link');
    expect(handoff.url).toContain('buy.stripe.com');
    expect(handoff.url).toContain('client_reference_id=' + reference);
  });

  it('uses the dynamic checkout when no fixed link fits', () => {
    expect(handoffFor(booking({ date: PEAK_DATE }), reference).kind).toBe('stripe-dynamic');
  });

  it('falls back to WhatsApp for transfer, call or installments', () => {
    for (const overrides of [
      { payChannel: 'transfer' as const },
      { payChannel: 'call' as const },
      { payMode: 'installments' as const }
    ]) {
      const handoff = handoffFor(booking(overrides), reference);
      expect(handoff.kind).toBe('whatsapp');
      expect(decodeURIComponent(handoff.url)).toContain(reference);
    }
  });

  it('builds the checkout request body', () => {
    const state = toggleAddon(booking({ payMode: 'deposit' }), 'insurance');
    expect(checkoutRequestBody(state, 'NS-1')).toEqual({
      pkgId: 'malaysia-0',
      date: OFF_SEASON,
      mode: 'deposit',
      ref: 'NS-1',
      email: '',
      addons: ['insurance']
    });
  });
});

describe('WhatsApp message', () => {
  const reference = 'NS-261221-ABC';

  it('contains every legacy field', () => {
    const state = booking({
      name: 'Domain Tester',
      phone: '+60123456789',
      email: 'domain@example.com',
      notes: 'suite with a view',
      marketing: true,
      addons: { ...booking().addons, insurance: true }
    });
    const message = buildMessage(state, productById('malaysia-0'), reference);

    expect(message).toContain(reference);
    expect(message).toContain('ماليزيا · 7 أيام / 6 ليالٍ');
    expect(message).toContain('سيلانجور · بينانج · كوالالمبور');
    expect(message).toContain(OFF_SEASON);
    expect(message).toContain('Domain Tester');
    expect(message).toContain('+60123456789');
    expect(message).toContain('domain@example.com');
    expect(message).toContain('suite with a view');
    expect(message).toContain('تأمين سفر');
    expect(message).toContain('5,020');
    expect(message).toContain('دفعة اليوم');
    expect(message).toContain('خطة الدفع');
    expect(message).toContain('قناة الدفع المفضلة');
    expect(message).toContain('نعم');
  });

  it('adds the season, plan and channel details', () => {
    const message = buildMessage(
      booking({ date: PEAK_DATE, payMode: 'deposit', payChannel: 'transfer' }),
      productById('malaysia-0'),
      reference
    );
    expect(message).toContain('موسم الذروة');
    expect(message).toContain('(+30%)');
    expect(message).toContain('دفعة حجز');
    expect(message).toContain('التحويل البنكي');
  });

  it('omits optional lines when empty', () => {
    const message = buildMessage(booking(), productById('malaysia-0'), reference);
    expect(message).not.toContain('ملاحظات:');
    expect(message).not.toContain('إضافة:');
  });

  it('applies the translator and formatter', () => {
    const message = buildMessage(booking(), productById('malaysia-0'), reference, {
      t: (source) => 'EN(' + source + ')',
      formatMoney: (myr) => 'MYR ' + myr
    });
    expect(message).toContain('EN(السعر التقديري): MYR 4900');
  });
});

describe('summary rows', () => {
  it('composes the review rows', () => {
    const rows = summaryRows(
      booking({ name: 'Domain Tester', phone: '+60123456789', email: 'domain@example.com' }),
      productById('malaysia-0')
    );
    const labels = rows.map((row) => row.label);
    expect(labels).toEqual([
      'الباقة',
      'المدن',
      'تاريخ السفر',
      'الضيوف',
      'الاسم',
      'الجوال',
      'البريد',
      'السعر التقديري',
      'دفعة اليوم'
    ]);
    expect(rows.find((row) => row.label === 'السعر التقديري')?.amount).toBe(4900);
    expect(rows.find((row) => row.label === 'دفعة اليوم')?.amount).toBe(4900);
  });

  it('adds season, notes and add-ons rows when relevant', () => {
    const state = toggleAddon(booking({ date: PEAK_DATE, notes: 'note' }), 'insurance');
    const rows = summaryRows(state, productById('malaysia-0'));
    expect(rows.find((row) => row.label === 'الموسم')?.suffix).toBe('(+30%)');
    expect(rows.find((row) => row.label === 'ملاحظات')?.value).toBe('note');
    expect(rows.find((row) => row.label === 'الخدمات الإضافية')?.amount).toBe(120);
  });
});

describe('reference lifecycle', () => {
  it('generates once and then keeps the same reference', () => {
    const fixed = new Date(2026, 11, 21);
    const first = ensureReference(booking(), fixed, () => 0.123456);
    expect(first.reference).toMatch(/^NS-\d{6}-[A-Z0-9]{3}$/);
    const second = ensureReference(first, new Date(2030, 0, 1), () => 0.999999);
    expect(second.reference).toBe(first.reference);
  });

  it('produces different references for different random draws', () => {
    const fixed = new Date(2026, 11, 21);
    const a = ensureReference(booking(), fixed, () => 0.123456).reference;
    const b = ensureReference(booking(), fixed, () => 0.654321).reference;
    expect(a).not.toBe(b);
  });
});

describe('labels', () => {
  it('describes packages, guests, plans and channels', () => {
    expect(productLabel(productById('malaysia-0'))).toBe('ماليزيا · 7 أيام / 6 ليالٍ');
    expect(productLabel(productById('services-0'))).toBe('جولة الطعام الحلال');
    expect(productLabel(undefined)).toBe('–');
    expect(guestLabel(booking({ guestsIndex: 2 }))).toBe(GUEST_OPTIONS[2]);
    expect(guestLabel(booking({ guestsIndex: 99 }))).toBe(GUEST_OPTIONS[0]);
    expect(planLabel(booking({ payMode: 'full' }))).toBe('دفع كامل');
    expect(planLabel(booking({ payMode: 'installments' }))).toBe('تقسيط');
    expect(channelLabel(booking({ payChannel: 'call' }))).toBe('اتصال هاتفي / زيارة المكتب');
  });
});

describe('orders and drafts', () => {
  it('builds the legacy order record', () => {
    const state = booking({ name: 'Domain Tester' });
    const record = orderRecord(
      state,
      'NS-261221-ABC',
      4900,
      4900,
      new Date('2026-12-21T10:00:00Z')
    );
    expect(record).toMatchObject({
      ref: 'NS-261221-ABC',
      at: '2026-12-21T10:00:00.000Z',
      package: 'malaysia-0',
      name: 'Domain Tester',
      amount: 4900,
      total: 4900
    });
  });

  it('round-trips a draft', () => {
    const state = booking({ step: 3, name: 'Domain Tester' });
    const restored = parseDraft(serializeDraft(state));
    expect(restored?.step).toBe(3);
    expect(restored?.name).toBe('Domain Tester');
  });

  it('rejects invalid or stale drafts safely', () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft('not json')).toBeNull();
    expect(parseDraft(JSON.stringify({ packageId: 'unknown-9', step: 4 }))).toBeNull();
    expect(parseDraft(JSON.stringify({ step: 4 }))).toBeNull();
  });

  it('sanitizes a tampered draft', () => {
    const restored = parseDraft(
      JSON.stringify({
        packageId: 'malaysia-0',
        step: 99,
        guestsIndex: 42,
        payMode: 'crypto',
        payChannel: 'telepathy',
        addons: { insurance: true, hacker: true },
        consent: true,
        reference: ''
      })
    );
    expect(restored?.step).toBe(1);
    expect(restored?.guestsIndex).toBe(0);
    expect(restored?.payMode).toBe('full');
    expect(restored?.payChannel).toBe('online');
    expect(restored?.addons.insurance).toBe(true);
    expect(restored?.addons).not.toHaveProperty('hacker');
    expect(restored?.reference).toBeNull();
  });

  it('drops a draft whose date is missing or malformed', () => {
    const noDate = parseDraft(
      JSON.stringify({ packageId: 'malaysia-0', step: 3, date: '31/02/2027' })
    );
    expect(noDate?.step).toBe(1);
    expect(noDate?.date).toBe('');

    const good = parseDraft(
      JSON.stringify({ packageId: 'malaysia-0', step: 3, date: '2027-05-01' })
    );
    expect(good?.step).toBe(3);
    expect(good?.date).toBe('2027-05-01');
  });

  it('uses the legacy storage keys', () => {
    expect(BOOKING_DRAFT_KEY).toBe('northstar-booking-draft');
    expect(BOOKING_ORDERS_KEY).toBe('northstar-orders');
  });
});
