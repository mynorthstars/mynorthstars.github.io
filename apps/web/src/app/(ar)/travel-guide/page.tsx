import type { Metadata } from 'next';

import { PAGES, pageJsonLd, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('travel-guide', 'ar');

export default function TravelGuidePage() {
  const { Component } = PAGES['travel-guide'];
  const jsonLd = pageJsonLd('travel-guide', 'ar');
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
