import type { Locale } from '@northstars/i18n';

import { CustomerProfileForm } from '@/components/customer/CustomerProfileForm';

export function CustomerProfileExperience({ locale }: { locale: Locale }) {
  return <CustomerProfileForm locale={locale} />;
}
