'use client';

import Link from 'next/link';

import { BUSINESSES, type BusinessKey } from '@northstars/branding';
import { localizePath } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';
import { BrandMark, ButtonLink } from '@northstars/ui';

export interface BusinessNavItem {
  label: string;
  href: string;
}

export interface BusinessPageHeaderProps {
  business: BusinessKey;
  nav?: readonly BusinessNavItem[];
  cta?: BusinessNavItem;
}

/** The business-level header: its own brand, navigation and CTA. */
export function BusinessPageHeader({ business, nav = [], cta }: BusinessPageHeaderProps) {
  const brand = BUSINESSES[business];
  const { t, locale } = useLanguage();
  const href = (value: string) => (value.startsWith('/') ? localizePath(value, locale) : value);

  return (
    <div className="border-b border-emerald-100 bg-sand-50/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark
          brand={brand}
          showDescriptor
          descriptor={t(brand.descriptor)}
          tone="onLight"
          size="sm"
        />

        <div className="flex items-center gap-1.5 sm:gap-3">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={href(item.href)}
              className="rounded-full px-3 py-1.5 font-display text-sm font-semibold text-ocean-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400"
            >
              {t(item.label)}
            </Link>
          ))}
          {cta ? (
            <ButtonLink href={href(cta.href)} size="sm">
              {t(cta.label)}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
