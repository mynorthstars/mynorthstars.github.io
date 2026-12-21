import type { ReactNode } from 'react';

import { translate, type Locale } from '@northstars/i18n';

import { BackToTop } from './back-to-top';
import { MobileCta } from './mobile-cta';
import { TravelFooter } from './travel-footer';
import { TravelHeader } from './travel-header';

/**
 * Travel-specific layout inside the NorthStars corporate shell:
 * Travel header/navigation, content, Travel footer and mobile actions.
 */
export function TravelLayout({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = (source: string) => translate(source, locale);

  return (
    <div className="flex flex-col pb-16 md:pb-0">
      <TravelHeader />
      {children}
      <TravelFooter locale={locale} />
      <BackToTop label={t('العودة إلى الأعلى')} />
      <MobileCta locale={locale} />
    </div>
  );
}
