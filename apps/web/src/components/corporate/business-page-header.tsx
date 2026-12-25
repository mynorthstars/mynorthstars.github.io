'use client';

import Image from 'next/image';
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

type FeaturedTone = 'rose' | 'azure';

const FEATURED_LINK_BASE =
  'group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border border-pink-200/80 bg-[linear-gradient(135deg,rgba(255,228,239,0.78)_0%,rgba(255,239,247,0.64)_48%,rgba(255,250,253,0.5)_100%)] py-1.5 pe-2 ps-2 font-display text-[13px] font-black text-ocean-900 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:text-sm';

const FEATURED_TONES: Record<
  FeaturedTone,
  { link: string; icon: string; arrow: string; focus: string }
> = {
  rose: {
    link: 'shadow-[0_14px_30px_-16px_rgba(225,29,72,0.5)] hover:shadow-[0_22px_38px_-16px_rgba(225,29,72,0.6)]',
    icon: 'bg-gradient-to-br from-[#fb7185] to-[#e11d48] shadow-[0_6px_14px_-6px_rgba(225,29,72,0.8)]',
    arrow: 'text-[#e11d48] group-hover:bg-[#e11d48] group-hover:text-white',
    focus: 'focus-visible:ring-[#e11d48]'
  },
  azure: {
    link: 'shadow-[0_14px_30px_-16px_rgba(37,99,235,0.45)] hover:shadow-[0_22px_38px_-16px_rgba(37,99,235,0.55)]',
    icon: 'bg-gradient-to-br from-[#38bdf8] to-[#2563eb] shadow-[0_6px_14px_-6px_rgba(37,99,235,0.8)]',
    arrow: 'text-[#2563eb] group-hover:bg-[#2563eb] group-hover:text-white',
    focus: 'focus-visible:ring-[#2563eb]'
  }
};

export interface BusinessNavItem {
  label: string;
  href: string;
  icon?: keyof typeof NAV_ICONS;
  image?: string;
  featured?: boolean;
  tone?: FeaturedTone;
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
    <div className="border-b border-line-soft bg-gradient-to-r from-white via-sand-50/80 to-gold-50/40">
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
            const tone = FEATURED_TONES[item.tone ?? 'rose'];
            return (
              <Link
                key={item.href}
                href={href(item.href)}
                className={
                  featured
                    ? `${FEATURED_LINK_BASE} ${tone.link} ${tone.focus}`
                    : 'group inline-flex items-center gap-2 rounded-full border border-line-soft bg-white/85 py-1.5 pe-3 ps-1.5 font-display text-[13px] font-bold text-ocean-700 shadow-[0_8px_20px_-18px_rgba(13,18,48,0.5)] backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-500 hover:bg-gold-50 hover:text-ocean-900 hover:shadow-[0_14px_26px_-16px_rgba(168,90,7,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2'
                }
              >
                {featured && (
                  <span
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/70 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                    aria-hidden="true"
                  />
                )}
                {featured && item.image ? (
                  <span
                    className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white/80 transition-transform duration-300 group-hover:scale-110 ${tone.icon}`}
                  >
                    <Image src={item.image} alt="" fill sizes="36px" className="object-cover" />
                  </span>
                ) : Icon ? (
                  <span
                    className={
                      featured
                        ? `relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white ring-2 ring-white/70 transition-transform duration-300 group-hover:scale-110 ${tone.icon}`
                        : 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100 transition-colors duration-300 group-hover:bg-emerald-600 group-hover:text-white'
                    }
                  >
                    <Icon
                      className={featured ? 'h-4 w-4' : 'h-3.5 w-3.5'}
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  </span>
                ) : null}
                <span className="relative whitespace-nowrap">{t(item.label)}</span>
                <span
                  className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                    featured
                      ? `bg-white/60 ${tone.arrow}`
                      : 'text-ocean-300 opacity-70 group-hover:bg-emerald-50 group-hover:text-emerald-600 group-hover:opacity-100'
                  }`}
                >
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100"
                    aria-hidden="true"
                  />
                </span>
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
