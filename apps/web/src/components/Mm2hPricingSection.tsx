'use client';

import {
  MM2H_ADD_ONS,
  MM2H_CONSULTATION,
  MM2H_PACKAGES,
  type Mm2hPackage,
} from '@/data/mm2hPackages';

import { translate, type Locale } from '@northstars/i18n';

interface Mm2hPricingSectionProps {
  locale?: Locale;
  onSelectPackage?: (pkg: Mm2hPackage | 'consultation') => void;
}

function formatRm(amount: number): string {
  return `RM ${amount.toLocaleString('en-MY')}`;
}

export default function Mm2hPricingSection({
  locale = 'ar',
  onSelectPackage,
}: Mm2hPricingSectionProps) {
  const t = (source: string) => translate(source, locale);

  const title = (pkg: Mm2hPackage) =>
    locale === 'ms' ? (pkg.name_ms || pkg.name) : pkg.name;
  const summary = (pkg: Mm2hPackage) =>
    locale === 'ms' ? (pkg.summary_ms || pkg.summary) : pkg.summary;

  return (
    <section
      id="mm2h-pricing"
      aria-labelledby="mm2h-pricing-heading"
      className="mx-auto max-w-6xl px-4 py-12 text-slate-900"
    >
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
          {t('ماليزيا بيتك الثاني (MM2H)')}
        </p>
        <h2
          id="mm2h-pricing-heading"
          className="mt-1 text-3xl font-bold tracking-tight"
        >
          {t('الباقة والاستشارات')}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {t(
            'أسعار المتقدم الرئيسي متوافقة مع إرشادات وزارة السياحة والفنون والثقافة (MOTAC). تُقدم الطلبات عبر مرخص MM2H من MOTAC.'
          )}
        </p>
      </div>

      <div className="mb-10 rounded-xl border border-emerald-200 bg-emerald-50/60 p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div className="max-w-2xl">
          <h3 className="text-lg font-semibold text-slate-900">
            1. {t('الاستشارة الأولية للتأهل')} &mdash;{' '}
            {formatRm(MM2H_CONSULTATION.feeRm)} ({MM2H_CONSULTATION.duration})
          </h3>
          <p className="mt-1.5 text-sm text-slate-700">
            {MM2H_CONSULTATION.summary}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-800">
            {MM2H_CONSULTATION.creditPolicy}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectPackage?.('consultation')}
          className="mt-4 shrink-0 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 sm:mt-0"
        >
          {t('احجز مكالمة مدتها ٣٠ دقيقة')}
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {MM2H_PACKAGES.map((pkg) => {
          return (
            <article
              key={pkg.id}
              className={`flex flex-col rounded-xl border p-6 ${
                pkg.highlighted
                  ? 'border-emerald-600 bg-white shadow-md'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {pkg.passLength}
              </p>
              <h3 className="mt-1 text-xl font-bold text-slate-900">
                {title(pkg)}
              </h3>
              <p className="mt-3 text-2xl font-bold text-emerald-700">
                {formatRm(pkg.serviceFeeRm)}
              </p>
              <p className="text-xs text-slate-500">
                {t('رسم خدمة المتقدم الرئيسي')}
              </p>

              <p className="mt-3 text-sm text-slate-600">{summary(pkg)}</p>

              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                {pkg.includes.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-emerald-700">
                      &#10003;
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                {t('رسوم المشاركة الحكومية (منفصلة):')}
                <strong className="text-slate-900">
                  {formatRm(pkg.govParticipationFeeRm)}
                </strong>
              </div>

              <button
                type="button"
                onClick={() => onSelectPackage?.(pkg)}
                className="mt-4 w-full rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                {t('اختر')} {title(pkg)}
              </button>
            </article>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-slate-500">
        {t(
          'تحدد العروض الخطية ما إذا كانت ضريبة المبيعات والخدمات بنسبة 8% ورسوم معالجة الحكومة البالغة ٥,٠٠٠ رينغيت للمتقدم الرئيسي مدرجة أم لا.'
        )}
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-lg font-semibold text-slate-900">
            {t('الأشخاص المعالين والملحقات الاختيارية')}
          </h3>
          <dl className="mt-4 space-y-3 text-sm">
            {MM2H_ADD_ONS.map((addon) => (
              <div
                key={addon.id}
                className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="font-semibold text-slate-900">
                    {addon.title}
                  </dt>
                  <dd className="shrink-0 font-medium text-emerald-700">
                    {addon.priceLabel}
                  </dd>
                </div>
                <p className="mt-1 text-xs text-slate-600">{addon.detail}</p>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
          <h3 className="text-lg font-semibold text-slate-900">
            {t('جدول الدفع وقواعد رأس المال')}
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
            <li>
              <strong>{t('تقسيم المراحل:')}</strong> {t(
                '٢٠٪ عند تقديم الطلب و ٨٠٪ بعد الموافقة المشروطة، قبل التصديق النهائي على التأشيرة.'
              )}
            </li>
            <li>
              <strong>{t('محفوظ باسمك:')}</strong> {t(
                'الوديعة الثابتة بالدولار الأمريكي وشراء المنزل الإلزامي في ماليزيا يظلان باسمك ولا يُدفعان أبدًا كرسوم للشركة.'
              )}
            </li>
            <li>
              <strong>{t('ساواكر وساراواك:')}</strong> {t(
                'تدير كلتا ولايتي برنامجي سكن ثانٍ منفصلين مع عتبات ورسوم خاصة بهما.'
              )}
            </li>
          </ul>
          <a
            href="https://mm2h.gov.my"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-sm font-semibold text-emerald-700 underline hover:text-emerald-800"
          >
            {t('تحقق من الرسوم الرسمية على بوابة MM2H التابعة لـ MOTAC →')}
          </a>
        </div>
      </div>
    </section>
  );
}
