import type { ReactNode } from 'react';

import { CorporateShell } from '@/components/corporate/corporate-shell';

export default function MalayShellLayout({ children }: { children: ReactNode }) {
  return <CorporateShell locale="ms">{children}</CorporateShell>;
}
