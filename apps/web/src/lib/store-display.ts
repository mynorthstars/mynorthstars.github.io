// Display helpers for store products: locale fallback and future detail links.
import type { Locale } from '@northstars/i18n';

/** The subset of a product needed to render its name/description. */
export interface LocalizableProductText {
  nameAr?: string;
  nameEn?: string;
  nameMs?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  descriptionMs?: string;
}

/**
 * Name and description for one locale:
 *   ar → Arabic, ms → Malay when present (else English), en → English.
 * Every field falls back to Arabic as the last resort so nothing renders empty.
 */
export function getLocalizedProductText(
  product: LocalizableProductText,
  locale: Locale
): { name: string; description: string } {
  if (locale === 'ar') {
    return { name: product.nameAr || '', description: product.descriptionAr || '' };
  }
  if (locale === 'ms') {
    return {
      name: product.nameMs || product.nameEn || product.nameAr || '',
      description: product.descriptionMs || product.descriptionEn || product.descriptionAr || ''
    };
  }
  return {
    name: product.nameEn || product.nameAr || '',
    description: product.descriptionEn || product.descriptionAr || ''
  };
}

/**
 * Detail-page link for a product. The pages themselves wait for the D3 deploy
 * hook (see docs/ecommerce-roadmap.md §10) – this helper is the single place
 * that knows the URL shape, so wiring it later is a one-line change per card.
 */
export function getProductHref(product: { slug: string }): string {
  return '/products/' + product.slug + '/';
}
