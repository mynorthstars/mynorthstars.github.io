'use client';

import { usePathname, useRouter } from 'next/navigation';

import { LOCALES, LOCALE_STORAGE_KEY, localizePath, type Locale } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';

export interface LanguageSwitcherProps {
  tone?: 'onDark' | 'onLight';
  className?: string;
}

/**
 * Switches the locale by navigating to the same page under the other locale
 * prefix. The URL is the source of truth; the choice is also stored for
 * compatibility with the legacy site.
 */
export function LanguageSwitcher({ tone = 'onDark', className = '' }: LanguageSwitcherProps) {
  const { locale, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const style =
    tone === 'onDark'
      ? 'border-white/15 bg-white/10 text-sand-100'
      : 'border-emerald-200 bg-white text-ocean-600';

  function switchTo(next: Locale) {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable */
    }
    router.push(localizePath(pathname, next));
  }

  return (
    <label className={'inline-flex items-center ' + className}>
      <span className="sr-only">{t('اللغة')}</span>
      <select
        value={locale}
        onChange={(event) => switchTo(event.target.value as Locale)}
        dir="ltr"
        className={
          'cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold focus:outline-none ' +
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 ' +
          style
        }
      >
        {Object.entries(LOCALES).map(([code, info]) => (
          <option key={code} value={code} className="text-ink">
            {info.name}
          </option>
        ))}
      </select>
    </label>
  );
}
