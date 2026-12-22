import type { Metadata } from 'next';

import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { TravelExperience } from '@/experiences/travel-experience';

export const metadata: Metadata = pageMetadata('', 'ar');

export default function HomePage() {
  const Component = TravelExperience;
  const jsonLd = pageJsonLd('', 'ar');
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Component locale="ar" />
    </>
  );
}
