import {
  Briefcase,
  Landmark,
  Mail,
  Plane,
  Quote,
  ShoppingBag,
  Stethoscope,
  Wallet,
  type LucideIcon
} from 'lucide-react';
import Link from 'next/link';

import { BUSINESSES, BUSINESS_ORDER, GROUP_EMAIL, type BusinessKey } from '@northstars/branding';
import { localizePath, translate, type Locale } from '@northstars/i18n';

import { CorporateFooter } from '@/components/corporate/corporate-footer';

const BUSINESS_ICONS: Record<BusinessKey, LucideIcon> = {
  travel: Plane,
  medical: Stethoscope,
  ecommerce: ShoppingBag,
  ventures: Briefcase
};

const BUSINESS_SUMMARY: Record<BusinessKey, string> = {
  travel: 'السياحة والسفر: الباقات، المرشدون، الحجوزات والخدمات المرتبطة بالمسافر.',
  medical:
    'السياحة العلاجية: تنسيق كامل للعلاج في مستشفيات ماليزيا من التأشيرة والاستقبال إلى الإقامة والمتابعة.',
  ecommerce:
    'التجارة الإلكترونية: متجر اليافعي الإلكتروني، ومتجر التراث والحياة العربية، والمطعم والبقالة مع الشحن والتوصيل.',
  ventures: 'الاستثمار والمشاريع: شراكات الأعمال، تأسيس الشركات، الاستشارات والمطاعم.'
};

export function GroupExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <>
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-3 font-display text-sm font-bold text-gold-600">
            NorthStars by Alyafie Group
          </p>
          <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700 md:text-5xl">
            {t('نورث ستارز من مجموعة اليافعي')}
          </h1>
          <p className="mb-3 font-display text-sm font-black uppercase tracking-widest text-emerald-700">
            {locale === 'ar'
              ? t('نورث ستارز علامة تجارية معتمدة من مجموعة اليافعي')
              : 'NorthStars is an endorsed brand of Alyafie Group'}
          </p>
          <p className="leading-relaxed text-ocean-600">
            {t('نورث ستارز من مجموعة اليافعي — الشركة الأم المملوكة لـ')}{' '}
            <strong className="text-ocean-700">Yusof Nasir Al-Gharamah</strong>
            {t(
              '، الرئيس التنفيذي (CEO) للمجموعة، وتضم تحتها أربع شركات لكل منها مجالها وإيراداتها المستقلة.'
            )}
          </p>
        </div>

        {/* Mother company */}
        <div className="mb-4 rounded-2xl bg-ocean-700 p-8 text-center text-white">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-400/15">
            <Landmark className="h-7 w-7 text-gold-300" aria-hidden="true" />
          </div>
          <span className="mb-3 inline-block rounded-full bg-gold-400 px-3 py-0.5 font-display text-[11px] font-bold text-ocean-900">
            {t('الشركة الأم')}
          </span>
          <h2 className="mb-1 font-display text-2xl font-extrabold">NorthStars by Alyafie Group</h2>
          <p className="mb-2 text-sm text-sand-100/70">{t('المالكة لجميع الشركات التابعة')}</p>
          <p className="font-display font-bold text-gold-300">Yusof Nasir Al-Gharamah</p>
          <p className="text-xs text-sand-100/70">{t('المؤسس والرئيس التنفيذي (CEO)')}</p>
          <a
            href={`mailto:${GROUP_EMAIL}`}
            dir="ltr"
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-gold-300 transition-colors hover:text-gold-400"
          >
            <Mail className="h-4 w-4" aria-hidden="true" /> {GROUP_EMAIL}
          </a>
        </div>

        {/* Connector */}
        <div className="mx-auto h-10 w-px bg-emerald-200" aria-hidden="true" />

        {/* Subsidiaries */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUSINESS_ORDER.map((key) => {
            const brand = BUSINESSES[key];
            const Icon = BUSINESS_ICONS[key] ?? Landmark;
            return (
              <div
                key={key}
                className="flex flex-col rounded-2xl border border-line-soft bg-white p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:border-emerald-500 hover:shadow-lg"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50">
                  <Icon className="h-6 w-6 text-emerald-600" aria-hidden="true" />
                </div>
                <h3 className="mb-1 font-display text-lg font-bold text-ocean-700">{brand.name}</h3>
                <p className="mb-4 flex-1 text-sm leading-relaxed text-ocean-500">
                  {t(BUSINESS_SUMMARY[key])}
                </p>
                <Link
                  href={localizePath(brand.href, locale)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-100 hover:text-emerald-800"
                >
                  {t('الموقع')}
                </Link>
              </div>
            );
          })}
        </div>

        {/* CEO note */}
        <div className="mt-8 rounded-2xl border border-line-soft border-s-4 border-s-gold-400 bg-white p-7 md:p-8">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50">
              <Quote className="h-5 w-5 text-gold-600" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-bold text-ocean-700">
              {t('كلمة الرئيس التنفيذي')}
            </h2>
          </div>
          <p className="mb-3 leading-relaxed text-ocean-600">
            {t(
              'في NorthStars by Alyafie Group نبني أكثر من شركة — نبني ثقة. بدأنا بخدمة المسافر العربي في ماليزيا، وننمو اليوم في التجارة الإلكترونية والاستثمار، وكل شركة تحمل مسؤوليتها وإيراداتها الخاصة. هدفنا واحد: خدمة ترضيكم، ووضوح كامل في كل تعامل. يسعدنا أن نكون في خدمتكم في أي من شركاتنا.'
            )}
          </p>
          <div className="mt-5">
            <p className="font-display font-bold text-ocean-700">Yusof Nasir Al-Gharamah</p>
            <p className="text-xs text-ocean-500">
              {t('المؤسس والرئيس التنفيذي (CEO) – NorthStars by Alyafie Group')}
            </p>
          </div>
        </div>

        {/* Revenue separation */}
        <div className="mt-8 flex items-start gap-4 rounded-2xl border border-line-soft bg-white p-7">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-50">
            <Wallet className="h-5 w-5 text-gold-600" aria-hidden="true" />
          </div>
          <div>
            <h2 className="mb-2 font-display text-lg font-bold text-ocean-700">
              {t('إيرادات مستقلة لكل شركة')}
            </h2>
            <p className="text-sm leading-relaxed text-ocean-500">
              {t('كل شركة تعمل بميزانيتها وإيراداتها المستقلة: فريق')}{' '}
              <strong className="text-ocean-700">NorthStar Travel</strong>{' '}
              {t(
                'لا يعتمد على إيرادات التجارة الإلكترونية أو الاستثمار، والعكس صحيح. هذا يعكس الهيكل المالي لكل شركة بوضوح ويعطي كل فريق عمل مسؤولياته وأهدافه الخاصة.'
              )}
            </p>
          </div>
        </div>
      </main>
      <CorporateFooter />
    </>
  );
}
