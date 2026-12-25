'use client';

import Link from 'next/link';

import { BUSINESSES, BUSINESS_ORDER, GROUP } from '@northstars/branding';
import { localizePath } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';
import { Container } from '@northstars/ui';

export function CorporateFooter() {
  const { locale, t } = useLanguage();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line-soft bg-sand-100 text-xs text-ocean-500">
      <Container className="flex flex-col gap-3 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <span>© {year} NorthStars by Alyafie Group</span>
          <span className="text-ocean-500/90">
            {t('نورث ستارز علامة تجارية معتمدة من مجموعة اليافعي')}
          </span>
        </div>
        <nav aria-label="NorthStars by Alyafie Group">
          <ul className="flex list-none flex-wrap items-center gap-x-4 gap-y-1">
            <li>
              <Link href={localizePath(GROUP.href, locale)} className="hover:text-emerald-600">
                NorthStars by Alyafie Group
              </Link>
            </li>
            {BUSINESS_ORDER.map((key) => (
              <li key={key}>
                <Link
                  href={localizePath(BUSINESSES[key].href, locale)}
                  className="hover:text-emerald-600"
                >
                  {BUSINESSES[key].name}
                </Link>
              </li>
            ))}
            <li>
              <Link href={localizePath('/privacy/', locale)} className="hover:text-emerald-600">
                {t('سياسة الخصوصية')}
              </Link>
            </li>
            <li>
              <Link href={localizePath('/terms/', locale)} className="hover:text-emerald-600">
                {t('الشروط والأحكام')}
              </Link>
            </li>
            <li>
              <Link
                href={localizePath('/ecommerce/', locale)}
                className="hover:text-emerald-600"
              >
                {t('زيارة المتجر')}
              </Link>
            </li>
          </ul>
        </nav>
      </Container>
    </footer>
  );
}
