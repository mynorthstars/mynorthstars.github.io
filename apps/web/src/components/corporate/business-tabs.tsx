'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

import {
  BUSINESSES,
  BUSINESS_ORDER,
  businessForPath,
  type BusinessKey
} from '@northstars/branding';
import { localizePath, stripLocale } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';

import { BusinessIcon } from './business-icon';

/** Subdomain aliases whose root is rewritten to a business section at the edge. */
const SUBDOMAIN_BUSINESS: Record<string, BusinessKey> = {
  'medical.alyafie.my': 'medical',
  'ventures.alyafie.my': 'ventures',
  'venture.alyafie.my': 'ventures',
  'ecommerce.alyafie.my': 'ecommerce'
};

/**
 * Level 2 – the three sibling businesses as one horizontal tab row.
 * The selected business comes from the URL (never from local state alone),
 * so refresh, deep links and back/forward stay correct.
 */
export function BusinessTabs() {
  const pathname = usePathname();
  const { t, locale } = useLanguage();
  const [host, setHost] = useState('');
  useEffect(() => {
    setHost(window.location.hostname);
  }, []);
  const plain = stripLocale(pathname);
  // alyafie.my and the business subdomains serve their section at the root
  // (Cloudflare URL rewrite).
  const hostBusiness =
    host === 'alyafie.my' || host === 'www.alyafie.my' ? 'ecommerce' : SUBDOMAIN_BUSINESS[host];
  const active = plain === '/' && hostBusiness ? hostBusiness : businessForPath(plain);

  return (
    <nav
      aria-label={t('شركات المجموعة')}
      className="border-b border-white/10 bg-ocean-800 text-sand-100"
    >
      <ul className="mx-auto flex max-w-7xl list-none items-stretch gap-0.5 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6 lg:px-8">
        {BUSINESS_ORDER.map((key) => {
          const brand = BUSINESSES[key];
          const isActive = key === active;
          return (
            <li key={key} className="flex">
              <Link
                href={localizePath(brand.href, locale)}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'relative inline-flex flex-none items-center gap-2 border-b-[3px] px-3 py-2.5 font-display text-sm font-bold transition-colors',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-400',
                  isActive
                    ? 'border-gold-400 bg-gradient-to-t from-gold-400/15 to-transparent text-white'
                    : 'border-transparent text-sand-100/75 hover:bg-white/5 hover:text-sand-100'
                ].join(' ')}
              >
                <span
                  className={[
                    'flex h-6 w-6 items-center justify-center rounded-md transition-colors',
                    isActive ? 'bg-gold-400 text-ocean-900' : 'bg-white/10'
                  ].join(' ')}
                >
                  <BusinessIcon name={brand.icon} className="h-3.5 w-3.5" />
                </span>
                <span className="flex flex-col text-start leading-tight">
                  <span>{brand.name}</span>
                  <span className="hidden text-[10px] font-medium sm:block">
                    {t(brand.descriptor)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
