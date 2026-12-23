import type { Metadata } from 'next';

import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { TravelGuideExperience } from '@/experiences/travel-guide-experience';

export const metadata: Metadata = pageMetadata('travel-guide', 'ar');

export default function TravelGuidePage() {
  const Component = TravelGuideExperience;
  const jsonLd = pageJsonLd('travel-guide', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
