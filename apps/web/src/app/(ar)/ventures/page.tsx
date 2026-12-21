import type { Metadata } from 'next';

import { PAGES, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('ventures', 'ar');

export default function VenturesPage() {
  const { Component } = PAGES.ventures;
  return <Component locale="ar" />;
}
