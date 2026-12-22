import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { PrivacyExperience } from '@/experiences/legal-experience';

export const metadata: Metadata = pageMetadata('privacy', 'ar');

export default function PrivacyPage() {
  const Component = PrivacyExperience;
  return <Component locale="ar" />;
}
