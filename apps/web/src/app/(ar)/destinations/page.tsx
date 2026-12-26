import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { jsonLdHtml } from '@/lib/json-ld';
import { resolveTravelContent } from '@/lib/travel-content-routes';

export const metadata: Metadata = resolveTravelContent('destinations', 'ar')!.metadata;

export default function DestinationsPage() {
  const route = resolveTravelContent('destinations', 'ar');
  if (!route) notFound();
  const { Component, jsonLd } = route;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
