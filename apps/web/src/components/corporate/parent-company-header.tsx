'use client';

import Link from 'next/link';

import { GROUP } from '@northstars/branding';
import { useLanguage } from '@northstars/i18n/react';
import { BrandMark, Container, LanguageSwitcher } from '@northstars/ui';

/**
 * Level 1 – the parent company. Always above the business tabs, never a tab
 * itself, and never carrying a subsidiary-specific CTA.
 */
export function ParentCompanyHeader() {
  const { t } = useLanguage();

  return (
    <header className="bg-ocean-900 text-sand-100">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
          <Link
            href={GROUP.href}
            className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
          >
            <BrandMark brand={GROUP} showTagline tone="onDark" />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              href={GROUP.href}
              className="hidden rounded-full px-2 py-1 text-xs font-semibold text-sand-100/70 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 sm:inline-flex"
            >
              {t('المجموعة')}
            </Link>
            <a
              href="https://wa.me/601157829925"
              target="_blank"
              rel="noopener"
              className="hidden rounded-full px-2 py-1 text-xs font-semibold text-sand-100/70 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 sm:inline-flex"
            >
              {t('تواصل معنا')}
            </a>
            <LanguageSwitcher />
          </div>
        </div>
      </Container>
    </header>
  );
}
