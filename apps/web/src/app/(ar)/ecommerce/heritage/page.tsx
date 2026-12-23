import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { HeritageExperience } from '@/experiences/heritage-experience';

export const metadata: Metadata = pageMetadata('ecommerce/heritage', 'ar');

export default function HeritageStorePage() {
  return <HeritageExperience locale="ar" />;
}
