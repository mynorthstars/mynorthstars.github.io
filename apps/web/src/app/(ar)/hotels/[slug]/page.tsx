import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { HOTELS } from '@/content/travel';
import { jsonLdHtml } from '@/lib/json-ld';
import { resolveTravelContent } from '@/lib/travel-content-routes';

export const dynamicParams = false;

export function generateStaticParams() {
  return HOTELS.map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return resolveTravelContent(`hotels/${slug}`, 'ar')?.metadata ?? {};
}

export default async function HotelPageRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const route = resolveTravelContent(`hotels/${slug}`, 'ar');
  if (!route) notFound();
  const { Component, jsonLd } = route;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
