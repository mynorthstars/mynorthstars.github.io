import type { Metadata } from 'next';

import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { MedicalExperience } from '@/experiences/medical-experience';

export const metadata: Metadata = pageMetadata('medical', 'ar');

export default function MedicalPage() {
  const jsonLd = pageJsonLd('medical', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <MedicalExperience locale="ar" />
    </>
  );
}
