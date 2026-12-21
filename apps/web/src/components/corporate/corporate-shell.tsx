import type { Locale } from '@northstars/i18n';
import { LanguageProvider } from '@northstars/i18n/react';
import type { ReactNode } from 'react';

import { BusinessTabs } from './business-tabs';
import { CorporateFooter } from './corporate-footer';
import { ParentCompanyHeader } from './parent-company-header';

/**
 * The corporate shell around every business experience:
 * Level 1 parent header, Level 2 sibling tabs, business content, footer.
 * The locale comes from the route, not from client state.
 */
export function CorporateShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <LanguageProvider locale={locale}>
      <div lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <ParentCompanyHeader />
        <BusinessTabs />
        {children}
        <CorporateFooter />
      </div>
    </LanguageProvider>
  );
}
