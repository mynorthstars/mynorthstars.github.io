import type { Metadata } from 'next';

import { PAGES, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('ecommerce', 'ar');

export default function EcommercePage() {
  const { Component } = PAGES.ecommerce;
  return <Component locale="ar" />;
}
