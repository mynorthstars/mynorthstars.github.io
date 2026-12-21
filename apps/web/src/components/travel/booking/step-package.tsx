'use client';

import { useLanguage } from '@northstars/i18n/react';

import { BOOKABLE_PRODUCTS, COUNTRIES, packagesByCountry } from '@/catalogue';
import type { UseBooking } from '@/booking/use-booking';
import { quoteFor } from '@/booking/wizard';

export function StepPackage({ booking }: { booking: UseBooking }) {
  const { t } = useLanguage();
  const { state, product, formatMoney } = booking;
  const quoted = quoteFor(state, product);

  const grouped = COUNTRIES.map((country) => ({
    label: country.label,
    products: packagesByCountry(country.key)
  }));

  return (
    <fieldset>
      <legend className="sr-only">{t('اختيار الباقة')}</legend>

      <label htmlFor="wizPackage" className="mb-2 block text-sm font-bold text-ocean-700">
        {t('اختر الباقة')}
      </label>
      <select
        id="wizPackage"
        value={state.packageId}
        onChange={(event) => booking.set('packageId', event.target.value)}
        className="w-full rounded-xl border border-emerald-100 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
      >
        {grouped.map((group) => (
          <optgroup key={group.label} label={t(group.label)}>
            {group.products.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {t(entry.title)} – {entry.myr} {t('ر.م')}
              </option>
            ))}
          </optgroup>
        ))}
        <optgroup label={t('خدمات إضافية')}>
          {BOOKABLE_PRODUCTS.filter((entry) => entry.kind === 'service').map((entry) => (
            <option key={entry.id} value={entry.id}>
              {t(entry.title)}
              {entry.myr !== null ? ' – ' + entry.myr + ' ' + t('ر.م') : ''}
            </option>
          ))}
        </optgroup>
      </select>

      <div className="mt-4 grid gap-2 sm:grid-cols-2" data-testid="wizard-package-cards">
        {BOOKABLE_PRODUCTS.map((entry) => {
          const selected = entry.id === state.packageId;
          return (
            <button
              key={entry.id}
              type="button"
              aria-pressed={selected}
              onClick={() => booking.set('packageId', entry.id)}
              className={[
                'rounded-xl border px-4 py-3 text-start text-sm transition-colors',
                selected
                  ? 'border-emerald-500 bg-emerald-50'
                  : 'border-emerald-100 hover:border-emerald-300'
              ].join(' ')}
            >
              <span className="block font-display font-bold text-ocean-700">
                {entry.kind === 'package'
                  ? t(COUNTRIES.find((c) => c.key === entry.country)?.label ?? '') + ' · '
                  : ''}
                {t(entry.title)}
              </span>
              <span className="mt-1 flex items-center justify-between gap-2 text-xs text-ocean-400">
                <span>{entry.kind === 'package' ? t(entry.cities) : t(entry.subtitle ?? '')}</span>
                <span className="shrink-0 font-bold text-emerald-600">
                  {entry.myr !== null ? formatMoney(entry.myr) : t('حسب الطلب')}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        data-testid="wizard-package-info"
        className="mt-4 rounded-xl border border-emerald-50 bg-sand-100 p-4 text-sm leading-relaxed text-ocean-600"
      >
        {product ? (
          <>
            <strong className="block text-ocean-700">
              {product.kind === 'package'
                ? t(COUNTRIES.find((c) => c.key === product.country)?.label ?? '') + ' · '
                : ''}
              {t(product.title)}
            </strong>
            <span>
              {product.kind === 'package' ? t(product.cities) : t(product.subtitle ?? '')}
            </span>
            <span className="mt-1 flex items-center gap-2 font-display font-black text-emerald-600">
              {formatMoney(quoted.total)}
              {quoted.season ? (
                <span className="text-[11px] font-bold text-gold-600">
                  {t(quoted.season.label)}
                </span>
              ) : null}
            </span>
          </>
        ) : (
          t('اختر باقة لعرض تفاصيلها.')
        )}
      </div>
    </fieldset>
  );
}
