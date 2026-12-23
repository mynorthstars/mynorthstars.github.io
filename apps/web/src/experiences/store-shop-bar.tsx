'use client';

import { Search, SlidersHorizontal, X } from 'lucide-react';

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
  onChange,
  onClear
}: {
  locale: Locale;
  filters: ShopFilters;
  facets: Array<{ key: string; count: number }>;
  tagFacets: Array<{ key: string; count: number }>;
  total: number | null;
  onChange: (patch: Partial<ShopFilters>) => void;
  onClear: () => void;
}) {
  const t = (source: string) => translate(source, locale);
  const hasFilters =
    Boolean(filters.q || filters.category || filters.tag || filters.sort || filters.inStock) ||
    filters.freeShipping ||
    filters.minRating > 0;

  return (
    <div className="mb-5 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ocean-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => onChange({ q: e.target.value })}
            placeholder={t('ابحث عن منتج...')}
            aria-label={t('ابحث عن منتج...')}
            className="w-full rounded-xl border border-emerald-200 bg-white py-2.5 pe-4 ps-10 text-sm focus:border-emerald-400 focus:outline-none"
          />
        </div>
        <label className="flex items-center gap-2 text-xs font-bold text-ocean-500">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{t('الترتيب')}</span>
          <select
            value={filters.sort}
            onChange={(e) => onChange({ sort: e.target.value })}
            aria-label={t('الترتيب')}
            className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm font-bold text-ocean-700"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onChange({ category: '' })}
          aria-pressed={!filters.category}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
            !filters.category
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-emerald-200 bg-white text-ocean-600 hover:bg-emerald-50'
          }`}
        >
          {t('الكل')}
        </button>
        {facets.map((facet) => (
          <button
            key={facet.key}
            type="button"
            onClick={() => onChange({ category: facet.key })}
            aria-pressed={filters.category === facet.key}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              filters.category === facet.key
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-emerald-200 bg-white text-ocean-600 hover:bg-emerald-50'
            }`}
          >
            {facet.key} ({facet.count})
          </button>
        ))}
        <label className="ms-1 flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-ocean-600">
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => onChange({ inStock: e.target.checked })}
            className="h-3.5 w-3.5 accent-emerald-600"
          />
          {t('المتوفر فقط')}
        </label>
        <label className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-ocean-600">
          <input
            type="checkbox"
            checked={filters.freeShipping}
            onChange={(e) => onChange({ freeShipping: e.target.checked })}
            className="h-3.5 w-3.5 accent-emerald-600"
          />
          {t('شحن مجاني')}
        </label>
        <label className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-ocean-600">
          <input
            type="checkbox"
            checked={filters.minRating >= 4}
            onChange={(e) => onChange({ minRating: e.target.checked ? 4 : 0 })}
            className="h-3.5 w-3.5 accent-emerald-600"
          />
          {t('٤ نجوم وأكثر')}
        </label>
        {hasFilters && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:underline"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" /> {t('مسح الفلاتر')}
          </button>
        )}
      </div>

      {tagFacets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {tagFacets.map((facet) => (
            <button
              key={facet.key}
              type="button"
              onClick={() => onChange({ tag: filters.tag === facet.key ? '' : facet.key })}
              aria-pressed={filters.tag === facet.key}
              className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                filters.tag === facet.key
                  ? 'border-gold-400 bg-gold-400 text-ocean-900'
                  : 'border-emerald-200 bg-white text-ocean-500 hover:bg-emerald-50'
              }`}
            >
              #{facet.key} ({facet.count})
            </button>
          ))}
        </div>
      )}

      {total !== null && (
        <p className="text-xs text-ocean-400" aria-live="polite">
          <span dir="ltr">{total}</span> {t('نتيجة')}
        </p>
      )}
    </div>
  );
}
