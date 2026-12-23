import type { Metadata } from 'next';

import { ProductPageBody, productMetadata, productStaticParams } from '@/lib/store-product-page';

export const dynamicParams = false;

export function generateStaticParams() {
  return productStaticParams();
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return productMetadata(slug, 'ms');
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProductPageBody slug={slug} locale="ms" />;
}
