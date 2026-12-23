// Arabian Heritage & Lifestyle Store catalogue (source of truth).
//
// The JSON file is authored once and consumed three ways:
//   - this module (the heritage page and the product pages),
//   - `scripts/generate-heritage-catalogue.mjs`, which regenerates the Worker
//     seed (`workers/api/src/heritageSeed.mjs`) and the checked-in storefront
//     snapshot entries in `storeProducts.ts`.
//
// Department ids are also the product tags, so the storefront filters work.
import raw from './heritageCatalogue.json';

export interface HeritageDepartment {
  id: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
  blurbAr: string;
  blurbEn: string;
  image: string;
}

export interface HeritageProduct {
  id: string;
  slug: string;
  dept: string;
  image: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  priceMyr: number;
}

export const HERITAGE_DEPARTMENTS: readonly HeritageDepartment[] =
  raw.departments as readonly HeritageDepartment[];

export const HERITAGE_PRODUCTS: readonly HeritageProduct[] =
  raw.products as readonly HeritageProduct[];

/** Public path of a department photo (files live in public/ecommerce/heritage). */
export function heritageImage(file: string): string {
  return '/ecommerce/heritage/' + file + '.webp';
}

/** Product-detail path (all locales use the Arabic-rooted route). */
export function heritageProductHref(product: HeritageProduct): string {
  return '/products/' + product.slug + '/';
}

/** The cart variant id of a heritage product (seeded as `<id>-1`). */
export function heritageVariantId(product: HeritageProduct): string {
  return product.id + '-1';
}

export function heritageProductsIn(dept: string): readonly HeritageProduct[] {
  return HERITAGE_PRODUCTS.filter((product) => product.dept === dept);
}

export function heritageName(department: HeritageDepartment, locale: string): string {
  if (locale === 'ar') return department.nameAr;
  if (locale === 'ms') return department.nameMs || department.nameEn;
  return department.nameEn;
}

export function heritageBlurb(department: HeritageDepartment, locale: string): string {
  return locale === 'ar' ? department.blurbAr : department.blurbEn;
}

export function heritageProductName(product: HeritageProduct, locale: string): string {
  return locale === 'ar' ? product.nameAr : product.nameEn;
}

export function heritageProductDescription(product: HeritageProduct, locale: string): string {
  return locale === 'ar' ? product.descAr : product.descEn;
}
