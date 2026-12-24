'use client';

import { useEffect, useRef, useState } from 'react';

import Link from 'next/link';

import { ChevronLeft, Milk, Package, ShieldCheck, Truck } from 'lucide-react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { STORE_PRODUCTS } from '@/data/storeProducts';
import { trackEvent } from '@/lib/analytics';
import {
  fetchStoreProduct,
  fetchStoreProducts,
  type Availability,
  type StoreApiProduct
} from '@/lib/store-api';
import { jsonLdHtml } from '@/lib/json-ld';
import { useStoreCart } from '@/lib/store-cart';
import { getLocalizedProductText, getProductHref } from '@/lib/store-display';
import { recordRecentlyViewed } from '@/lib/store-recently-viewed';

interface VariantView {
  id: string;
  nameAr: string;
  nameEn: string;
  nameMs?: string;
  priceMyr: number;
  link: string;
  availability: Availability;
}

interface ProductView {
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
  descriptionAr: string;
  descriptionEn: string;
  descriptionMs: string;
  category: string;
  freeShipping: boolean;
  ratingAverage: number | null;
  ratingCount: number;
  reviews: Array<{ rating: number; title: string; body: string; at: string }>;
  images: string[];
  variants: VariantView[];
}

/** Offline fallback: the checked-in snapshot, grouped by product slug. */
function snapshotProduct(slug: string): ProductView | null {
  const entries = STORE_PRODUCTS.filter((p) => p.slug === slug);
  const first = entries[0];
  if (!first) return null;
  return {
    slug: first.slug,
    nameAr: first.name,
    nameEn: first.nameEn,
    nameMs: first.nameMs,
    descriptionAr: first.summary,
    descriptionEn: first.summaryEn,
    descriptionMs: first.summaryMs,
    category: first.category,
    freeShipping: first.freeShipping,
    ratingAverage: null,
    ratingCount: 0,
    reviews: [],
    images: [],
    variants: entries.map((p) => ({
      id: p.id,
      // The snapshot name is the full name; strip the product prefix when possible.
      nameAr: p.name.replace(first.name.split(' – ')[0] + ' – ', ''),
      nameEn: p.nameEn.replace((first.nameEn.split(' – ')[0] || '') + ' – ', ''),
      priceMyr: p.priceMyr,
      link: p.link,
      availability: 'untracked'
    }))
  };
}

function fromApi(product: StoreApiProduct): ProductView {
  return {
    slug: product.slug,
    nameAr: product.nameAr,
    nameEn: product.nameEn,
    nameMs: product.nameMs,
    descriptionAr: product.descriptionAr,
    descriptionEn: product.descriptionEn,
    descriptionMs: product.descriptionMs,
    category: product.category,
    freeShipping: product.freeShipping,
    ratingAverage: product.ratingAverage,
    ratingCount: product.ratingCount,
    reviews: product.reviews || [],
    images: (product.images || []).map((image) => image.url),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      nameAr: variant.nameAr,
      nameEn: variant.nameEn,
      priceMyr: variant.priceMyr,
      link: variant.link,
      availability: variant.availability
    }))
  };
}

/**
 * One store product: gallery, variants with stock state, add to cart, reviews
 * and related products. Server-rendered from the snapshot, upgraded live from
 * GET /api/products/:slug.
 */
export function StoreProductExperience({ locale, slug }: { locale: Locale; slug: string }) {
  const [product, setProduct] = useState<ProductView | null>(() => snapshotProduct(slug));
  const [related, setRelated] = useState<ProductView[]>([]);
  const cart = useStoreCart();
  const t = (source: string) => translate(source, locale);
  const recordedRef = useRef(false);

  // Remember the product for the "recently viewed" strip (once per visit).
  useEffect(() => {
    if (!product || recordedRef.current) return;
    recordedRef.current = true;
    recordRecentlyViewed({
      slug: product.slug,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      nameMs: product.nameMs
    });
    trackEvent('view_item', {
      item_id: product.slug,
      item_name: product.nameEn || product.nameAr,
      category: 'store'
    });
  }, [product]);

  useEffect(() => {
    let active = true;
    fetchStoreProduct(slug).then((live) => {
      if (!active || !live) return;
      setProduct(fromApi(live));
      fetchStoreProducts({ category: live.category, limit: 4 }).then((result) => {
        if (!active || !result) return;
        setRelated(
          result.products
            .filter((p) => p.slug !== slug)
            .slice(0, 3)
            .map(fromApi)
        );
      });
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const text = product ? getLocalizedProductText(product, locale) : { name: '', description: '' };
  const relatedText = (item: ProductView) => getLocalizedProductText(item, locale);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-emerald-100 bg-white p-10 text-center">
        <p className="mb-2 font-display font-bold text-ocean-700">{t('لم نجد هذا المنتج.')}</p>
        <Link
          href={localizePath('/ecommerce/', locale)}
          className="text-sm font-bold text-emerald-700 underline-offset-2 hover:underline"
        >
          {t('العودة إلى المتجر')}
        </Link>
      </div>
    );
  }

  const prices = product.variants
    .map((variant) => Number(variant.priceMyr))
    .filter((value) => Number.isFinite(value) && value > 0);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const inStock = product.variants.some((variant) => variant.availability !== 'out_of_stock');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: text.name,
    description: text.description,
    brand: { '@type': 'Brand', name: 'NorthStar eCommerce' },
    sku: product.variants[0]?.id || product.slug,
    url: 'https://northstars.my' + getProductHref(product),
    // No offers block when there is no sellable variant: price must be a real
    // number (JSON.stringify(Infinity) would emit null and break the snippet).
    ...(minPrice === null
      ? {}
      : {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'MYR',
            price: minPrice,
            availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            seller: { '@type': 'Organization', name: 'NorthStar eCommerce' }
          }
        }),
    ...(product.ratingAverage
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.ratingAverage,
            reviewCount: product.ratingCount
          }
        }
      : {})
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <div className="mx-auto max-w-5xl">
        <nav
          className="mb-4 flex items-center gap-1 text-xs text-ocean-400"
          aria-label={t('المسار')}
        >
          <Link href={localizePath('/ecommerce/', locale)} className="hover:underline">
            {t('المتجر')}
          </Link>
          <ChevronLeft className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
          <span className="text-ocean-600">{text.name}</span>
        </nav>

        <div className="grid gap-8 md:grid-cols-2">
          <div>
            {product.images.length > 0 ? (
              <div className="space-y-2">
                {product.images.map((image) => (
                  // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
                  <img
                    key={image}
                    src={image}
                    alt={text.name}
                    loading="lazy"
                    className="w-full rounded-2xl border border-emerald-100 object-cover"
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-2xl bg-emerald-50">
                <Milk className="h-16 w-16 text-emerald-300" aria-hidden="true" />
              </div>
            )}
          </div>

          <div>
            <h1 className="mb-2 font-display text-3xl font-extrabold text-ocean-700">
              {text.name}
            </h1>
            {product.ratingAverage ? (
              <p className="mb-2 flex items-center gap-1.5 text-sm text-ocean-500">
                <span className="text-gold-500" aria-hidden="true">
                  {'★'.repeat(Math.round(product.ratingAverage))}
                </span>
                <span dir="ltr">{product.ratingAverage.toFixed(1)}</span>
                <span>
                  ({product.ratingCount} {t('تقييمات')})
                </span>
              </p>
            ) : null}
            {text.description ? (
              <p className="mb-4 text-sm leading-relaxed text-ocean-500">{text.description}</p>
            ) : null}
            {product.freeShipping ? (
              <p className="mb-3 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                {t('شحن مجاني')}
              </p>
            ) : null}

            <div className="mb-4 space-y-2">
              {product.variants.map((variant) => {
                const soldOut = variant.availability === 'out_of_stock';
                // Variant labels follow the page language like the rest of the
                // product text (Arabic is the dictionary source).
                const variantLabel =
                  locale === 'en'
                    ? variant.nameEn || variant.nameAr
                    : locale === 'ms'
                      ? variant.nameMs || variant.nameEn || variant.nameAr
                      : variant.nameAr || variant.nameEn;
                const label = variantLabel || variant.id;
                const cartLabel =
                  variant.nameAr && locale === 'ar'
                    ? text.name + ' – ' + variant.nameAr
                    : text.name + (variantLabel ? ' – ' + variantLabel : '');
                return (
                  <div
                    key={variant.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-ocean-700">{label}</p>
                      {soldOut ? (
                        <span className="text-xs font-bold text-red-600">{t('نفد المخزون')}</span>
                      ) : variant.availability === 'low_stock' ? (
                        <span className="text-xs font-bold text-gold-600">{t('مخزون منخفض')}</span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-display text-lg font-black text-emerald-600">
                        {variant.priceMyr} <span className="text-xs font-bold">{t('ر.م')}</span>
                      </span>
                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={() =>
                          cart.add({
                            variantId: variant.id,
                            name: cartLabel,
                            priceMyr: variant.priceMyr
                          })
                        }
                        className="rounded-full bg-gold-400 px-4 py-2 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500 disabled:cursor-not-allowed disabled:bg-sand-200 disabled:text-ocean-400"
                      >
                        {t('أضف إلى السلة')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <ul className="space-y-2 text-xs text-ocean-500">
              <li className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                {t('الشحن عبر PosLaju وDHL وFedEx وUPS وEMS.')}
              </li>
              <li className="flex items-center gap-2">
                <Package className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                {t('الاسترجاع خلال ٧ أيام من الاستلام.')}
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                {t('دفع آمن عبر Stripe.')}
              </li>
            </ul>
          </div>
        </div>

        {product.reviews.length > 0 ? (
          <section className="mt-10 rounded-2xl border border-emerald-100 bg-white p-6">
            <h2 className="mb-4 font-display text-xl font-bold text-ocean-700">
              {t('تقييمات العملاء')}
            </h2>
            <ul className="divide-y divide-emerald-50">
              {product.reviews.map((review, index) => (
                <li key={index} className="py-3">
                  <p className="mb-1 text-gold-500" aria-label={String(review.rating)}>
                    {'★'.repeat(review.rating)}
                  </p>
                  {review.title ? (
                    <p className="text-sm font-bold text-ocean-700">{review.title}</p>
                  ) : null}
                  {review.body ? <p className="text-sm text-ocean-500">{review.body}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section className="mt-10">
            <h2 className="mb-4 font-display text-xl font-bold text-ocean-700">
              {t('منتجات مشابهة')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {related.map((item) => {
                const itemText = relatedText(item);
                return (
                  <Link
                    key={item.slug}
                    href={localizePath(getProductHref(item), locale)}
                    className="rounded-2xl border border-emerald-100 bg-white p-4 transition-colors hover:border-emerald-300"
                  >
                    <p className="mb-1 font-bold text-ocean-700">{itemText.name}</p>
                    <p className="text-xs text-ocean-400">
                      {item.variants[0] ? item.variants[0].priceMyr + ' ' + t('ر.م') : ''}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
