import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { VenturesExperience } from '@/experiences/ventures-experience';

export const metadata: Metadata = pageMetadata('ventures', 'ar');

export default function VenturesPage() {
  const Component = VenturesExperience;
  return <Component locale="ar" />;
}
