import { translate, type Locale } from '@northstars/i18n';

import { BusinessPageHeader } from '@/components/corporate/business-page-header';

export function TravelExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <main id="workspace-content">
      <BusinessPageHeader
        business="travel"
        nav={[{ label: 'الرئيسية', href: '/' }]}
        cta={{ label: 'احجز الآن', href: '#business-body' }}
      />
      <section id="business-body" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="font-display text-sm font-bold text-gold-600">
          NorthStars Group · {t('الشركة الأم')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          NorthStar Travel
        </h1>
        <p className="mt-3 max-w-2xl text-ocean-500">
          {t(
            'السياحة والسفر — تُرحَّل تجربة السفر الكاملة (الصفحة والباقات ومعالج الحجز) في المرحلة 4، مع الحفاظ على كل وظائفها الحالية.'
          )}
        </p>
      </section>
    </main>
  );
}
