import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { DESTINATIONS } from '@/content/travel';
import { jsonLdHtml } from '@/lib/json-ld';
import { resolveTravelContent } from '@/lib/travel-content-routes';

export const dynamicParams = false;

export function generateStaticParams() {
  return DESTINATIONS.map((d) => ({ country: d.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const { country } = await params;
  return resolveTravelContent(`destinations/${country}`, 'ar')?.metadata ?? {};
}

export default async function DestinationPage({
  params
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  const route = resolveTravelContent(`destinations/${country}`, 'ar');
  if (!route) notFound();
  const { Component, jsonLd } = route;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
