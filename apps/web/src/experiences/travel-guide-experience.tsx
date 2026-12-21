import { Building2, Car, Hotel, Sun, Ticket, Wallet } from 'lucide-react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { CorporateFooter } from '@/components/corporate/corporate-footer';

// Affiliate URLs are carried over EXACTLY from the legacy page. The accounts
// are not active yet (no aid/cid parameters), which is an owner dependency.
const AFFILIATE_LINKS = {
  booking: 'https://www.booking.com/searchresults.ar.html?ss=Kuala+Lumpur',
  klook: 'https://www.klook.com/ar/city/91-kuala-lumpur-things-to-do/',
  agoda: 'https://www.agoda.com/ar-ar/search?city=1454'
} as const;

export function TravelGuideExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const home = localizePath('/', locale);

  const card = 'rounded-2xl border border-emerald-100 bg-white p-7 md:p-8';
  const heading = 'mb-4 font-display text-2xl font-bold text-ocean-700';
  const body = 'leading-relaxed text-ocean-500';
  const pill =
    'inline-flex items-center gap-2 rounded-full bg-emerald-50 px-5 py-3 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-100';

  return (
    <>
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 font-display text-sm font-bold text-gold-600">{t('دليل السفر')}</p>
          <h1 className="mb-5 font-display text-3xl font-extrabold text-ocean-700 md:text-5xl">
            {t('دليل ماليزيا للمسافر العربي')}
          </h1>
          <p className={body}>
            {t(
              'كل ما تحتاجونه قبل رحلتكم: التوقيت، السكن، الأكل الحلال، التنقل، وأفضل التجارب — من فريق نورث ستار في كوالالمبور.'
            )}
          </p>
        </div>

        <article className="space-y-8">
          <section className={card}>
            <h2 className={heading}>{t('أفضل وقت لزيارة ماليزيا')}</h2>
            <p className={`${body} mb-4`}>
              {t(
                'ماليزيا استوائية على مدار السنة (27–33°م)، لكن الأفضلية تختلف حسب الوجهة: ديسمبر–مارس مناسب لجزيرة لنكاوي وبينانج، بينما كوالالمبور تناسبها أي فترة. تجنبوا الذروة (رأس السنة وعيد الفطر) إن أردتم أسعارًا أفضل.'
              )}
            </p>
            <ul className="space-y-2 text-sm text-ocean-600">
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
                  <Sun className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                </span>
                {t('أفضل طقس للشواطئ: ديسمبر – مارس')}
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
                  <Wallet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                </span>
                {t('أفضل الأسعار: مايو – يونيو (خارج العطل)')}
              </li>
            </ul>
          </section>

          <section className={card}>
            <h2 className={heading}>{t('أين تسكن في كوالالمبور')}</h2>
            <p className={`${body} mb-3`}>
              {t(
                'أفضل المناطق للعائلات العربية: بوكيت بينتانج (قرب برجي بتروناس ومطاعم حلال)، وسونواي لمن يفضل الهدوء وقرب المساجد.'
              )}
            </p>
            <p className={`${body} mb-5`}>
              {t(
                'اخترنا لكم في باقاتنا فنادق بمعايير حلال وقرب من المساجد — وإن رغبتم بحجز فندق فقط، تواصلوا معنا.'
              )}
            </p>
            <a
              href={AFFILIATE_LINKS.booking}
              target="_blank"
              rel="noopener sponsored"
              className={pill}
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              {t('ابحثوا عن فنادق كوالالمبور على Booking.com')}
            </a>
          </section>

          <section className={card}>
            <h2 className={heading}>{t('أفضل التجارب والجولات')}</h2>
            <p className={`${body} mb-3`}>
              {t(
                'من أبراج بتروناس وشوارع جورج تاون التراثية إلى كهوف باتو وغابات بورنيو — ماليزيا تجمع المدينة والطبيعة في رحلة واحدة.'
              )}
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={AFFILIATE_LINKS.klook}
                target="_blank"
                rel="noopener sponsored"
                className={pill}
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                {t('أنشطة كوالالمبور على Klook')}
              </a>
              <a
                href={AFFILIATE_LINKS.agoda}
                target="_blank"
                rel="noopener sponsored"
                className={pill}
              >
                <Hotel className="h-4 w-4" aria-hidden="true" />
                {t('فنادق على Agoda')}
              </a>
            </div>
          </section>

          <section className={card}>
            <h2 className={heading}>{t('الأكل الحلال في ماليزيا')}</h2>
            <p className={body}>
              {t(
                'ماليزيا من أسهل الدول للمسافر المسلم: معظم المطاعم الماليزية حلال رسميًا بشهادة JAKIM المعتمدة دوليًا. في كوالالمبور ستجدون مطاعم عربية وخليجية في بوكيت بينتانج وجالان أمبانج، ويسهل التعرف على المطاعم الحلال من شعار «حلال» الرسمي.'
              )}
            </p>
            <p className={`${body} mt-3`}>
              {t('ننظم لكم جولة تذوق حلال مع مرشد عربي عبر')}{' '}
              <a
                href={home + '#extra-services'}
                className="font-bold text-emerald-600 underline hover:text-emerald-800"
              >
                {t('قسم الخدمات الإضافية')}
              </a>
              .
            </p>
          </section>

          <section className={card}>
            <h2 className={heading}>{t('التنقل داخل ماليزيا')}</h2>
            <p className={`${body} mb-4`}>
              {t(
                'Grab هو تطبيق النقل الأكثر انتشارًا، أو استخدموا المترو (MRT/LRT) في كوالالمبور. للعائلات والمجموعات، السيارة الخاصة مع سائق أوفر وأكثر راحة — ونحن نوفر ذلك:'
              )}
            </p>
            <a href={home + '#extra-services'} className={pill}>
              <Car className="h-4 w-4" aria-hidden="true" />
              {t('احجزوا سائقًا خاصًا ليوم كامل')}
            </a>
          </section>

          <section className="rounded-2xl bg-ocean-700 p-8 text-center text-white md:p-10">
            <h2 className="mb-3 font-display text-2xl font-extrabold md:text-3xl">
              {t('جاهزون لتخطيط رحلتكم؟')}
            </h2>
            <p className="mx-auto mb-6 max-w-xl leading-relaxed text-sand-100/70">
              {t(
                'استعرضوا باقاتنا الشاملة أو اطلبوا عرض سعر مخصصًا — مستشار السفر سيتواصل معكم عبر واتساب.'
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={home + '#packages'}
                className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500"
              >
                {t('استعرضوا الباقات')}
              </a>
              <a
                href={home + '#quote'}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3.5 font-display font-bold transition-colors hover:border-white/60"
              >
                {t('اطلبوا عرض سعر')}
              </a>
            </div>
          </section>
        </article>
      </main>
      <CorporateFooter />
    </>
  );
}
