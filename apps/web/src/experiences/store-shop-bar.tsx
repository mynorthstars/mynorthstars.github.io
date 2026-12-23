'use client';

import { Check, ChevronDown, Heart, Search, SlidersHorizontal, X } from 'lucide-react';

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

const CHIP_BASE =
  'inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2';
const CHIP_ACTIVE =
  'border-ocean-800 bg-ocean-800 text-white shadow-[0_10px_20px_-12px_rgba(13,18,48,0.8)]';
const CHIP_IDLE =
  'border-sand-200 bg-white text-ocean-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700';

const TOGGLE_CLASS =
  'inline-flex cursor-pointer select-none items-center gap-2 rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-[13px] font-bold text-ocean-600 transition-all hover:border-emerald-200 hover:bg-emerald-50 peer-checked:border-emerald-600 peer-checked:bg-emerald-50 peer-checked:text-emerald-900 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 peer-focus-visible:ring-offset-2 peer-checked:[&_.chip-tick]:border-emerald-600 peer-checked:[&_.chip-tick]:bg-emerald-600 peer-checked:[&_.chip-tick]:text-white';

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
    <div className="border-b border-sand-100 bg-white px-5 py-5 sm:px-7 sm:py-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ocean-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
            placeholder={t('ابحث عن منتج...')}
            aria-label={t('ابحث عن منتج...')}
            className="h-12 w-full rounded-2xl border border-sand-200 bg-sand-50/70 pe-4 ps-11 text-[15px] font-medium text-ocean-800 transition-colors placeholder:text-ocean-400/80 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100/70"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleSaved}
            aria-pressed={savedOnly}
            data-testid="wishlist-toggle"
            className={`inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border px-4 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 lg:flex-none ${
              savedOnly
                ? 'border-red-200 bg-red-50 text-red-600'
                : 'border-sand-200 bg-white text-ocean-600 hover:border-red-200 hover:bg-red-50/60 hover:text-red-600'
            }`}
          >
            <Heart className={`h-4 w-4 ${savedOnly ? 'fill-current' : ''}`} aria-hidden="true" />
            <span>{t('المفضلة')}</span>
            <span
              className={`inline-flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-xs font-black ${
                savedOnly ? 'bg-red-100 text-red-600' : 'bg-sand-100 text-ocean-600'
              }`}
              dir="ltr"
            >
              {savedCount}
            </span>
          </button>

          <label className="relative block shrink-0">
            <span className="sr-only">{t('الترتيب')}</span>
            <SlidersHorizontal
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ocean-400"
              aria-hidden="true"
            />
            <select
              value={filters.sort}
              onChange={(e) => onChange({ sort: e.target.value })}
              aria-label={t('الترتيب')}
              className="h-12 w-full cursor-pointer appearance-none rounded-2xl border border-sand-200 bg-white ps-10 pe-10 text-sm font-bold text-ocean-700 transition-colors hover:border-emerald-200 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-100/70"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ocean-400"
              aria-hidden="true"
            />
          </label>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => onChange({ category: '' })}
            aria-pressed={!filters.category}
            className={`${CHIP_BASE} ${!filters.category ? CHIP_ACTIVE : CHIP_IDLE}`}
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
                className={`${CHIP_BASE} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
              >
                {facet.key}{' '}
                <span
                  className={
                    active ? 'font-semibold text-white/70' : 'font-semibold text-ocean-400'
                  }
                >
                  ({facet.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="group relative inline-flex">
            <input
              type="checkbox"
              checked={filters.inStock}
              onChange={(e) => onChange({ inStock: e.target.checked })}
              className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            />
            <span className={TOGGLE_CLASS}>
              <span className="chip-tick flex h-4 w-4 shrink-0 items-center justify-center rounded-md border border-ocean-200 bg-white text-transparent transition-colors">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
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
              <span className="chip-tick flex h-4 w-4 shrink-0 items-center justify-center rounded-md border border-ocean-200 bg-white text-transparent transition-colors">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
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
              <span className="chip-tick flex h-4 w-4 shrink-0 items-center justify-center rounded-md border border-ocean-200 bg-white text-transparent transition-colors">
                <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
              {t('٤ نجوم وأكثر')}
            </span>
          </label>
        </div>
      </div>

      {tagFacets.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {tagFacets.map((facet) => {
            const active = filters.tag === facet.key;
            return (
              <button
                key={facet.key}
                type="button"
                onClick={() => onChange({ tag: active ? '' : facet.key })}
                aria-pressed={active}
                className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 ${
                  active
                    ? 'border-gold-400 bg-gold-400 text-ocean-900'
                    : 'border-sand-200 bg-sand-50/60 text-ocean-500 hover:border-gold-300 hover:bg-gold-50 hover:text-ocean-700'
                }`}
              >
                #{facet.key}
                <span className={active ? 'text-ocean-900/60' : 'text-ocean-400'}>
                  ({facet.count})
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-3 border-t border-sand-100 pt-4">
        {total !== null ? (
          <p className="text-sm font-medium text-ocean-500" aria-live="polite">
            <span className="font-black text-ocean-900" dir="ltr">
              {total}
            </span>{' '}
            {t('نتيجة')}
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
  );
}
