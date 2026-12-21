import { MessageCircle } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

/**
 * Interim anchors for the sections that are still on the legacy site
 * (#packages → Phase 4.4/4.5, #book → Phase 4.6). They keep every navigation
 * item landing on real content without pretending to be the migrated feature.
 */
export function PackagesNotice({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section id="packages" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-emerald-100 bg-white p-8 text-center">
        <h2 className="font-display text-2xl font-bold text-ocean-700">{t('باقات السفر')}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ocean-500">
          {t('يُنتقل كتالوج الباقات والأسعار إلى المنصة الجديدة في المرحلة القادمة.')}
        </p>
      </div>
    </section>
  );
}

export function BookingNotice({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <section id="book" className="scroll-mt-24 bg-ocean-800 py-16">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold text-white">{t('احجز الآن')}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-sand-100/70">
          {t(
            'يُنتقل معالج الحجز إلى المنصة الجديدة في المرحلة الأخيرة، مع الحفاظ على كل قواعده الحالية.'
          )}
        </p>
        <a
          href="https://wa.me/601157829925"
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
