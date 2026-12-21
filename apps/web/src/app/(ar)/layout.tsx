import type { ReactNode } from 'react';

import { CorporateShell } from '@/components/corporate/corporate-shell';

export default function ArabicShellLayout({ children }: { children: ReactNode }) {
  return <CorporateShell locale="ar">{children}</CorporateShell>;
}
