import type { Metadata } from 'next';

import { PAGES, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('', 'ar');

export default function HomePage() {
  const { Component } = PAGES[''];
  return <Component locale="ar" />;
}
