'use client';

import {
  ChevronDown,
  Heart,
  Package,
  Search,
  SlidersHorizontal,
  Star,
  Tag,
  Truck,
  X
} from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

export interface ShopFilters {
  q: string;
  category: string;
  tag: string;
  freeShipping: boolean;
  sort: string;
  inStock: boolean;
  minRating: number;
}

export const EMPTY_SHOP_FILTERS: ShopFilters = {
  q: '',
  category: '',
  tag: '',
  freeShipping: false,
  sort: '',
  inStock: false,
  minRating: 0
};

const SORT_OPTIONS = [
  { value: '', label: 'الافتراضي' },
  { value: 'price_asc', label: 'السعر: من الأقل للأعلى' },
  { value: 'price_desc', label: 'السعر: من الأعلى للأقل' },
  { value: 'rating', label: 'الأعلى تقييمًا' },
  { value: 'newest', label: 'الأحدث' },
  { value: 'name', label: 'الاسم' }
];

const TAB_BASE =
  'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2';
const TAB_ACTIVE = 'bg-ocean-900 text-white shadow-[0_10px_20px_-12px_rgba(13,18,48,0.8)]';
const TAB_IDLE = 'text-ocean-600 hover:bg-white hover:text-ocean-900';

const TOGGLE_CLASS =
  'inline-flex h-10 cursor-pointer select-none items-center gap-2 rounded-xl border border-line-soft bg-white px-3.5 text-[13px] font-bold text-ocean-700 shadow-[0_1px_2px_rgba(13,18,48,0.04)] transition-all peer-checked:border-emerald-600 peer-checked:bg-emerald-600 peer-checked:text-white peer-checked:shadow-[0_10px_20px_-12px_rgba(20,106,142,0.9)] peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 peer-focus-visible:ring-offset-2 peer-checked:[&_.chip-icon]:text-white';

/**
 * Search, category, sort and availability controls above the store grid.
 * The grid owns the state and the fetching; the URL mirrors it for sharing.
 */
export function StoreShopBar({
  locale,
  filters,
  facets,
  tagFacets,
  total,
  savedOnly,
  savedCount,
  onChange,
  onToggleSaved,
  onClear
}: {
  locale: Locale;
  filters: ShopFilters;
  facets: Array<{ key: string; count: number }>;
  tagFacets: Array<{ key: string; count: number }>;
  total: number | null;
  savedOnly: boolean;
  savedCount: number;
  onChange: (patch: Partial<ShopFilters>) => void;
  onToggleSaved: () => void;
  onClear: () => void;
}) {
  const t = (source: string) => translate(source, locale);
  const hasFilters =
    Boolean(filters.q || filters.category || filters.tag || filters.sort || filters.inStock) ||
    filters.freeShipping ||
    filters.minRating > 0;

  return (
    <div className="border-b border-line-soft bg-white">
      {/* Search band */}
      <div className="relative overflow-hidden bg-gradient-to-br from-ocean-900 via-ocean-800 to-emerald-800 px-5 py-5 sm:px-7 sm:py-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
            backgroundSize: '36px 36px'
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -end-16 -top-24 h-56 w-56 rounded-full bg-gold-400/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 start-1/3 h-56 w-56 rounded-full bg-emerald-400/25 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute start-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-emerald-600"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.q}
              onChange={(e) => onChange({ q: e.target.value })}
              placeholder={t('ابحث عن منتج...')}
              aria-label={t('ابحث عن منتج...')}
              className="h-14 w-full rounded-2xl border border-white/70 bg-white pe-4 ps-11 text-base font-semibold text-ocean-900 shadow-[0_18px_35px_-20px_rgba(0,0,0,0.55)] transition-colors placeholder:font-medium placeholder:text-ocean-500 focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-400/30"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleSaved}
              aria-pressed={savedOnly}
              data-testid="wishlist-toggle"
              className={`inline-flex h-14 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border px-4 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ocean-900 xl:flex-none ${
                savedOnly
                  ? 'border-red-300/40 bg-red-500 text-white shadow-[0_16px_30px_-18px_rgba(239,68,68,0.9)]'
                  : 'border-white/15 bg-white/10 text-white backdrop-blur hover:border-white/25 hover:bg-white/15'
              }`}
            >
              <Heart className={`h-4 w-4 ${savedOnly ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{t('المفضلة')}</span>
              <span
                className={`inline-flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-xs font-black ${
                  savedOnly ? 'bg-white/20 text-white' : 'bg-gold-400 text-ocean-900'
                }`}
                dir="ltr"
              >
                {savedCount}
              </span>
            </button>

            <label className="relative block shrink-0">
              <span className="sr-only">{t('الترتيب')}</span>
              <SlidersHorizontal
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
                aria-hidden="true"
              />
              <select
                value={filters.sort}
                onChange={(e) => onChange({ sort: e.target.value })}
                aria-label={t('الترتيب')}
                className="h-14 w-full cursor-pointer appearance-none rounded-2xl border border-white/70 bg-white ps-10 pe-10 text-sm font-bold text-ocean-900 shadow-[0_18px_35px_-20px_rgba(0,0,0,0.55)] transition-colors hover:bg-sand-50 focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-400/30"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ocean-500"
                aria-hidden="true"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Browse and filter area */}
      <div className="px-5 pb-5 pt-5 sm:px-7 sm:pb-6">
        {/* Category rail */}
        <div className="rounded-2xl bg-sand-100/80 p-1.5 ring-1 ring-sand-200/70">
          <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => onChange({ category: '' })}
              aria-pressed={!filters.category}
              className={`${TAB_BASE} ${!filters.category ? TAB_ACTIVE : TAB_IDLE}`}
            >
              {t('الكل')}
            </button>
            {facets.map((facet) => {
              const active = filters.category === facet.key;
              return (
                <button
                  key={facet.key}
                  type="button"
                  onClick={() => onChange({ category: facet.key })}
                  aria-pressed={active}
                  aria-label={`${facet.key} (${facet.count})`}
                  className={`${TAB_BASE} ${active ? TAB_ACTIVE : TAB_IDLE}`}
                >
                  {facet.key}{' '}
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[11px] font-black leading-none ${
                      active
                        ? 'bg-gold-400 text-ocean-900'
                        : 'bg-white text-ocean-500 ring-1 ring-sand-200/80'
                    }`}
                  >
                    {facet.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-line-soft pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 inline-flex items-center gap-1.5 text-xs font-black text-ocean-700">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              {t('الفلاتر')}
            </span>
            <label className="group relative inline-flex">
              <input
                type="checkbox"
                checked={filters.inStock}
                onChange={(e) => onChange({ inStock: e.target.checked })}
                className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              />
              <span className={TOGGLE_CLASS}>
                <Package
                  className="chip-icon h-4 w-4 shrink-0 text-emerald-600 transition-colors"
                  aria-hidden="true"
                />
                {t('المتوفر فقط')}
              </span>
            </label>
            <label className="group relative inline-flex">
              <input
                type="checkbox"
                checked={filters.freeShipping}
                onChange={(e) => onChange({ freeShipping: e.target.checked })}
                className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              />
              <span className={TOGGLE_CLASS}>
                <Truck
                  className="chip-icon h-4 w-4 shrink-0 text-emerald-600 transition-colors"
                  aria-hidden="true"
                />
                {t('شحن مجاني')}
              </span>
            </label>
            <label className="group relative inline-flex">
              <input
                type="checkbox"
                checked={filters.minRating >= 4}
                onChange={(e) => onChange({ minRating: e.target.checked ? 4 : 0 })}
                className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              />
              <span className={TOGGLE_CLASS}>
                <Star
                  className="chip-icon h-4 w-4 shrink-0 fill-current text-emerald-600 transition-colors"
                  aria-hidden="true"
                />
                {t('٤ نجوم وأكثر')}
              </span>
            </label>
          </div>

          {tagFacets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
              <span className="me-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-sand-100 text-ocean-500">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              {tagFacets.map((facet) => {
                const active = filters.tag === facet.key;
                return (
                  <button
                    key={facet.key}
                    type="button"
                    onClick={() => onChange({ tag: active ? '' : facet.key })}
                    aria-pressed={active}
                    className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                      active
                        ? 'border-gold-400 bg-gold-400 text-ocean-900 shadow-sm'
                        : 'border-line-soft bg-white text-ocean-600 hover:border-gold-500 hover:bg-gold-50 hover:text-ocean-800'
                    }`}
                  >
                    #{facet.key}
                    <span className={active ? 'text-ocean-900/60' : 'text-ocean-500'}>
                      ({facet.count})
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-4">
          {total !== null ? (
            <p
              className="flex items-center gap-2 text-sm font-medium text-ocean-500"
              aria-live="polite"
            >
              <span
                className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-ocean-900 px-2 font-display text-xs font-black text-white shadow-sm"
                dir="ltr"
              >
                {total}
              </span>
              <span>{t('نتيجة')}</span>
            </p>
          ) : (
            <span />
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-bold text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" /> {t('مسح الفلاتر')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
