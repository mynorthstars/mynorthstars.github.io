'use client';

import { CalendarDays, MessageCircle } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';
import { depositAmount, quote } from '@northstars/travel-core';

import { productById, whatsappHref } from '@/catalogue';

import { displayPrice, useCurrency } from '../currency-context';
import { useTravelSearch } from '../search-context';

const DEPOSIT_RATE = 0.2;

/**
 * Booking anchor with the live pricing summary (travel-core).
 * The wizard UI is migrated in Phase 4.6; the selected package and date are
 * already kept in the URL for it.
 */
export function BookingNotice({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const { query, selectedPackageId } = useTravelSearch();
  const { currency } = useCurrency();

  const product = selectedPackageId ? productById(selectedPackageId) : undefined;
  const date = query?.date ?? '';
  const isService = product?.kind === 'service';
  const quoteResult =
    product && product.myr !== null ? quote({ base: product.myr, date, isService }) : null;

  const basePrice = product?.myr != null ? displayPrice(product.myr, currency) : null;
  const totalPrice = quoteResult ? displayPrice(quoteResult.total, currency) : null;
  const depositPrice = quoteResult
    ? displayPrice(depositAmount(quoteResult.total, DEPOSIT_RATE), currency)
    : null;

  const message = product
    ? t('أرغب بالاستفسار عن:') + ' ' + t(product.title) + (date ? ' · ' + date : '')
    : t('مرحبًا، أرغب بالاستفسار عن رحلة.');

  return (
    <section id="book" className="scroll-mt-24 bg-ocean-800 py-16">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold text-white">{t('احجز الآن')}</h2>

        {product ? (
          <div className="mx-auto mt-6 max-w-md rounded-2xl bg-white/5 p-5 text-start text-sm text-sand-100/80">
            <p className="font-display text-base font-bold text-white">{t(product.title)}</p>
            {date ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {t('تاريخ السفر')}: {date}
              </p>
            ) : null}

            {quoteResult && basePrice && totalPrice && depositPrice ? (
              <dl className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between gap-4">
                  <dt>{t('السعر الأساسي')}</dt>
                  <dd>
                    {basePrice.amount} {t(basePrice.label)}
                  </dd>
                </div>
                {quoteResult.season ? (
                  <div className="flex items-center justify-between gap-4 text-gold-300">
                    <dt>
                      {t(quoteResult.season.label)} (+
                      {Math.round((quoteResult.season.multiplier - 1) * 100)}%)
                    </dt>
                    <dd>
                      {totalPrice.amount} {t(totalPrice.label)}
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-1.5 font-bold text-white">
                  <dt>{t('الإجمالي التقديري')}</dt>
                  <dd>
                    {totalPrice.amount} {t(totalPrice.label)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt>{t('دفعة الحجز')} (20%)</dt>
                  <dd>
                    {depositPrice.amount} {t(depositPrice.label)}
                  </dd>
                </div>
              </dl>
            ) : null}

            {currency !== 'MYR' ? (
              <p className="mt-2 text-[11px] text-sand-100/60">
                {t(
                  'الدفع النهائي عبر Stripe يتم بالرنغت الماليزي (MYR) — الأسعار المعروضة تقديرية.'
                )}
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-sand-100/70">
          {t(
            'يُنتقل معالج الحجز إلى المنصة الجديدة في المرحلة الأخيرة، مع الحفاظ على كل قواعده الحالية.'
          )}
        </p>
        <a
          href={whatsappHref(message)}
          target="_blank"
          rel="noopener"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t('تواصلوا معنا عبر واتساب')}
        </a>
      </div>
    </section>
  );
}
