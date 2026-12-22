'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';

import { CURRENCY_LABELS, convert, formatAmount, type Currency } from '@northstars/travel-core';

interface CurrencyContextValue {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export const CURRENCIES: readonly Currency[] = [
  'MYR',
  'SAR',
  'AED',
  'QAR',
  'KWD',
  'BHD',
  'OMR',
  'EGP',
  'JOD',
  'USD'
];

/** Short symbols shown in the currency selector (universally recognizable). */
export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  MYR: 'RM · MYR',
  SAR: 'SAR · ر.س',
  AED: 'AED · د.إ',
  QAR: 'QAR · ر.ق',
  KWD: 'KWD · د.ك',
  BHD: 'BHD · د.ب',
  OMR: 'OMR · ر.ع',
  EGP: 'EGP · ج.م',
  JOD: 'JOD · د.أ',
  USD: 'USD · $'
};

const CURRENCY_STORAGE_KEY = 'northstar-currency';

/** Display currency shared by the header, listings and price summaries. */
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<Currency>('MYR');

  // Restore the last choice (navigation between locales reloads the page).
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (stored && (CURRENCIES as readonly string[]).includes(stored)) {
        setCurrency(stored as Currency);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  const update = useCallback((next: Currency) => {
    setCurrency(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const value = useMemo(() => ({ currency, setCurrency: update }), [currency, update]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used inside <CurrencyProvider>');
  return context;
}

/**
 * Display-only conversion. The commercial price and the Stripe charge are
 * always MYR – the label is translated by the caller.
 */
export function displayPrice(
  myrAmount: number,
  currency: Currency
): { amount: string; label: string } {
  return { amount: formatAmount(convert(myrAmount, currency)), label: CURRENCY_LABELS[currency] };
}
