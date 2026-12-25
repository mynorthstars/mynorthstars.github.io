import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { CustomerProfileExperience } from '@/experiences/customer-profile-experience';

export const metadata: Metadata = pageMetadata('customer-profile', 'ar');

export default function CustomerProfilePage() {
  const Component = CustomerProfileExperience;
  return <Component locale="ar" />;
}
