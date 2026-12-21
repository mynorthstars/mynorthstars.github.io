'use client';

import { CalendarCheck, Menu, MessageCircle, Phone, ShieldCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { BUSINESSES } from '@northstars/branding';
import { useLanguage } from '@northstars/i18n/react';
import { BrandMark, ButtonLink } from '@northstars/ui';

import { CURRENCIES, useCurrency } from './currency-context';

/** Same labels and targets as the legacy Travel header. */
export const TRAVEL_NAV = [
  { label: 'الرئيسية', href: '#top' },
  { label: 'وجهاتنا', href: '#destinations' },
  { label: 'باقات السفر', href: '#packages' },
  { label: 'خدماتنا', href: '#services' },
  { label: 'لماذا نحن؟', href: '#why-us' },
  { label: 'اتصل بنا', href: '#book' }
] as const;

const WHATSAPP = 'https://wa.me/601157829925';
const PHONE = 'tel:+601157829925';

export function TravelHeader() {
  const { t } = useLanguage();
  const { currency, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const brand = BUSINESSES.travel;

  return (
    <nav
      aria-label={t('التنقل الرئيسي')}
      data-testid="travel-header"
      className="sticky top-0 z-40 border-b border-emerald-100 bg-sand-50/95 backdrop-blur transition-shadow"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-20 lg:px-8">
        <Link href="/" className="shrink-0">
          <BrandMark
            brand={brand}
            showDescriptor
            descriptor={t(brand.descriptor)}
            tone="onLight"
            size="sm"
          />
        </Link>

        <ul className="hidden list-none items-center gap-6 lg:flex">
          {TRAVEL_NAV.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="font-display text-[15px] font-semibold text-ocean-600 transition-colors hover:text-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400"
              >
                {t(item.label)}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5 sm:gap-2">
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
          <Link
            href="/admin/login/"
            aria-label={t('دخول الإدارة والموظفين')}
            title={t('دخول الإدارة والموظفين')}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-ocean-900 px-3 text-xs font-bold text-sand-100 transition-colors hover:bg-ocean-800"
          >
            <ShieldCheck className="h-4 w-4 text-gold-300" aria-hidden="true" />
            <span className="hidden sm:inline">{t('دخول الإدارة والموظفين')}</span>
          </Link>
          <label className="inline-flex items-center">
            <span className="sr-only">{t('اختيار عملة العرض')}</span>
            <select
              value={currency}
              onChange={(event) => setCurrency(event.target.value as (typeof CURRENCIES)[number])}
              dir="ltr"
              className="cursor-pointer rounded-full border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-ocean-600 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </label>
          <ButtonLink href="#book" size="sm" className="hidden md:inline-flex">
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
          className="mx-auto flex max-w-7xl list-none flex-col gap-1 border-t border-emerald-100 bg-sand-50 px-4 py-3 motion-safe:animate-[travel-menu-in_0.2s_ease-out] sm:px-6 lg:hidden"
        >
          {TRAVEL_NAV.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                className="block border-b border-emerald-50 py-3 font-display font-semibold text-ocean-600 last:border-0"
              >
                {t(item.label)}
              </a>
            </li>
          ))}
          <li className="mt-2">
            <Link
              href="/admin/login/"
              onClick={() => setOpen(false)}
              className="mb-2 flex items-center justify-center gap-2 rounded-full bg-ocean-900 px-5 py-3 text-center font-display font-bold text-sand-100"
            >
              <ShieldCheck className="h-4 w-4 text-gold-300" aria-hidden="true" />
              {t('دخول الإدارة والموظفين')}
            </Link>
            <a
              href="#book"
              onClick={() => setOpen(false)}
              className="block rounded-full bg-gold-400 px-5 py-3 text-center font-display font-bold text-ocean-900"
            >
              {t('احجز الآن')}
            </a>
          </li>
        </ul>
      ) : null}
    </nav>
  );
}
