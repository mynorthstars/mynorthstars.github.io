import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { jsonLdHtml } from '@/lib/json-ld';
import { resolveTravelContent } from '@/lib/travel-content-routes';

export const metadata: Metadata = resolveTravelContent('booking-terms', 'ar')!.metadata;

export default function BookingTermsRoute() {
  const route = resolveTravelContent('booking-terms', 'ar');
  if (!route) notFound();
  const { Component, jsonLd } = route;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
