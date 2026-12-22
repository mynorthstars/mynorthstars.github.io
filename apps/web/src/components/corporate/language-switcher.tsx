'use client';

import { ChevronDown } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';

import { LOCALES, LOCALE_STORAGE_KEY, localizePath, type Locale } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';

export interface LanguageSwitcherProps {
  tone?: 'onDark' | 'onLight';
  className?: string;
}

/**
 * Two-part language capsule: a dropdown for the current language and a fixed
 * "English" segment that is ALWAYS visible – so an English speaker can always
 * find their way back, whatever language the page is in.
 */
export function LanguageSwitcher({ tone = 'onDark', className = '' }: LanguageSwitcherProps) {
  const { locale, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const dark = tone === 'onDark';

  const shellClass = dark ? 'border-white/20' : 'border-emerald-200';
  const selectClass = dark ? 'bg-white/10 text-sand-100' : 'bg-white text-ocean-600';
  const dividerClass = dark ? 'border-white/20' : 'border-emerald-200';
  // The English segment always keeps a filled gold background so it is
  // instantly visible whatever language the page is in.
  const englishClass =
    locale === 'en' ? 'bg-gold-400 text-ocean-900' : 'bg-gold-400 text-ocean-900 hover:bg-gold-500';

  function switchTo(next: Locale) {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      /* storage may be unavailable */
    }
    // Keep the query string and hash: /booking-confirmed/?session_id=… must
    // survive a language switch (and package/date on the home page).
    const suffix = window.location.search + window.location.hash;
    router.push(localizePath(pathname, next) + suffix);
  }

  return (
    <div
      className={
        'inline-flex items-stretch overflow-hidden rounded-full border ' +
        shellClass +
        ' ' +
        className
      }
      dir="ltr"
    >
      <label className="relative inline-flex items-center">
        <span className="sr-only">{t('اللغة')}</span>
        <select
          value={locale}
          onChange={(event) => switchTo(event.target.value as Locale)}
          className={
            'h-full cursor-pointer appearance-none border-0 py-1.5 pe-7 ps-3 text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ' +
            selectClass
          }
        >
          {Object.entries(LOCALES).map(([code, info]) => (
            <option key={code} value={code} className="text-ink">
              {info.name}
            </option>
          ))}
        </select>
        <ChevronDown
          className={
            'pointer-events-none absolute end-2 h-3.5 w-3.5 ' +
            (dark ? 'text-sand-100/70' : 'text-ocean-400')
          }
          aria-hidden="true"
        />
      </label>
      <button
        type="button"
        onClick={() => switchTo('en')}
        aria-pressed={locale === 'en'}
        className={
          'border-s px-3 py-1.5 text-xs font-bold transition-colors ' +
          dividerClass +
          ' ' +
          englishClass
        }
      >
        English
      </button>
    </div>
  );
}
