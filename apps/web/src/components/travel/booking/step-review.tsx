'use client';

import { useLanguage } from '@northstars/i18n/react';
import { localizePath } from '@northstars/i18n';

import { ADDONS } from '@/booking/types';
import type { UseBooking } from '@/booking/use-booking';
import { BANK_DETAILS, paymentContext, quoteFor, summaryRows } from '@/booking/wizard';

export function StepReview({ booking }: { booking: UseBooking }) {
  const { t, locale } = useLanguage();
  const { state, product, formatMoney } = booking;
  const rows = summaryRows(state, product, { t, formatMoney });
  const payment = paymentContext(state, product);
  const quoted = quoteFor(state, product);
  const depositPct = Math.round(payment.scheme.depositRate * 100);

  const radio = 'accent-emerald-600';

  return (
    <fieldset>
      <legend className="sr-only">{t('مراجعة الطلب')}</legend>

      <div
        data-testid="wizard-summary"
        className="divide-y divide-emerald-50 rounded-xl border border-emerald-100 text-sm"
      >
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4 px-4 py-3">
            <span className="shrink-0 text-ocean-400">{t(row.label)}</span>
            <span
              dir="auto"
              className={[
                'text-end',
                row.emphasis === 'strong' ? 'font-display font-black text-emerald-600' : '',
                row.emphasis === 'season' ? 'font-bold text-gold-600' : 'text-ocean-700 font-bold'
              ].join(' ')}
            >
              {row.value ?? (row.amount !== undefined ? formatMoney(row.amount) : '')}
              {row.suffix ? ' ' + row.suffix : ''}
            </span>
          </div>
        ))}

        <div className="bg-sand-50 px-4 py-4">
          <p className="mb-2 font-bold text-ocean-700">{t('خطة الدفع')}</p>
          <div className="flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="payMode"
                value="full"
                checked={state.payMode === 'full'}
                onChange={() => booking.set('payMode', 'full')}
                className={radio}
              />
              {t('دفع كامل المبلغ')} ({formatMoney(payment.total)})
            </label>
            {payment.deposit >= 1 ? (
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="payMode"
                  value="deposit"
                  checked={state.payMode === 'deposit'}
                  onChange={() => booking.set('payMode', 'deposit')}
                  className={radio}
                />
                {t('دفعة حجز')} {depositPct}% ({formatMoney(payment.deposit)})
              </label>
            ) : null}
            {payment.canInstallments ? (
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="payMode"
                  value="installments"
                  checked={state.payMode === 'installments'}
                  onChange={() => booking.set('payMode', 'installments')}
                  className={radio}
                />
                {t('تقسيط')} ({payment.scheme.installmentMonths} {t('دفعات')})
              </label>
            ) : null}
          </div>

          <p className="mt-4 mb-2 font-bold text-ocean-700">{t('قناة الدفع')}</p>
          <div className="flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap">
            {(
              [
                ['online', 'الدفع الإلكتروني الآن'],
                ['transfer', 'التحويل البنكي'],
                ['call', 'حجز هاتفي أو زيارة المكتب']
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="payChannel"
                  value={value}
                  checked={state.payChannel === value}
                  onChange={() => booking.set('payChannel', value)}
                  className={radio}
                />
                {t(label)}
              </label>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-ocean-500">
            <span className="font-bold text-ocean-700">{t('وسائل الدفع:')}</span>
            {['Visa', 'Mastercard', 'AMEX', 'GrabPay', 'Alipay', 'FPX', 'Maybank'].map((method) => (
              <span
                key={method}
                className="rounded-md border border-emerald-100 px-2 py-0.5 font-bold"
              >
                {method}
              </span>
            ))}
          </div>

          <p className="mt-2 text-[11px] text-ocean-400">
            {state.payMode === 'installments'
              ? t('التقسيط يتم عبر فواتير Stripe يرسلها لكم الفريق بعد تأكيد الطلب.')
              : state.payChannel === 'online'
                ? t('الدفع الآمن عبر Stripe — بطاقة ائتمانية أو FPX.')
                : state.payChannel === 'transfer'
                  ? t('سيتواصل معكم الفريق بتفاصيل التحويل البنكي.')
                  : t('اتصلوا بنا على +60 11-5782 9925 وسنسعد بخدمتكم هاتفيًا.')}
          </p>
          {quoted.season ? (
            <p className="mt-1 text-[11px] text-ocean-400">
              {t('موسم مرتفع: يتم تأكيد السعر النهائي عبر واتساب للدفع الإلكتروني.')}
            </p>
          ) : null}
          {booking.currency !== 'MYR' ? (
            <p className="mt-1 text-[11px] text-ocean-400">
              {t('الدفع النهائي عبر Stripe يتم بالرنغت الماليزي (MYR) — الأسعار المعروضة تقديرية.')}
            </p>
          ) : null}
        </div>

        {state.payChannel === 'transfer' ? (
          <div className="bg-sand-50 px-4 py-4 text-sm">
            <p className="mb-2 font-bold text-ocean-700">{t('التحويل البنكي')}</p>
            <p>
              {BANK_DETAILS.bankName} · {BANK_DETAILS.accountName}
            </p>
            <p dir="ltr" className="font-bold">
              {BANK_DETAILS.accountNumber}
            </p>
          </div>
        ) : null}

        <div className="bg-sand-50 px-4 py-4">
          <p className="mb-3 font-bold text-ocean-700">{t('خدمات إضافية')}</p>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            {ADDONS.map((addon) => (
              <label
                key={addon.id}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-100 p-3 transition-colors hover:bg-emerald-50"
              >
                <input
                  type="checkbox"
                  name={'addon-' + addon.id}
                  checked={state.addons[addon.id]}
                  onChange={() => booking.toggleAddonSelection(addon.id)}
                  className="mt-1 shrink-0 accent-emerald-600"
                />
                <span className="flex-1">
                  <span className="block font-bold text-ocean-700">{t(addon.label)}</span>
                  <span className="block text-[11px] text-ocean-400">{t(addon.note)}</span>
                  <span className="mt-1 block font-bold text-emerald-600">
                    {formatMoney(addon.price)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <label className="mt-5 flex items-start gap-2.5 text-sm text-ocean-600">
        <input
          id="wizConsent"
          type="checkbox"
          checked={state.consent}
          onChange={(event) => booking.set('consent', event.target.checked)}
          className="mt-1 accent-emerald-600"
        />
        <span>
          {t('أوافق على')}{' '}
          <a href={localizePath('/terms/', locale)} className="text-emerald-600 underline">
            {t('الشروط والأحكام')}
          </a>{' '}
          {t('و')}{' '}
          <a href={localizePath('/privacy/', locale)} className="text-emerald-600 underline">
            {t('سياسة الخصوصية')}
          </a>
          .
        </span>
      </label>
      <label className="mt-3 flex items-start gap-2.5 text-sm text-ocean-600">
        <input
          id="wizMarketing"
          type="checkbox"
          checked={state.marketing}
          onChange={(event) => booking.set('marketing', event.target.checked)}
          className="mt-1 accent-emerald-600"
        />
        <span>{t('أوافق على تلقي العروض والتحديثات عبر واتساب والبريد الإلكتروني')}</span>
      </label>
    </fieldset>
  );
}
