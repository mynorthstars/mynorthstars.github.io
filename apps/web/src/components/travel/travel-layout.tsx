import type { ReactNode } from 'react';

import { translate, type Locale } from '@northstars/i18n';

import { BackToTop } from './back-to-top';
import { CurrencyProvider } from './currency-context';
import { MobileCta } from './mobile-cta';
import { TravelSearchProvider } from './search-context';
import { TravelFooter } from './travel-footer';
import { TravelHeader } from './travel-header';

/**
 * Travel-specific layout inside the Alyafie Group corporate shell:
 * Travel header/navigation, content, Travel footer and mobile actions.
 */
export function TravelLayout({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = (source: string) => translate(source, locale);

  return (
    <div className="flex flex-col pb-16 md:pb-0">
      <CurrencyProvider>
        <TravelHeader />
        <TravelSearchProvider>{children}</TravelSearchProvider>
        <TravelFooter locale={locale} />
        <BackToTop label={t('العودة إلى الأعلى')} />
        <MobileCta locale={locale} />
      </CurrencyProvider>
    </div>
  );
}
