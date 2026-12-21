import type { Metadata } from 'next';

import { PAGES, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('terms', 'ar');

export default function TermsPage() {
  const { Component } = PAGES.terms;
  return <Component locale="ar" />;
}
