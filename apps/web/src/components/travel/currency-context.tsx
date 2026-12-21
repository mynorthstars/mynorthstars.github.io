'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { CURRENCY_LABELS, convert, formatAmount, type Currency } from '@northstars/travel-core';

interface CurrencyContextValue {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export const CURRENCIES: readonly Currency[] = ['MYR', 'SAR', 'USD'];

/** Display currency shared by the header, listings and price summaries. */
export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState<Currency>('MYR');
  const value = useMemo(() => ({ currency, setCurrency }), [currency]);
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
