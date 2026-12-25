'use client';

import Link from 'next/link';

import { GROUP } from '@northstars/branding';
import { localizePath } from '@northstars/i18n';
import { useLanguage } from '@northstars/i18n/react';
import { BrandMark, Container } from '@northstars/ui';
import { ShieldCheck } from 'lucide-react';

import { CustomerAccountButton } from '@/components/customer/customer-account-button';

import { LanguageSwitcher } from './language-switcher';

/**
 * Level 1 – the parent company. Always above the business tabs, never a tab
 * itself, and never carrying a subsidiary-specific CTA.
 */
export function ParentCompanyHeader() {
  const { t, locale } = useLanguage();
  const groupHref = localizePath(GROUP.href, locale);
  const homeHref = localizePath('/', locale);

  return (
    <header className="bg-ocean-900 text-sand-100">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
          <Link
            href={homeHref}
            className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
          >
            <BrandMark brand={GROUP} showTagline tone="onDark" />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              href={groupHref}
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
            <CustomerAccountButton />
            <Link
              href="/admin/login/"
              target="_blank"
              rel="noopener noreferrer"
              title={t('دخول الإدارة والموظفين')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-sand-100 transition-colors hover:bg-white/20"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
              <span className="hidden sm:inline">{t('دخول الإدارة والموظفين')}</span>
            </Link>
            <LanguageSwitcher />
          </div>
        </div>
      </Container>
    </header>
  );
}
