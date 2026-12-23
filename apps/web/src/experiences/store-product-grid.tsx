'use client';

import { useEffect, useRef, useState } from 'react';

import Link from 'next/link';

import { Heart, Milk, Plus } from 'lucide-react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { STORE_PRODUCTS } from '@/data/storeProducts';
import { jsonLdHtml } from '@/lib/json-ld';
import {
  STORE_API,
  fetchStoreProducts,
  requestStockNotification,
  type Availability
} from '@/lib/store-api';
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
  const [live, setLive] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(9);
  const [notifyFor, setNotifyFor] = useState<string | null>(null);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyFlash, setNotifyFlash] = useState('');
  const requestRef = useRef(0);
  const cart = useStoreCart();
  const wishlist = useStoreWishlist();
  const recent = useRecentlyViewed();
  const t = (source: string) => translate(source, locale);

  // Funnel counter for the ecommerce dashboard (best effort).
  useEffect(() => {
    fetch(STORE_API + '/api/event/product_view', { method: 'POST' }).catch(() => {});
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
          setLive(true);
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

      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setSavedOnly((value) => !value)}
          aria-pressed={savedOnly}
          data-testid="wishlist-toggle"
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-bold transition-colors ${
            savedOnly
              ? 'border-red-300 bg-red-50 text-red-600'
              : 'border-emerald-200 bg-white text-ocean-600 hover:bg-emerald-50'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} aria-hidden="true" />
          {t('المفضلة')} (<span dir="ltr">{wishlist.count}</span>)
        </button>
      </div>

      {notifyFlash && (
        <p
          role="status"
          aria-live="polite"
          className="mb-3 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700"
        >
          {notifyFlash}
        </p>
      )}

      {live && (
        <StoreShopBar
          locale={locale}
          filters={filters}
          facets={facets}
          tagFacets={tagFacets}
          total={total}
          onChange={(patch) => {
            setVisibleLimit(9);
            setFilters((prev) => ({ ...prev, ...patch }));
          }}
          onClear={() => {
            setVisibleLimit(9);
            setFilters(EMPTY_SHOP_FILTERS);
          }}
        />
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-emerald-100 p-10 text-center">
          <p className="mb-2 font-display font-bold text-ocean-700">
            {t(cards.length === 0 ? 'لا توجد منتجات مطابقة.' : 'لا توجد عناصر محفوظة.')}
          </p>
          <p className="text-sm text-ocean-500">
            {t('جرّبوا كلمة أخرى أو')}{' '}
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener"
              className="font-bold text-emerald-700 underline-offset-2 hover:underline"
            >
              {t('تواصلوا معنا عبر واتساب')}
            </a>
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {visible.map((card) => {
            const text = getLocalizedProductText(card, locale);
            const soldOut = card.availability === 'out_of_stock';
            const low = card.availability === 'low_stock';
            const sample = card.sample;
            const saved = wishlist.has(card.key);
            const inCart = cart.lines.find((line) => line.variantId === card.key);
            return (
              <div
                key={card.key}
                data-product-id={card.productId}
                data-product-href={getProductHref(card)}
                className="flex flex-col rounded-2xl border border-emerald-100 p-6"
              >
                <div className="mb-3 flex items-center gap-3">
                  {card.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- static export, no image optimiser
                    <img
                      src={card.image}
                      alt=""
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                      <Milk className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                    </span>
                  )}
                  <h3 className="flex-1 font-display text-lg font-bold text-ocean-700">
                    <Link
                      href={localizePath(getProductHref(card), locale)}
                      className="underline-offset-2 hover:underline"
                    >
                      {text.name}
                    </Link>
                  </h3>
                  <button
                    type="button"
                    onClick={() => wishlist.toggle(card.key)}
                    aria-pressed={saved}
                    aria-label={t(saved ? 'إزالة من المفضلة' : 'أضف إلى المفضلة')}
                    className="rounded-lg p-1.5 text-ocean-400 transition-colors hover:bg-emerald-50"
                  >
                    <Heart
                      className={`h-4 w-4 ${saved ? 'fill-current text-red-500' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
                {text.description ? (
                  <p className="mb-2 text-sm leading-relaxed text-ocean-500">{text.description}</p>
                ) : null}
                {card.ratingAverage ? (
                  <p className="mb-2 flex items-center gap-1.5 text-xs text-ocean-500">
                    <span className="text-gold-500" aria-hidden="true">
                      {'★'.repeat(Math.round(card.ratingAverage))}
                    </span>
                    <span dir="ltr">{card.ratingAverage.toFixed(1)}</span>
                    {card.ratingCount ? (
                      <span>
                        ({card.ratingCount} {t('تقييمات')})
                      </span>
                    ) : null}
                  </p>
                ) : null}
                {card.reviewBody ? (
                  <p className="mb-2 line-clamp-2 text-xs italic text-ocean-400">
                    «{card.reviewBody}»
                  </p>
                ) : null}
                {(soldOut || low || card.freeShipping || sample) && (
                  <p className="mb-3 flex flex-wrap gap-1.5">
                    {sample && (
                      <span className="inline-flex rounded-full bg-gold-50 px-2.5 py-0.5 text-xs font-bold text-gold-700">
                        {t('نموذج – غير متوفر للبيع')}
                      </span>
                    )}
                    {card.freeShipping && (
                      <span
                        data-testid="free-shipping-badge"
                        className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700"
                      >
                        {t('شحن مجاني')}
                      </span>
                    )}
                    {soldOut || low ? (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          soldOut ? 'bg-red-50 text-red-600' : 'bg-gold-50 text-gold-600'
                        }`}
                      >
                        {t(soldOut ? 'نفد المخزون' : 'مخزون منخفض')}
                      </span>
                    ) : null}
                  </p>
                )}
                {soldOut && !sample && (
                  <div className="mb-3">
                    {notifyFor === card.key ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="email"
                          value={notifyEmail}
                          onChange={(e) => setNotifyEmail(e.target.value)}
                          placeholder={t('بريدكم الإلكتروني')}
                          aria-label={t('بريدكم الإلكتروني')}
                          dir="ltr"
                          className="min-w-40 flex-1 rounded-lg border border-emerald-200 px-3 py-2 text-xs focus:border-emerald-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => submitNotify(card.key)}
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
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
                        className="text-xs font-bold text-emerald-700 underline-offset-2 hover:underline"
                      >
                        {t('أبلغوني عند التوفر')}
                      </button>
                    )}
                  </div>
                )}
                <div className="mt-auto flex items-center justify-between gap-3">
                  <div className="font-display text-2xl font-black text-emerald-600">
                    {card.priceMyr} <span className="text-sm font-bold">{t('ر.م')}</span>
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
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-3 py-2.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
                        aria-label={t('أضف إلى السلة')}
                        title={t('أضف إلى السلة')}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        {inCart ? <span dir="ltr">{inCart.quantity}</span> : null}
                      </button>
                    )}
                    {sample && (
                      <span className="rounded-full bg-sand-200 px-3 py-2.5 font-display text-sm font-bold text-ocean-400">
                        {t('غير متوفر')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {!savedOnly && total !== null && shownProducts < total && (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((value) => value + 9)}
            className="rounded-full border border-emerald-200 bg-white px-6 py-2.5 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            {t('عرض المزيد')}
          </button>
        </div>
      )}
      {recent.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-bold text-ocean-400">{t('شوهد مؤخرًا')}</p>
          <div className="flex flex-wrap gap-2">
            {recent.map((item) => (
              <Link
                key={item.slug}
                href={localizePath(getProductHref(item), locale)}
                className="rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-ocean-600 transition-colors hover:bg-emerald-50"
              >
                {getLocalizedProductText(item, locale).name}
              </Link>
            ))}
          </div>
        </div>
      )}
      {shipping && (
        <p className="mt-4 text-xs text-ocean-400">
          {t('الشحن')}: {(shipping.my / 100).toLocaleString()} {t('ر.م')} {t('داخل ماليزيا')} ·{' '}
          {(shipping.intl / 100).toLocaleString()} {t('ر.م')} {t('دوليًا')} · {t('مجانًا فوق')}{' '}
          {(shipping.freeOver / 100).toLocaleString()} {t('ر.م')}
        </p>
      )}
    </>
  );
}
