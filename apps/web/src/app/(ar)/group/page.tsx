import type { Metadata } from 'next';

import { PAGES, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('group', 'ar');

export default function GroupPage() {
  const { Component } = PAGES.group;
  return <Component locale="ar" />;
}
