'use client';

import { CalendarCheck, Menu, MessageCircle, Phone, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { BUSINESSES } from '@northstars/branding';
import { localizePath, type Locale } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';
import { BrandMark, ButtonLink } from '@northstars/ui';

import { CURRENCIES, CURRENCY_SYMBOLS, useCurrency } from './currency-context';

/** Travel navigation – real pages plus home-page section anchors. */
export const TRAVEL_NAV = [
  { label: 'الرئيسية', href: '/' },
  { label: 'وجهاتنا', href: '/destinations/' },
  { label: 'العروض', href: '/offers/' },
  { label: 'باقات السفر', href: '/#packages' },
  { label: 'المدونة', href: '/blog/' },
  { label: 'معلومات المسافر', href: '/travel-info/' }
] as const;

const WHATSAPP = 'https://wa.me/601157829925';
const PHONE = 'tel:+60182518164';

function navHref(href: string, locale: Locale): string {
  if (href.startsWith('/#')) return localizePath('/', locale) + href.slice(1);
  if (href.startsWith('/')) return localizePath(href, locale);
  return href;
}

export function TravelHeader() {
  const { t, locale } = useLanguage();
  const { currency, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const brand = BUSINESSES.travel;
  const bookHref = navHref('/#book', locale);

  return (
    <nav
      aria-label={t('التنقل الرئيسي')}
      data-testid="travel-header"
      className="sticky top-0 z-40 border-b border-line-soft bg-sand-50/95 backdrop-blur transition-shadow"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-20 lg:px-8">
        <Link href={localizePath('/', locale)} className="shrink-0">
          <BrandMark
            brand={brand}
            showDescriptor
            descriptor={t(brand.descriptor)}
            secondaryClassName="hidden sm:block"
            tone="onLight"
            size="sm"
          />
        </Link>

        <ul className="hidden list-none items-center gap-5 lg:flex">
          {TRAVEL_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={navHref(item.href, locale)}
                className="font-display text-[15px] font-semibold text-ocean-600 transition-colors hover:text-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400"
              >
                {t(item.label)}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href={localizePath('/search/', locale)}
            aria-label={t('البحث')}
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100 md:inline-flex"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href={PHONE}
            aria-label={t('اتصال هاتفي')}
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100 md:inline-flex"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href={WHATSAPP}
            target="_blank"
            rel="noopener"
            aria-label={t('واتساب')}
            className="hidden h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100 md:inline-flex"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </a>
          <label className="inline-flex items-center">
            <span className="sr-only">{t('اختيار عملة العرض')}</span>
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value as (typeof CURRENCIES)[number])}
              dir="ltr"
              className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-1.5 text-xs font-bold text-ocean-600 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_SYMBOLS[code]}
                </option>
              ))}
            </select>
          </label>
          <ButtonLink href={bookHref} size="sm" className="hidden md:inline-flex">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            {t('احجز الآن')}
          </ButtonLink>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="travel-mobile-menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 lg:hidden"
          >
            <span className="sr-only">{t(open ? 'إغلاق القائمة' : 'فتح القائمة')}</span>
            {open ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {open ? (
        <ul
          id="travel-mobile-menu"
          className="mx-auto flex max-w-7xl list-none flex-col gap-1 border-t border-line-soft bg-sand-50 px-4 py-3 motion-safe:animate-[travel-menu-in_0.2s_ease-out] sm:px-6 lg:hidden"
        >
          {TRAVEL_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={navHref(item.href, locale)}
                onClick={() => setOpen(false)}
                className="block border-b border-line-soft py-3 font-display font-semibold text-ocean-600 last:border-0"
              >
                {t(item.label)}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={localizePath('/search/', locale)}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 border-b border-line-soft py-3 font-display font-semibold text-ocean-600"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {t('البحث')}
            </Link>
          </li>
          <li className="mt-2">
            <Link
              href={bookHref}
              onClick={() => setOpen(false)}
              className="block rounded-full bg-gold-400 px-5 py-3 text-center font-display font-bold text-ocean-900"
            >
              {t('احجز الآن')}
            </Link>
          </li>
        </ul>
      ) : null}
    </nav>
  );
}
