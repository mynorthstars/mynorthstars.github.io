import { Star } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

const TESTIMONIALS = [
  {
    quote:
      '"رحلة لا تُنسى مع العائلة إلى كوالالمبور ولنكاوي. المرشد كان متعاونًا جدًا وكل شيء كان منظمًا من الألف إلى الياء، وراعوا احتياجاتنا الغذائية بدقة."',
    initial: 'ع',
    name: 'سلطان العتيبي',
    detail: 'الرياض، السعودية · محلل مالي'
  },
  {
    quote:
      '"شهر عسل مثالي في لنكاوي! الفيلا كانت أجمل مما تخيلنا والفريق تابع معنا كل تفاصيل الرحلة أولًا بأول عبر الواتساب."',
    initial: 'ح',
    name: 'منيرة الحربي',
    detail: 'دبي، الإمارات · مدرسة'
  },
  {
    quote:
      '"رحلة المغامرة في بورنيو تجربة استثنائية. شاهدنا إنسان الغاب عن قرب والمرشد كان موسوعة معلومات. أنصح بها بشدة."',
    initial: 'ق',
    name: 'فهد القحطاني',
    detail: 'الدوحة، قطر · مهندس'
  }
] as const;

/**
 * Google Business Profile review link. Left empty until the owner creates the
 * listing (see PENDING.md #6); set it to the public review URL when available.
 */
const GOOGLE_BUSINESS_URL = '';

export function TestimonialsSection({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-600 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
          {t('آراء عملائنا')}
        </p>
        <h2 className="font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
          {t('قصص حقيقية من مسافرين مثلكم')}
        </h2>
      </div>

      <ul
        tabIndex={0}
        aria-label={t('آراء عملائنا')}
        className="-mx-4 flex list-none snap-x gap-6 overflow-x-auto px-4 pb-4 [scrollbar-width:none] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 sm:mx-0 sm:px-0"
      >
        {TESTIMONIALS.map((testimonial) => (
          <li
            key={testimonial.name}
            data-testid="testimonial-card"
            className="w-[85%] shrink-0 snap-start rounded-2xl border border-emerald-100 bg-sand-100 p-7 sm:w-[45%] lg:w-[31%]"
          >
            <div className="mb-4 flex gap-1 text-gold-400" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <blockquote className="mb-6 leading-relaxed text-ocean-600">
              {t(testimonial.quote)}
            </blockquote>
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 font-display text-xs font-bold text-emerald-700"
              >
                {testimonial.initial}
              </div>
              <div>
                <p className="font-display text-sm font-bold text-ocean-700">
                  {t(testimonial.name)}
                </p>
                <p className="text-xs text-ocean-400">{t(testimonial.detail)}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-10 text-center text-sm text-ocean-500">
        {t('راجعو تقييماتنا على')}{' '}
        {GOOGLE_BUSINESS_URL ? (
          <a
            href={GOOGLE_BUSINESS_URL}
            target="_blank"
            rel="noopener"
            className="font-bold text-emerald-600 underline hover:text-emerald-800"
          >
            Google Business Profile
          </a>
        ) : (
          <span className="font-bold text-ocean-600">Google Business Profile</span>
        )}{' '}
        {t('— وسنعرض بآرائكم الحقيقية قريبًا.')}
      </p>
    </section>
  );
}
