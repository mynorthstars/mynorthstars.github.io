import type { ReactNode } from 'react';

import { CorporateShell } from '@/components/corporate/corporate-shell';

export default function EnglishShellLayout({ children }: { children: ReactNode }) {
  return <CorporateShell locale="en">{children}</CorporateShell>;
}
