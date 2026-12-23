import type { Locale } from '@northstars/i18n';
import { LanguageProvider } from '@northstars/i18n/react';
import type { ReactNode } from 'react';

import { BusinessTabs } from './business-tabs';
import { MarketingTags } from './marketing-tags';
import { ParentCompanyHeader } from './parent-company-header';

/**
 * The corporate shell around every business experience:
 * Level 1 parent header and Level 2 sibling tabs.
 * Each experience owns its footer.
 */
export function CorporateShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <LanguageProvider locale={locale}>
      <MarketingTags locale={locale} />
      <ParentCompanyHeader />
      <BusinessTabs />
      {children}
    </LanguageProvider>
  );
}
