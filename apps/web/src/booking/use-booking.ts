'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useLanguage } from '@northstars/i18n/react';
import type { Currency } from '@northstars/travel-core';

import { productById, PACKAGES, type TravelProduct } from '@/catalogue';
import { trackEvent } from '@/lib/analytics';
import { useCurrency, displayPrice } from '@/components/travel/currency-context';
import { readTravelState, useTravelSearch } from '@/components/travel/search-context';

import {
  BOOKING_DRAFT_KEY,
  BOOKING_ORDERS_KEY,
  buildMessage,
  checkoutRequestBody,
  ensureReference,
  goBack,
  goNext,
  handoffFor,
  canJumpTo,
  normalizePaymentPlan,
  orderRecord,
  parseDraft,
  paymentContext,
  serializeDraft,
  toggleAddon,
  validateStep,
  whatsappUrl
} from './wizard';
import { initialBookingState, type AddonId, type BookingState, type WizardStep } from './types';

export interface BookingSuccess {
  reference: string;
  kind: 'stripe-link' | 'stripe-dynamic' | 'whatsapp';
  /** Stripe URL when a fixed link was used (for the "pay now" button). */
  url: string;
}

export interface UseBooking {
  state: BookingState;
  product: TravelProduct | undefined;
  minDate: string;
  /** True once the draft/URL state has been restored on the client. */
  ready: boolean;
  error: string;
  submitting: boolean;
  success: BookingSuccess | null;
  /** Display currency (the Stripe charge is always MYR). */
  currency: Currency;
  formatMoney: (myr: number) => string;
  set: <K extends keyof BookingState>(key: K, value: BookingState[K]) => void;
  toggleAddonSelection: (id: AddonId) => void;
  next: () => void;
  back: () => void;
  jumpTo: (step: WizardStep) => void;
  submit: () => Promise<void>;
  restart: () => void;
}

/**
 * The single authoritative booking state.
 * - package/date are read from and synced to the URL (never personal data)
 * - the draft lives in sessionStorage (legacy key) and is validated on restore
 * - the reference is generated once and preserved
 */
export function useBooking(): UseBooking {
  const { selectedPackageId, date: urlDate, setDate, selectPackage } = useTravelSearch();
  const { t } = useLanguage();
  const { currency } = useCurrency();

  const [state, setState] = useState<BookingState>(() => initialBookingState());
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<BookingSuccess | null>(null);
  const submittingRef = useRef(false);
  // Only user interactions write package/date to the URL – a plain page load
  // or a draft restore must not add query parameters by itself.
  const interactedRef = useRef(false);

  const minDate = useMemo(() => {
    // The travel agency runs on Malaysia time (UTC+8): the earliest bookable
    // day is "today in Kuala Lumpur", independent of the device timezone.
    const now = new Date();
    const kl = new Date(now.getTime() + 8 * 3600 * 1000);
    return kl.toISOString().split('T')[0] ?? '';
  }, []);

  const formatMoney = useCallback(
    (myr: number) => {
      const { amount, label } = displayPrice(myr, currency);
      return amount + ' ' + t(label);
    },
    [currency, t]
  );

  // Restore once: URL package/date win over the stored draft, invalid drafts are dropped.
  useEffect(() => {
    const url = readTravelState(window.location.search);
    let draft: BookingState | null;
    try {
      draft = parseDraft(window.sessionStorage.getItem(BOOKING_DRAFT_KEY));
    } catch {
      draft = null;
    }
    const base = draft ?? initialBookingState();
    const validPackage = (id?: string | null) => (id && productById(id) ? id : '');
    setState({
      ...base,
      // Same default as the legacy wizard: the first package is preselected
      packageId:
        validPackage(url.selectedPackageId) ||
        validPackage(base.packageId) ||
        PACKAGES[0]?.id ||
        '',
      date: url.date || base.date
    });
    setHydrated(true);
  }, []);

  // Entry points (package card CTA, homepage search) update the URL after the
  // wizard has mounted – follow those changes without creating a loop.
  // Choosing a package from a card also advances past the package step: the
  // user came to book, so the huge step-1 list must not block the journey.
  useEffect(() => {
    if (!hydrated) return;
    if (selectedPackageId && selectedPackageId !== state.packageId) {
      setState((current) => ({
        ...current,
        packageId: selectedPackageId,
        step: current.step === 1 ? 2 : current.step
      }));
      setError('');
    }
  }, [selectedPackageId, hydrated, state.packageId]);

  useEffect(() => {
    if (!hydrated || !urlDate || urlDate === state.date) return;
    setState((current) => ({ ...current, date: urlDate }));
  }, [urlDate, hydrated, state.date]);

  // Keep the payment plan valid when the package (or season/date) changes.
  useEffect(() => {
    if (!hydrated) return;
    setState((current) => {
      const next = normalizePaymentPlan(current);
      return next === current ? current : next;
    });
  }, [hydrated, state.packageId, state.date, state.guestsIndex, state.addons]);

  // Persist the draft on every change (the legacy only saved on navigation –
  // documented improvement) and drop it once the booking was submitted.
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (success) window.sessionStorage.removeItem(BOOKING_DRAFT_KEY);
      else window.sessionStorage.setItem(BOOKING_DRAFT_KEY, serializeDraft(state));
    } catch {
      /* storage may be unavailable */
    }
  }, [state, hydrated, success]);

  // Keep package/date in the URL (non-personal data only).
  useEffect(() => {
    if (!hydrated || !interactedRef.current) return;
    const url = readTravelState(window.location.search);
    if (state.packageId && url.selectedPackageId !== state.packageId)
      selectPackage(state.packageId);
    if (url.date !== state.date) setDate(state.date);
  }, [state.packageId, state.date, hydrated, selectPackage, setDate]);

  const product = productById(state.packageId);

  const set = useCallback(<K extends keyof BookingState>(key: K, value: BookingState[K]) => {
    interactedRef.current = true;
    setState((current) => ({ ...current, [key]: value }));
  }, []);

  const toggleAddonSelection = useCallback((id: AddonId) => {
    setState((current) => toggleAddon(current, id));
  }, []);

  const next = useCallback(() => {
    const validation = validateStep(state, minDate);
    if (!validation.ok) {
      setError(validation.error ?? '');
      return;
    }
    setError('');
    if (state.step === 1) {
      trackEvent('wizard_start', {
        category: 'travel',
        item_id: state.packageId || '',
        item_name: state.packageId || ''
      });
    }
    setState((current) => goNext(current));
  }, [state, minDate]);

  const back = useCallback(() => {
    setError('');
    setState((current) => goBack(current));
  }, []);

  const jumpTo = useCallback((step: WizardStep) => {
    setError('');
    setState((current) => (canJumpTo(current, step) ? { ...current, step } : current));
  }, []);

  const submit = useCallback(async () => {
    if (submittingRef.current || success) return; // duplicate-submission guard
    // Re-validate every step – a restored draft can bypass the stepper.
    for (const step of [1, 2, 3, 4] as WizardStep[]) {
      const validation = validateStep({ ...state, step }, minDate);
      if (!validation.ok) {
        setError(validation.error ?? '');
        setState((current) => ({ ...current, step }));
        return;
      }
    }
    setError('');
    submittingRef.current = true;
    setSubmitting(true);

    const withReference = ensureReference(state);
    const reference = withReference.reference as string;
    setState(withReference);

    const currentProduct = productById(state.packageId);
    const payment = paymentContext(state, currentProduct);
    const handoff = handoffFor(state, reference, currentProduct, { t, formatMoney });
    trackEvent('pay_click', {
      category: 'travel',
      value: payment.amountDue,
      currency: 'MYR',
      item_id: state.packageId,
      item_name: currentProduct?.title || state.packageId
    });

    try {
      if (handoff.kind === 'stripe-dynamic') {
        // No fixed link fits: ask the Worker for the exact Checkout Session.
        const pending = window.open('about:blank', '_blank');
        let target = whatsappUrl(
          buildMessage(state, currentProduct, reference, { t, formatMoney })
        );
        try {
          const response = await fetch('/api/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(checkoutRequestBody(state, reference))
          });
          const data = (await response.json().catch(() => ({}))) as { url?: string };
          if (response.ok && data.url) target = data.url;
        } catch {
          /* fall back to WhatsApp */
        }
        if (pending) pending.location.href = target;
        else window.open(target, '_blank', 'noopener');
      } else {
        window.open(handoff.url, '_blank', 'noopener');
      }

      // Local order history – same key and shape as the legacy site
      try {
        const orders = JSON.parse(
          window.localStorage.getItem(BOOKING_ORDERS_KEY) ?? '[]'
        ) as unknown[];
        orders.push(orderRecord(state, reference, payment.amountDue, payment.total));
        window.localStorage.setItem(BOOKING_ORDERS_KEY, JSON.stringify(orders));
      } catch {
        /* ignore */
      }

      setSuccess({
        reference,
        kind: handoff.kind,
        url: handoff.kind === 'stripe-link' ? handoff.url : ''
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [state, success, minDate, t, formatMoney]);

  const restart = useCallback(() => {
    // A fresh booking must also clear the URL state, otherwise the
    // follow-URL effect below would immediately re-apply the old package
    // and jump back past step 1.
    interactedRef.current = false;
    setState(initialBookingState());
    setSuccess(null);
    setError('');
    selectPackage('');
    setDate('');
    try {
      window.sessionStorage.removeItem(BOOKING_DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }, [selectPackage, setDate]);

  return {
    state,
    product,
    minDate,
    ready: hydrated,
    error,
    submitting,
    success,
    currency,
    formatMoney,
    set,
    toggleAddonSelection,
    next,
    back,
    jumpTo,
    submit,
    restart
  };
}
