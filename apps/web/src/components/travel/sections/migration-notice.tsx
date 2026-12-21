'use client';

import { MessageCircle } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { productById, whatsappHref } from '@/catalogue';

import { useTravelSearch } from '../search-context';

/**
 * Booking anchor. The wizard itself is migrated in Phase 4.6; the selected
 * package is already tracked in the URL so it can pick it up.
 */
export function BookingNotice({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const { selectedPackageId } = useTravelSearch();
  const product = selectedPackageId ? productById(selectedPackageId) : undefined;

  const message = product
    ? t('أرغب بالاستفسار عن:') + ' ' + t(product.title)
    : t('مرحبًا، أرغب بالاستفسار عن رحلة.');

  return (
    <section id="book" className="scroll-mt-24 bg-ocean-800 py-16">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold text-white">{t('احجز الآن')}</h2>

        {product ? (
          <p className="mt-2 text-sm text-sand-100/80">
            {t('الباقة المختارة:')}{' '}
            <strong className="font-display text-gold-300">{t(product.title)}</strong>
            {product.myr !== null ? ' · ' + product.myr + ' ' + t('ر.م') : ''}
          </p>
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
