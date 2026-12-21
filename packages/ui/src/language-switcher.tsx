'use client';

import { LOCALES, type Locale } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';

export interface LanguageSwitcherProps {
  tone?: 'onDark' | 'onLight';
  className?: string;
}

/** AR / EN / MS selector backed by the shared language provider. */
export function LanguageSwitcher({ tone = 'onDark', className = '' }: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useLanguage();

  const style =
    tone === 'onDark'
      ? 'border-white/15 bg-white/10 text-sand-100'
      : 'border-emerald-200 bg-white text-ocean-600';

  return (
    <label className={'inline-flex items-center ' + className}>
      <span className="sr-only">{t('اللغة')}</span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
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
