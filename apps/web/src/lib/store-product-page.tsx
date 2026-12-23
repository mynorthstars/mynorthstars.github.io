import type { Metadata } from 'next';

import type { Locale } from '@northstars/i18n';
import { localizePath } from '@northstars/i18n';

import { STORE_PRODUCTS } from '@/data/storeProducts';
import { StoreProductExperience } from '@/experiences/store-product-experience';
import { getLocalizedProductText } from '@/lib/store-display';

// Product detail pages are pre-rendered from the checked-in catalogue snapshot
// (static export). A product added later gets its page on the next deploy – the
// D3 deploy hook automates that. See docs/ecommerce-roadmap.md §10.

/** Unique product slugs of the snapshot. */
export function productSlugs(): string[] {
  return [...new Set(STORE_PRODUCTS.map((p) => p.slug))];
}

export function productStaticParams(): Array<{ slug: string }> {
  return productSlugs().map((slug) => ({ slug }));
}

export function productMetadata(slug: string, locale: Locale): Metadata {
  const product = STORE_PRODUCTS.find((p) => p.slug === slug);
  const text = product
    ? getLocalizedProductText(
        {
          nameAr: product.name,
          nameEn: product.nameEn,
          nameMs: product.nameMs,
          descriptionAr: product.summary,
          descriptionEn: product.summaryEn,
          descriptionMs: product.summaryMs
        },
        locale
      )
    : { name: 'NorthStar eCommerce', description: '' };
  const path = '/products/' + slug + '/';
  return {
    title: text.name,
    description: text.description,
    alternates: {
      canonical: localizePath(path, locale),
      languages: {
        ar: path,
        en: '/en' + path,
        ms: '/ms' + path,
        'x-default': path
      }
    }
  };
}

export function ProductPageBody({ slug, locale }: { slug: string; locale: Locale }) {
  return (
    <main id="workspace-content" className="flex-1 px-4 py-16">
      <StoreProductExperience locale={locale} slug={slug} />
    </main>
  );
}
