import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { TermsExperience } from '@/experiences/legal-experience';

export const metadata: Metadata = pageMetadata('terms', 'ar');

export default function TermsPage() {
  const Component = TermsExperience;
  return <Component locale="ar" />;
}
