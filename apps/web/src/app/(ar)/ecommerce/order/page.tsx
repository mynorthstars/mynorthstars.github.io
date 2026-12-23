import type { Metadata } from 'next';

import { StoreOrderExperience } from '@/experiences/store-order-experience';
import { pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('ecommerce/order', 'ar');

export default function StoreOrderPage() {
  return (
    <main id="workspace-content" className="flex-1 px-4 py-20">
      <StoreOrderExperience locale="ar" />
    </main>
  );
}
