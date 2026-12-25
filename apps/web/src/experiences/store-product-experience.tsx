'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import Link from 'next/link';

import {
  ChevronLeft,
  ExternalLink,
  Milk,
  Package,
  Pencil,
  Share2,
  ShieldCheck,
  Truck
} from 'lucide-react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { SharePanel } from '@/components/admin/share-panel';
import { ProductEditor } from '@/components/site-admin/product-editor';
import { useSiteAdmin } from '@/components/site-admin/use-site-admin';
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
import { siteAdminFetch } from '@/lib/site-admin';

interface VariantView {
  id: string;
  nameAr: string;
  nameEn: string;
  nameMs?: string;
  priceMyr: number;
  link: string;
  availability: Availability;
}

interface ProductImageView {
  id?: string;
  url: string;
  altAr?: string;
  altEn?: string;
}

interface ProductView {
  /** D1 product id – empty for the offline snapshot, so admin edits need the live API. */
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
  descriptionAr: string;
  descriptionEn: string;
  descriptionMs: string;
  category: string;
  tags: string[];
  freeShipping: boolean;
  status: string;
  sortOrder: number;
  ratingAverage: number | null;
  ratingCount: number;
  reviews: Array<{ rating: number; title: string; body: string; at: string }>;
  images: ProductImageView[];
  variants: VariantView[];
}

/** Offline fallback: the checked-in snapshot, grouped by product slug. */
function snapshotProduct(slug: string): ProductView | null {
  const entries = STORE_PRODUCTS.filter((p) => p.slug === slug);
  const first = entries[0];
  if (!first) return null;
  return {
    id: '',
    slug: first.slug,
    nameAr: first.name,
    nameEn: first.nameEn,
    nameMs: first.nameMs,
    descriptionAr: first.summary,
    descriptionEn: first.summaryEn,
    descriptionMs: first.summaryMs,
    category: first.category,
    tags: first.tags || [],
    freeShipping: first.freeShipping,
    status: 'active',
    sortOrder: 0,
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
    id: product.id,
    slug: product.slug,
    nameAr: product.nameAr,
    nameEn: product.nameEn,
    nameMs: product.nameMs,
    descriptionAr: product.descriptionAr,
    descriptionEn: product.descriptionEn,
    descriptionMs: product.descriptionMs,
    category: product.category,
    tags: product.tags || [],
    freeShipping: product.freeShipping,
    status: product.status || 'active',
    sortOrder: product.sortOrder ?? 0,
    ratingAverage: product.ratingAverage,
    ratingCount: product.ratingCount,
    reviews: product.reviews || [],
    images: (product.images || []).map((image) => ({
      id: image.id,
      url: image.url,
      altAr: image.altAr,
      altEn: image.altEn
    })),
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
  const [editorOpen, setEditorOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const cart = useStoreCart();
  const siteAdmin = useSiteAdmin();
  const canEditProduct = siteAdmin.can('products.update');
  const canShareProduct = siteAdmin.can('products.view');
  const t = (source: string) => translate(source, locale);
  const L = (ar: string, en: string, ms?: string) =>
    locale === 'en' ? en : locale === 'ms' ? ms || en : ar;
  const recordedRef = useRef(false);

  const refreshProduct = useCallback(async () => {
    const live = await fetchStoreProduct(slug, { fresh: true });
    if (live) setProduct(fromApi(live));
  }, [slug]);

  // Closing the editor also drops ?edit=1 so a refresh does not reopen it.
  const closeEditor = useCallback(() => {
    setEditorOpen(false);
    if (typeof window !== 'undefined' && window.location.search) {
      const url = new URL(window.location.href);
      url.searchParams.delete('edit');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }, []);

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

  // Product cards link here with ?edit=1 from admin mode – open the editor once
  // the live product (which carries the D1 id) has loaded.
  useEffect(() => {
    if (!canEditProduct || !product?.id) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('edit') === '1') setEditorOpen(true);
  }, [canEditProduct, product?.id]);

  const text = product ? getLocalizedProductText(product, locale) : { name: '', description: '' };
  const relatedText = (item: ProductView) => getLocalizedProductText(item, locale);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-line-soft bg-white p-10 text-center">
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
        {canEditProduct && product.id ? (
          <section
            data-testid="product-admin-controls"
            className="mb-6 rounded-2xl border border-line bg-emerald-50/70 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {L('وضع الإدارة', 'Admin mode')}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 font-display text-xs font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {L('تعديل المنتج', 'Modify product')}
                </button>
                {canShareProduct ? (
                  <button
                    type="button"
                    onClick={() => setShareOpen((open) => !open)}
                    aria-expanded={shareOpen}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold-500 bg-white px-4 py-2 font-display text-xs font-bold text-gold-700 transition-colors hover:bg-gold-50"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {L('مشاركة', 'Share')}
                  </button>
                ) : null}
                <Link
                  href={'/admin/products/?edit=' + encodeURIComponent(product.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 font-display text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  {L('لوحة الإدارة', 'Admin panel')}
                </Link>
              </div>
            </div>
            {shareOpen && canShareProduct ? (
              <div className="mt-4">
                <SharePanel
                  url={
                    typeof window !== 'undefined'
                      ? window.location.origin + window.location.pathname
                      : 'https://northstars.my' + getProductHref(product)
                  }
                  caption={text.name + ' – NorthStar eCommerce'}
                  mediaUrl={product.images[0]?.url}
                  lang={locale === 'ar' ? 'ar' : 'en'}
                  fetcher={siteAdminFetch}
                />
              </div>
            ) : null}
          </section>
        ) : null}

        <nav
          className="mb-4 flex items-center gap-1 text-xs text-ocean-500"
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
                    key={image.id || image.url}
                    src={image.url}
                    alt={image.altAr || image.altEn || text.name}
                    loading="lazy"
                    className="w-full rounded-2xl border border-line-soft object-cover"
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
                <span className="text-gold-600" aria-hidden="true">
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
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line-soft px-4 py-3"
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
                        className="rounded-full bg-gold-400 px-4 py-2 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500 disabled:cursor-not-allowed disabled:bg-sand-200 disabled:text-ocean-500"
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
          <section className="mt-10 rounded-2xl border border-line-soft bg-white p-6">
            <h2 className="mb-4 font-display text-xl font-bold text-ocean-700">
              {t('تقييمات العملاء')}
            </h2>
            <ul className="divide-y divide-line-soft">
              {product.reviews.map((review, index) => (
                <li key={index} className="py-3">
                  <p className="mb-1 text-gold-600" aria-label={String(review.rating)}>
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
                    className="rounded-2xl border border-line-soft bg-white p-4 transition-colors hover:border-line"
                  >
                    <p className="mb-1 font-bold text-ocean-700">{itemText.name}</p>
                    <p className="text-xs text-ocean-500">
                      {item.variants[0] ? item.variants[0].priceMyr + ' ' + t('ر.م') : ''}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>

      {canEditProduct && product.id && editorOpen ? (
        <ProductEditor
          product={{
            id: product.id,
            slug: product.slug,
            nameAr: product.nameAr,
            nameEn: product.nameEn,
            nameMs: product.nameMs,
            descriptionAr: product.descriptionAr,
            descriptionEn: product.descriptionEn,
            descriptionMs: product.descriptionMs,
            category: product.category,
            tags: product.tags,
            freeShipping: product.freeShipping,
            status: product.status,
            sortOrder: product.sortOrder,
            images: product.images,
            variants: product.variants.map((variant) => ({
              id: variant.id,
              nameAr: variant.nameAr,
              nameEn: variant.nameEn,
              priceMyr: variant.priceMyr,
              link: variant.link
            }))
          }}
          onClose={closeEditor}
          onSaved={refreshProduct}
        />
      ) : null}
    </>
  );
}
