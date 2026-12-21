// Shared internationalisation infrastructure.
//
// This keeps the existing Travel i18n model intact: Arabic is the source
// language and dictionary keys ARE the Arabic source strings, so the current
// translation content (assets/i18n/en.js, ms.js) transfers 1:1.
// No new i18n library is introduced.
import en from '../dictionaries/en.json';
import ms from '../dictionaries/ms.json';

export type Locale = 'ar' | 'en' | 'ms';
export type Direction = 'rtl' | 'ltr';

export interface LocaleInfo {
  name: string;
  dir: Direction;
}

export const LOCALES: Record<Locale, LocaleInfo> = {
  ar: { name: 'العربية', dir: 'rtl' },
  en: { name: 'English', dir: 'ltr' },
  ms: { name: 'Bahasa Melayu', dir: 'ltr' }
};

export const DEFAULT_LOCALE: Locale = 'ar';

/** Same storage key as the legacy site, so the language choice carries over. */
export const LOCALE_STORAGE_KEY = 'northstar-locale';

export const DICTIONARIES: Record<Exclude<Locale, 'ar'>, Record<string, string>> = { en, ms };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && value in LOCALES;
}

export function dirFor(locale: Locale): Direction {
  return LOCALES[locale].dir;
}

/** Translate an Arabic source string. Unknown strings fall back to Arabic. */
export function translate(source: string, locale: Locale): string {
  if (locale === 'ar' || !source) return source;
  return DICTIONARIES[locale][source] ?? source;
}

/** Same detection order as the legacy engine: stored choice, then browser languages, then Arabic. */
export function detectLocale(
  stored: string | null | undefined,
  languages: readonly string[] = []
): Locale {
  if (isLocale(stored)) return stored;
  for (const language of languages) {
    const code = String(language).toLowerCase().split('-')[0];
    if (isLocale(code)) return code;
  }
  return DEFAULT_LOCALE;
}

/* ---------- URL-based locales ----------
   Arabic is the default and has no prefix (/ecommerce/).
   Other locales are prefixed (/en/ecommerce/, /ms/ecommerce/). */

/** The locale encoded in a pathname (Arabic when unprefixed). */
export function localeFromPath(pathname: string): Locale {
  const first = pathname.split('/').filter(Boolean)[0];
  return first && first !== 'ar' && isLocale(first) ? first : DEFAULT_LOCALE;
}

/** The pathname without its locale prefix. */
export function stripLocale(pathname: string): string {
  const locale = localeFromPath(pathname);
  if (locale === DEFAULT_LOCALE) return pathname;
  const rest = pathname.slice(locale.length + 1);
  return rest.startsWith('/') ? rest : '/' + rest;
}

/** The same page in another locale. */
export function localizePath(pathname: string, locale: Locale): string {
  const base = stripLocale(pathname);
  if (locale === DEFAULT_LOCALE) return base;
  return '/' + locale + (base === '/' ? '/' : base);
}
