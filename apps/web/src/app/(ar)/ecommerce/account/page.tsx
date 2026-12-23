import type { Metadata } from 'next';

import { StoreAccountExperience } from '@/experiences/store-account-experience';
import { pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('ecommerce/account', 'ar');

export default function StoreAccountPage() {
  return (
    <main id="workspace-content" className="flex-1 px-4 py-20">
      <StoreAccountExperience locale="ar" />
    </main>
  );
}
