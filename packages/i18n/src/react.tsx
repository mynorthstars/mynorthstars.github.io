'use client';

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';

import { dirFor, translate, type Direction, type Locale } from './index';

export interface LanguageContextValue {
  locale: Locale;
  dir: Direction;
  t: (source: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/**
 * Provides the locale of the current route. The locale comes from the URL
 * (Arabic is the default, /en/ and /ms/ are prefixed), so there is no
 * language state to toggle – switching languages is a navigation.
 */
export function LanguageProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  // The static HTML is exported with Arabic document attributes; align them
  // with the route's locale after hydration (the content itself is already
  // rendered in the right language at build time).
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirFor(locale);
  }, [locale]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      dir: dirFor(locale),
      t: (source: string) => translate(source, locale)
    }),
    [locale]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return context;
}
