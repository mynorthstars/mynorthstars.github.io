'use client';

import Link from 'next/link';

import {
  ArrowUpRight,
  Handshake,
  ShoppingBag,
  Sparkles,
  Store,
  UtensilsCrossed,
  type LucideIcon
} from 'lucide-react';

import { BUSINESSES, type BusinessKey } from '@northstars/branding';
import { localizePath } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';
import { BrandMark, ButtonLink } from '@northstars/ui';

const NAV_ICONS: Record<string, LucideIcon> = {
  heritage: Sparkles,
  restaurant: UtensilsCrossed,
  partnership: Handshake,
  shop: ShoppingBag,
  products: Store
};

export interface BusinessNavItem {
  label: string;
  href: string;
  icon?: keyof typeof NAV_ICONS;
  featured?: boolean;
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
    <div className="border-b border-sand-200 bg-gradient-to-r from-white via-sand-50/80 to-gold-50/40">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <BrandMark
          brand={brand}
          showDescriptor
          descriptor={t(brand.descriptor)}
          tone="onLight"
          size="sm"
        />

        <nav className="flex flex-wrap items-center gap-2" aria-label={brand.name}>
          {nav.map((item) => {
            const Icon = item.icon ? NAV_ICONS[item.icon] : null;
            const featured = item.featured;
            return (
              <Link
                key={item.href}
                href={href(item.href)}
                className={
                  featured
                    ? 'group relative inline-flex items-center gap-2.5 overflow-hidden rounded-2xl border border-white/80 bg-[linear-gradient(135deg,rgba(255,235,244,0.86)_0%,rgba(238,235,255,0.9)_48%,rgba(225,244,255,0.9)_100%)] px-3.5 py-2.5 font-display text-[13px] font-black text-ocean-900 shadow-[0_16px_34px_-18px_rgba(124,92,255,0.55)] ring-1 ring-purple-200/50 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_44px_-18px_rgba(124,92,255,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c5cff] focus-visible:ring-offset-2 sm:text-sm'
                    : 'group inline-flex items-center gap-2 rounded-2xl border border-sand-200 bg-white/85 px-3 py-2 font-display text-[13px] font-bold text-ocean-700 shadow-[0_8px_20px_-18px_rgba(13,18,48,0.5)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-300 hover:bg-gold-50 hover:text-ocean-900 hover:shadow-[0_14px_26px_-16px_rgba(168,90,7,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2'
                }
              >
                {featured && (
                  <span
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                    aria-hidden="true"
                  />
                )}
                {Icon && (
                  <span
                    className={
                      featured
                        ? 'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f472b6] via-[#8b5cf6] to-[#3b82f6] text-white shadow-[0_8px_18px_-8px_rgba(139,92,246,0.8)] transition-transform duration-300 group-hover:scale-110'
                        : 'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 transition-colors duration-300 group-hover:bg-emerald-600 group-hover:text-white'
                    }
                  >
                    <Icon
                      className={featured ? 'h-4 w-4' : 'h-3.5 w-3.5'}
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  </span>
                )}
                <span className="relative whitespace-nowrap">{t(item.label)}</span>
                <ArrowUpRight
                  className={`relative h-4 w-4 shrink-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100 ${
                    featured
                      ? 'text-[#7c5cff] opacity-80 group-hover:opacity-100'
                      : 'text-ocean-300 opacity-70 group-hover:text-emerald-600 group-hover:opacity-100'
                  }`}
                  aria-hidden="true"
                />
              </Link>
            );
          })}
          {cta ? (
            <ButtonLink href={href(cta.href)} size="sm">
              {t(cta.label)}
            </ButtonLink>
          ) : null}
        </nav>
      </div>
    </div>
  );
}
