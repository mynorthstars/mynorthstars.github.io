import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { CorporateShell } from '@/components/corporate/corporate-shell';
import { RootDocument, rootMetadata } from '@/components/corporate/root-document';

export const metadata: Metadata = rootMetadata;

export default function MalayRootLayout({ children }: { children: ReactNode }) {
  return (
    <RootDocument lang="ms" dir="ltr">
      <CorporateShell locale="ms">{children}</CorporateShell>
    </RootDocument>
  );
}
