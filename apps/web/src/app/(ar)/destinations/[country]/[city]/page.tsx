import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CITIES } from '@/content/travel';
import { jsonLdHtml } from '@/lib/json-ld';
import { resolveTravelContent } from '@/lib/travel-content-routes';

export const dynamicParams = false;

export function generateStaticParams() {
  return CITIES.map((c) => ({ country: c.country, city: c.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ country: string; city: string }>;
}): Promise<Metadata> {
  const { country, city } = await params;
  return resolveTravelContent(`destinations/${country}/${city}`, 'ar')?.metadata ?? {};
}

export default async function CityPageRoute({
  params
}: {
  params: Promise<{ country: string; city: string }>;
}) {
  const { country, city } = await params;
  const route = resolveTravelContent(`destinations/${country}/${city}`, 'ar');
  if (!route) notFound();
  const { Component, jsonLd } = route;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
