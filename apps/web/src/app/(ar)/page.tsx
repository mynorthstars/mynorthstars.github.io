import type { Metadata } from 'next';

import { PAGES, pageJsonLd, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('', 'ar');

export default function HomePage() {
  const { Component } = PAGES[''];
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
