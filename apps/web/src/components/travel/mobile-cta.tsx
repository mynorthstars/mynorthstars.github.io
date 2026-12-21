import { CalendarCheck, MessageCircle } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

const WHATSAPP = 'https://wa.me/601157829925';

/** Sticky mobile actions – the same two actions as the legacy site. */
export function MobileCta({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  return (
    <nav
      aria-label={t('إجراءات سريعة')}
      className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-emerald-100 bg-sand-50/95 px-4 py-3 backdrop-blur md:hidden"
    >
      <a
        href="#book"
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gold-400 px-5 py-3 font-display text-sm font-bold text-ocean-900"
      >
        <CalendarCheck className="h-4 w-4" aria-hidden="true" />
        {t('احجز الآن')}
      </a>
      <a
        href={WHATSAPP}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 py-3 font-display text-sm font-bold text-white"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        {t('واتساب')}
      </a>
    </nav>
  );
}
