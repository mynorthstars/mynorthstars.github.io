'use client';

import Image from 'next/image';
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
      <Container className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Group brand block */}
          <div className="flex items-center gap-4 flex-col sm:flex-row">
            <Image
              src="/brand/alyafie-group-logo.png"
              alt="Alyafie Group logo"
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-display text-sm font-bold text-ocean-700">
                Alyafie Group&nbsp;®
              </span>
              <a
                href="https://northstars.my"
                className="text-sm text-emerald-600 underline underline-offset-2 hover:text-emerald-700"
                dir="ltr"
              >
                northstars.my
              </a>
            </div>
          </div>

          <nav aria-label="NorthStars by Alyafie Group">
            <ul className="flex list-none flex-wrap items-center gap-x-4 gap-y-1">
              <li>
                <Link href={localizePath(GROUP.href, locale)} className="hover:text-emerald-600">
                  NorthStars by Alyafie Group™
                </Link>
              </li>
              {BUSINESS_ORDER.map((key) => (
                <li key={key}>
                  <Link
                    href={localizePath(BUSINESSES[key].href, locale)}
                    className="hover:text-emerald-600"
                  >
                    {BUSINESSES[key].name}™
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
        </div>

        <p className="mt-6 text-center text-[10px] text-ocean-500/80">
          © {year} Alyafie Group® · NorthStars by Alyafie Group™ · northstars.my
        </p>
      </Container>
    </footer>
  );
}
