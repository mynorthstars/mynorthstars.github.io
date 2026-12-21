'use client';

import { CheckCircle2, CreditCard, MessageCircle } from 'lucide-react';

import { useLanguage } from '@northstars/i18n/react';

import type { UseBooking } from '@/booking/use-booking';
import { buildMessage, whatsappUrl } from '@/booking/wizard';

export function SuccessPanel({ booking }: { booking: UseBooking }) {
  const { t } = useLanguage();
  const success = booking.success;
  if (!success) return null;

  const message = buildMessage(booking.state, booking.product, success.reference, {
    t,
    formatMoney: booking.formatMoney
  });

  const note =
    success.kind === 'stripe-link'
      ? t(
          'أكملوا الدفع عبر الرابط الآمن (FPX أو بطاقة) لتثبيت الحجز، وسيتواصل معكم مستشار السفر لتأكيد التفاصيل النهائية.'
        )
      : t(
          'سيتواصل معكم مستشار السفر عبر واتساب لتأكيد التوفر والسعر النهائي وطريقة الدفع. احتفظوا برقم الطلب المرجعي.'
        );

  return (
    <div className="p-8 text-center md:p-12">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
      </div>
      <h3 className="mb-2 font-display text-2xl font-extrabold text-ocean-700">
        {t('تم استلام طلبكم!')}
      </h3>
      <p className="mb-1 text-ocean-500">{t('رقم الحجز المرجعي')}</p>
      <p
        dir="ltr"
        data-testid="booking-reference"
        className="mb-3 font-display text-xl font-black tracking-wider text-emerald-600"
      >
        {success.reference}
      </p>
      <p
        data-testid="booking-status"
        className="mx-auto mb-5 inline-block rounded-full bg-gold-50 px-4 py-1 text-xs font-bold text-gold-600"
      >
        {t('حالة الطلب: بانتظار الدفع والتأكيد')}
      </p>
      <p className="mx-auto mb-7 max-w-md text-sm leading-relaxed text-ocean-500">{note}</p>

      <div className="flex flex-wrap justify-center gap-3">
        <a
          href={whatsappUrl(message)}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-7 py-3.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {t('متابعة عبر واتساب')}
        </a>
        {success.kind === 'stripe-link' && success.url ? (
          <a
            href={success.url}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            {t('ادفع الآن')}
          </a>
        ) : null}
        <button
          type="button"
          onClick={booking.restart}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-200 px-7 py-3.5 font-display text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
        >
          {t('حجز جديد')}
        </button>
      </div>
    </div>
  );
}
