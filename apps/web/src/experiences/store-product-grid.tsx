'use client';

import { useEffect, useRef, useState } from 'react';

import Link from 'next/link';

import { Bell, Heart, Package, Pencil, Plus, Search, ShieldCheck, Star, Truck } from 'lucide-react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { PaymentMethods } from '@/components/payment-methods';
import { useSiteAdmin } from '@/components/site-admin/use-site-admin';
import { STORE_PRODUCTS } from '@/data/storeProducts';
import { trackEvent } from '@/lib/analytics';
import { jsonLdHtml } from '@/lib/json-ld';
import { fetchStoreProducts, requestStockNotification, type Availability } from '@/lib/store-api';
import { useStoreCart } from '@/lib/store-cart';
import { getLocalizedProductText, getProductHref } from '@/lib/store-display';
import { useRecentlyViewed } from '@/lib/store-recently-viewed';
import { useStoreWishlist } from '@/lib/store-wishlist';

import { EMPTY_SHOP_FILTERS, StoreShopBar, type ShopFilters } from './store-shop-bar';

const WHATSAPP = 'https://wa.me/601157829925';

interface Card {
  key: string;
  productId: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
  descriptionAr: string;
  descriptionEn: string;
  descriptionMs: string;
  priceMyr: number;
  availability: Availability;
  image?: string;
  ratingAverage?: number | null;
  ratingCount?: number;
  reviewBody?: string;
  freeShipping: boolean;
  sample: boolean;
}

interface ShippingConfig {
  my: number;
  intl: number;
  freeOver: number;
}

function fallbackCards(): Card[] {
  return STORE_PRODUCTS.map((p) => ({
    key: p.id,
    productId: p.id,
    slug: p.slug,
    nameAr: p.name,
    nameEn: p.nameEn,
    nameMs: p.nameMs,
    descriptionAr: p.summary,
    descriptionEn: p.summaryEn,
    descriptionMs: p.summaryMs,
    priceMyr: p.priceMyr,
    availability: 'untracked',
    freeShipping: p.freeShipping,
    sample: false
  }));
}

const BADGE_BASE =
  'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-black shadow-sm ring-1 backdrop-blur';

/**
 * The store: search / category / tag / sort / availability controls, saved
 * items and the product grid. Server-rendered from the checked-in catalogue
 * snapshot, then upgraded with live D1 data from GET /api/products – so a
 * product added in the admin panel appears without a redeploy, and an API
 * outage still renders the store.
 */
export function StoreProductGrid({ locale }: { locale: Locale }) {
  const [cards, setCards] = useState<Card[]>(fallbackCards);
  const [filters, setFilters] = useState<ShopFilters>(EMPTY_SHOP_FILTERS);
  const [facets, setFacets] = useState<Array<{ key: string; count: number }>>([]);
  const [tagFacets, setTagFacets] = useState<Array<{ key: string; count: number }>>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [shownProducts, setShownProducts] = useState(0);
  const [shipping, setShipping] = useState<ShippingConfig | null>(null);
  const [savedOnly, setSavedOnly] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(9);
  const [notifyFor, setNotifyFor] = useState<string | null>(null);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyFlash, setNotifyFlash] = useState('');
  const requestRef = useRef(0);
  const cart = useStoreCart();
  const wishlist = useStoreWishlist();
  const recent = useRecentlyViewed();
  const siteAdmin = useSiteAdmin();
  const canEditProduct = siteAdmin.can('products.update');
  const t = (source: string) => translate(source, locale);

  // Funnel + product analytics (consent-gated, see lib/analytics.ts). The
  // Worker also mirrors product_view into the legacy ecommerce counters.
  useEffect(() => {
    trackEvent('product_view', { category: 'store' });
  }, []);

  // The URL is the initial state
  // (?q=&category=&tag=&freeShipping=&sort=&inStock=&minRating=).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilters({
      q: params.get('q') || '',
      category: params.get('category') || '',
      tag: params.get('tag') || '',
      freeShipping: params.get('freeShipping') === '1',
      sort: params.get('sort') || '',
      inStock: params.get('inStock') === '1',
      minRating: parseInt(params.get('minRating') || '0', 10) || 0
    });
  }, []);

  useEffect(() => {
    const requestId = ++requestRef.current;
    const timer = setTimeout(
      () => {
        fetchStoreProducts({ ...filters, limit: visibleLimit }).then((result) => {
          // A slower earlier request must not overwrite a newer one.
          if (!result || requestId !== requestRef.current) return;
          setFacets(result.facets?.categories || []);
          setTagFacets(result.facets?.tags || []);
          setTotal(result.total ?? null);
          // "Load more" compares loaded *products* with the total – the cards
          // are variants, so a multi-variant product would hide the button too
          // early if cards.length were used.
          setShownProducts(result.products.length);
          setShipping(result.shipping || null);
          const next: Card[] = [];
          for (const product of result.products) {
            for (const variant of product.variants) {
              next.push({
                key: variant.id,
                productId: product.id,
                slug: product.slug,
                nameAr: variant.nameAr ? product.nameAr + ' – ' + variant.nameAr : product.nameAr,
                nameEn: [product.nameEn, variant.nameEn].filter(Boolean).join(' – '),
                nameMs: [product.nameMs || product.nameEn, variant.nameEn]
                  .filter(Boolean)
                  .join(' – '),
                descriptionAr: product.descriptionAr || '',
                descriptionEn: product.descriptionEn || '',
                descriptionMs: product.descriptionMs || '',
                priceMyr: variant.priceMyr,
                availability: variant.availability,
                image: product.images && product.images[0] ? product.images[0].url : undefined,
                ratingAverage: product.ratingAverage,
                ratingCount: product.ratingCount,
                reviewBody:
                  product.reviews && product.reviews[0] ? product.reviews[0].body : undefined,
                freeShipping: Boolean(product.freeShipping),
                sample: Boolean(product.sample)
              });
            }
          }
          setCards(next);
          // Keep the URL shareable without adding history entries.
          const params = new URLSearchParams();
          if (filters.q) params.set('q', filters.q);
          if (filters.category) params.set('category', filters.category);
          if (filters.tag) params.set('tag', filters.tag);
          if (filters.freeShipping) params.set('freeShipping', '1');
          if (filters.sort) params.set('sort', filters.sort);
          if (filters.inStock) params.set('inStock', '1');
          if (filters.minRating) params.set('minRating', String(filters.minRating));
          const qs = params.toString();
          window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : ''));
        });
      },
      filters.q ? 300 : 0
    );
    return () => clearTimeout(timer);
  }, [filters, visibleLimit]);

  const visible = savedOnly ? cards.filter((card) => wishlist.has(card.key)) : cards;

  const submitNotify = async (variantId: string) => {
    const email = notifyEmail.trim();
    // Client-side check first: an empty/invalid address used to be dropped
    // silently while the UI still claimed success.
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNotifyFlash(t('يرجى إدخال بريد إلكتروني صحيح.'));
      return;
    }
    const ok = await requestStockNotification(variantId, email);
    setNotifyFlash(
      ok ? t('سنراسلكم عند عودة المنتج.') : t('تعذّر حفظ الطلب، يرجى المحاولة مرة أخرى.')
    );
    if (ok) {
      setNotifyFor(null);
      setNotifyEmail('');
    }
  };

  const rated = cards.filter((card) => card.ratingAverage && card.ratingCount);
  const jsonLd = rated.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: rated.map((card, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Product',
            name: card.nameEn || card.nameAr,
            offers: {
              '@type': 'Offer',
              price: card.priceMyr,
              priceCurrency: 'MYR',
              availability:
                card.availability === 'out_of_stock'
                  ? 'https://schema.org/OutOfStock'
                  : 'https://schema.org/InStock'
            },
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: card.ratingAverage,
              reviewCount: card.ratingCount
            }
          }
        }))
      }
    : null;

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
        />
      ) : null}

      <StoreShopBar
        locale={locale}
        filters={filters}
        facets={facets}
        tagFacets={tagFacets}
        total={total}
        savedOnly={savedOnly}
        savedCount={wishlist.count}
        onToggleSaved={() => setSavedOnly((value) => !value)}
        onChange={(patch) => {
          setVisibleLimit(9);
          setFilters((prev) => ({ ...prev, ...patch }));
        }}
        onClear={() => {
          setVisibleLimit(9);
          setFilters(EMPTY_SHOP_FILTERS);
        }}
      />

      {notifyFlash && (
        <div className="px-5 pt-5 sm:px-7">
          <p
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-line-soft bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
          >
            {notifyFlash}
          </p>
        </div>
      )}

      <div className="p-5 sm:p-7">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-line-soft bg-sand-50/60 px-6 py-16 text-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-ocean-500 shadow-sm ring-1 ring-sand-200">
              <Search className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="font-display text-lg font-black text-ocean-900">
              {t(cards.length === 0 ? 'لا توجد منتجات مطابقة.' : 'لا توجد عناصر محفوظة.')}
            </p>
            <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-ocean-500">
              {t('جرّبوا كلمة أخرى أو')}{' '}
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener"
                className="font-bold text-emerald-700 underline decoration-emerald-200 underline-offset-4 transition-colors hover:decoration-emerald-600"
              >
                {t('تواصلوا معنا عبر واتساب')}
              </a>
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((card) => {
              const text = getLocalizedProductText(card, locale);
              const soldOut = card.availability === 'out_of_stock';
              const low = card.availability === 'low_stock';
              const sample = card.sample;
              const saved = wishlist.has(card.key);
              const inCart = cart.lines.find((line) => line.variantId === card.key);
              const productHref = localizePath(getProductHref(card), locale);
              return (
                <article
                  key={card.key}
                  data-product-id={card.productId}
                  data-product-href={getProductHref(card)}
                  className="group flex flex-col overflow-hidden rounded-[1.75rem] border border-line-soft bg-white shadow-[0_18px_45px_-36px_rgba(13,18,48,0.5)] transition-all duration-300 hover:-translate-y-1 hover:border-line hover:shadow-[0_28px_55px_-30px_rgba(13,18,48,0.38)]"
                >
                  <div className="relative m-2.5 mb-0 overflow-hidden rounded-[1.35rem] bg-sand-50">
                    <div className="relative aspect-[4/3] w-full">
                      {card.image ? (
                        <Link href={productHref} className="block h-full w-full overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser */}
                          <img
                            src={card.image}
                            alt={text.name}
                            loading="lazy"
                            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${
                              soldOut ? 'opacity-70 saturate-[.65]' : ''
                            }`}
                          />
                        </Link>
                      ) : (
                        <Link
                          href={productHref}
                          aria-label={text.name}
                          className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-sand-100 via-sand-50 to-emerald-50"
                        >
                          <span
                            className="absolute -end-6 -top-8 h-32 w-32 rounded-full bg-emerald-100/70 blur-2xl"
                            aria-hidden="true"
                          />
                          <span
                            className="absolute -bottom-10 -start-4 h-28 w-28 rounded-full bg-gold-100/70 blur-2xl"
                            aria-hidden="true"
                          />
                          <span className="relative flex h-20 w-20 items-center justify-center rounded-[1.5rem] border border-white/80 bg-white/85 text-emerald-600 shadow-[0_18px_30px_-20px_rgba(13,18,48,0.4)] backdrop-blur">
                            <Package className="h-8 w-8" strokeWidth={1.75} aria-hidden="true" />
                          </span>
                        </Link>
                      )}

                      {(soldOut || low || card.freeShipping || sample) && (
                        <div className="pointer-events-none absolute start-3 top-3 z-10 flex max-w-[calc(100%-4.5rem)] flex-wrap gap-1.5">
                          {sample && (
                            <span
                              className={`${BADGE_BASE} bg-gold-400/95 text-ocean-900 ring-gold-500/20`}
                            >
                              {t('نموذج – غير متوفر للبيع')}
                            </span>
                          )}
                          {card.freeShipping && (
                            <span
                              data-testid="free-shipping-badge"
                              className={`${BADGE_BASE} bg-white/95 text-emerald-700 ring-emerald-600/10`}
                            >
                              {t('شحن مجاني')}
                            </span>
                          )}
                          {soldOut || low ? (
                            <span
                              className={`${BADGE_BASE} bg-white/95 ring-red-500/10 ${
                                soldOut ? 'text-red-600' : 'text-gold-600'
                              }`}
                            >
                              {t(soldOut ? 'نفد المخزون' : 'مخزون منخفض')}
                            </span>
                          ) : null}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => wishlist.toggle(card.key)}
                        aria-pressed={saved}
                        aria-label={t(saved ? 'إزالة من المفضلة' : 'أضف إلى المفضلة')}
                        className={`absolute end-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-[0_8px_20px_-10px_rgba(13,18,48,0.5)] ring-1 ring-black/5 backdrop-blur transition-all hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                          saved ? 'text-red-500' : 'text-ocean-500 hover:text-red-500'
                        }`}
                      >
                        <Heart
                          className={`h-[18px] w-[18px] ${saved ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      {canEditProduct ? (
                        <Link
                          href={productHref + '?edit=1'}
                          aria-label={t('تعديل المنتج')}
                          title={t('تعديل المنتج')}
                          className="absolute end-3 top-[3.6rem] z-10 flex h-10 w-10 items-center justify-center rounded-full bg-ocean-900/95 text-gold-300 shadow-[0_8px_20px_-10px_rgba(13,18,48,0.5)] ring-1 ring-white/20 backdrop-blur transition-all hover:scale-105 hover:bg-ocean-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                        >
                          <Pencil className="h-[17px] w-[17px]" aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
                    {card.ratingAverage ? (
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ocean-500">
                        <Star
                          className="h-3.5 w-3.5 fill-gold-400 text-gold-400"
                          aria-hidden="true"
                        />
                        <span className="text-ocean-800" dir="ltr">
                          {card.ratingAverage.toFixed(1)}
                        </span>
                        {card.ratingCount ? (
                          <span className="font-medium">
                            ({card.ratingCount} {t('تقييمات')})
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    <h3 className="font-display text-[17px] font-black leading-snug tracking-[-0.01em] text-ocean-900 sm:text-lg">
                      <Link
                        href={productHref}
                        className="line-clamp-2 rounded transition-colors hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                      >
                        {text.name}
                      </Link>
                    </h3>

                    {text.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-relaxed text-ocean-500">
                        {text.description}
                      </p>
                    ) : null}

                    {card.reviewBody ? (
                      <p className="mt-3 line-clamp-2 rounded-xl bg-sand-50 px-3 py-2 text-xs font-medium italic leading-relaxed text-ocean-500">
                        «{card.reviewBody}»
                      </p>
                    ) : null}

                    <div className="mt-auto pt-4">
                      {soldOut && !sample && (
                        <div className="mb-3">
                          {notifyFor === card.key ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="email"
                                value={notifyEmail}
                                onChange={(e) => setNotifyEmail(e.target.value)}
                                placeholder={t('بريدكم الإلكتروني')}
                                aria-label={t('بريدكم الإلكتروني')}
                                dir="ltr"
                                className="h-11 min-w-0 flex-1 rounded-xl border border-line-soft bg-sand-50/70 px-3 text-sm text-ocean-800 placeholder:text-ocean-500/80 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100/70"
                              />
                              <button
                                type="button"
                                onClick={() => submitNotify(card.key)}
                                className="h-11 shrink-0 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                              >
                                {t('إرسال')}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setNotifyFor(card.key);
                                setNotifyEmail('');
                                setNotifyFlash('');
                              }}
                              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-line-soft bg-sand-50/70 text-[13px] font-bold text-emerald-700 transition-colors hover:border-line hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                            >
                              <Bell className="h-4 w-4" aria-hidden="true" />
                              {t('أبلغوني عند التوفر')}
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3">
                        <div className="font-display text-2xl font-black leading-none text-ocean-900">
                          {card.priceMyr}{' '}
                          <span className="text-xs font-bold text-ocean-500">{t('ر.م')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {!soldOut && !sample && (
                            <button
                              type="button"
                              onClick={() =>
                                cart.add({
                                  variantId: card.key,
                                  name: text.name,
                                  priceMyr: card.priceMyr
                                })
                              }
                              className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-[13px] font-bold text-white transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                                inCart
                                  ? 'bg-emerald-600 shadow-[0_10px_20px_-12px_rgba(20,106,142,0.9)] hover:bg-emerald-700'
                                  : 'bg-ocean-800 shadow-[0_10px_20px_-12px_rgba(13,18,48,0.85)] hover:bg-ocean-900'
                              }`}
                              aria-label={t('أضف إلى السلة')}
                              title={t('أضف إلى السلة')}
                            >
                              <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                              {t('أضف إلى السلة')}
                              {inCart ? (
                                <span
                                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-white/20 px-1 text-xs font-black"
                                  dir="ltr"
                                >
                                  {inCart.quantity}
                                </span>
                              ) : null}
                            </button>
                          )}
                          {sample && (
                            <span className="inline-flex h-10 items-center rounded-xl bg-sand-100 px-4 text-sm font-bold text-ocean-500">
                              {t('غير متوفر')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!savedOnly && total !== null && shownProducts < total && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleLimit((value) => value + 9)}
              className="inline-flex items-center gap-2 rounded-full bg-ocean-800 px-7 py-3.5 font-display text-sm font-black text-white shadow-[0_16px_30px_-16px_rgba(13,18,48,0.8)] transition-all hover:-translate-y-0.5 hover:bg-ocean-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              {t('عرض المزيد')}
            </button>
          </div>
        )}

        {recent.length > 0 && (
          <div className="mt-8 border-t border-line-soft pt-6">
            <p className="mb-3 text-xs font-black uppercase tracking-[0.16em] text-ocean-500">
              {t('شوهد مؤخرًا')}
            </p>
            <div className="flex flex-wrap gap-2">
              {recent.map((item) => (
                <Link
                  key={item.slug}
                  href={localizePath(getProductHref(item), locale)}
                  className="rounded-full border border-line-soft bg-white px-4 py-2 text-[13px] font-bold text-ocean-600 transition-colors hover:border-line hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                >
                  {getLocalizedProductText(item, locale).name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-line-soft bg-sand-50/70 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2.5">
          <p className="flex items-start gap-2.5 text-sm font-medium leading-relaxed text-ocean-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              {t('دفع آمن عبر Stripe (بطاقة، AMEX، Apple Pay أو FPX) — أو')}{' '}
              <a
                className="font-bold text-emerald-700 underline decoration-emerald-200 underline-offset-4 transition-colors hover:decoration-emerald-600"
                href={WHATSAPP}
                target="_blank"
                rel="noopener"
              >
                {t('اطلبوا عبر واتساب')}
              </a>
              .
            </span>
          </p>
          <PaymentMethods size="sm" className="justify-start" label={t('وسائل الدفع:')} />
        </div>
        {shipping && (
          <p className="flex items-start gap-2.5 text-xs font-semibold leading-relaxed text-ocean-500 lg:max-w-xs">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              {t('الشحن')}: {(shipping.my / 100).toLocaleString()} {t('ر.م')} {t('داخل ماليزيا')} ·{' '}
              {(shipping.intl / 100).toLocaleString()} {t('ر.م')} {t('دوليًا')} · {t('مجانًا فوق')}{' '}
              {(shipping.freeOver / 100).toLocaleString()} {t('ر.م')}
            </span>
          </p>
        )}
      </div>
    </>
  );
}
