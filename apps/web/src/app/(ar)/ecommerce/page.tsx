import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { EcommerceExperience } from '@/experiences/ecommerce-experience';

export const metadata: Metadata = pageMetadata('ecommerce', 'ar');

export default function EcommercePage() {
  const Component = EcommerceExperience;
  return <Component locale="ar" />;
}
