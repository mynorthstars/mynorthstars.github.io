import type { Metadata } from 'next';

import { PAGES, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('privacy', 'ar');

export default function PrivacyPage() {
  const { Component } = PAGES.privacy;
  return <Component locale="ar" />;
}
