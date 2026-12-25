'use client';

import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

import { EMAILS } from '@northstars/branding';
import { useLanguage } from '@northstars/i18n/react';

import { useBooking } from '@/booking/use-booking';

import { BookingStepper } from './booking-stepper';
import { StepContact } from './step-contact';
import { StepDetails } from './step-details';
import { StepPackage } from './step-package';
import { StepReview } from './step-review';
import { SuccessPanel } from './success-panel';

const CHANNELS = [
  {
    icon: MessageCircle,
    label: 'واتساب',
    detail: 'عبدالرحمن العذربي – مسؤول خدمة العملاء',
    href: 'https://wa.me/601157829925'
  },
  { icon: Phone, label: 'اتصال هاتفي', detail: '+60 11-5782 9925', href: 'tel:+601157829925' },
  {
    icon: Mail,
    label: 'بريد إلكتروني',
    detail: EMAILS.travel.contact,
    href: `mailto:${EMAILS.travel.contact}`
  },
  {
    icon: MapPin,
    label: 'زيارة المكتب',
    detail: 'الطابق 12، برج KLCC، كوالالمبور',
    href: 'https://maps.google.com/?q=KLCC+Tower+Jalan+Ampang+Kuala+Lumpur'
  }
];

export function BookingWizard() {
  const { t } = useLanguage();
  const booking = useBooking();
  const { state, success } = booking;

  const canPayNow = state.payChannel === 'online' && state.payMode !== 'installments';
  const submitLabel = canPayNow ? 'ادفع الآن' : 'تأكيد الطلب';

  return (
    <section id="book" className="scroll-mt-24 bg-ocean-800 py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-300 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('جاهزون لرحلتكم القادمة؟')}
          </p>
          <h2 className="mb-4 font-display text-3xl font-extrabold text-white md:text-4xl">
            {t('احجزوا رحلتكم في أربع خطوات')}
          </h2>
          <p className="mx-auto max-w-xl leading-relaxed text-sand-100/70">
            {t('اختر باقة، حدد التواريخ، واترك بياناتكم — ونتكفل بالباقي معكم خطوة بخطوة.')}
          </p>
        </div>

        <div className="mb-10 text-center">
          <p className="mb-3 text-xs font-bold text-sand-100/80">
            {t('وسائل دفع مرنة وآمنة عبر Stripe')}
          </p>
          <ul className="flex list-none flex-wrap items-center justify-center gap-3 text-xs font-bold text-sand-100/80">
            {['VISA', 'Mastercard', 'AMEX', 'GrabPay', 'Alipay', 'FPX'].map((method) => (
              <li key={method} className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
                {method}
              </li>
            ))}
          </ul>
        </div>

        <div data-ready={booking.ready} className="rounded-2xl bg-white text-start shadow-soft">
          {success ? (
            <SuccessPanel booking={booking} />
          ) : !booking.ready ? (
            <div role="status" aria-busy="true" className="space-y-4 p-5 md:p-8">
              <span className="sr-only">{t('جاري التحميل...')}</span>
              <div className="h-10 animate-pulse rounded-xl bg-sand-100" />
              <div className="h-12 animate-pulse rounded-xl bg-sand-100" />
              <div className="h-12 animate-pulse rounded-xl bg-sand-100" />
              <div className="h-24 animate-pulse rounded-xl bg-sand-100" />
            </div>
          ) : (
            <>
              <BookingStepper state={state} onJump={booking.jumpTo} />
              <form
                className="p-5 md:p-8"
                noValidate
                aria-label={t('نموذج الحجز')}
                onSubmit={(event) => {
                  event.preventDefault();
                  void booking.submit();
                }}
              >
                {state.step === 1 ? <StepPackage booking={booking} /> : null}
                {state.step === 2 ? <StepDetails booking={booking} /> : null}
                {state.step === 3 ? <StepContact booking={booking} /> : null}
                {state.step === 4 ? <StepReview booking={booking} /> : null}

                {booking.error ? (
                  <p role="alert" className="mt-4 text-sm font-bold text-red-600">
                    {t(booking.error)}
                  </p>
                ) : null}

                {/* Sticky action bar: Next/Back stay visible while scrolling a long step. */}
                <div className="sticky bottom-0 z-20 -mx-5 mt-8 flex items-center justify-between gap-3 border-t border-line-soft bg-white/95 px-5 py-4 backdrop-blur md:-mx-8 md:px-8">
                  {state.step > 1 ? (
                    <button
                      type="button"
                      onClick={booking.back}
                      className="inline-flex items-center gap-2 rounded-full border border-line px-6 py-3 font-display text-sm font-bold text-emerald-700 transition-all hover:-translate-y-0.5 hover:bg-emerald-50 active:translate-y-0"
                    >
                      {t('السابق')}
                    </button>
                  ) : (
                    <span />
                  )}
                  {state.step < 4 ? (
                    <button
                      type="button"
                      onClick={booking.next}
                      className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-8 py-3 font-display text-sm font-bold text-ocean-900 shadow-gold transition-all hover:-translate-y-0.5 hover:bg-gold-500 active:translate-y-0"
                    >
                      {t('التالي')}
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={booking.submitting}
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-8 py-3 font-display text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-emerald-700 active:translate-y-0 disabled:opacity-60"
                    >
                      {t(submitLabel)}
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
        </div>

        {/* Booking channels */}
        <ul className="mt-10 grid list-none gap-4 text-center sm:grid-cols-2 lg:grid-cols-4">
          {CHANNELS.map(({ icon: Icon, label, detail, href }) => (
            <li key={label}>
              <a
                href={href}
                target={href.startsWith('http') ? '_blank' : undefined}
                rel={href.startsWith('http') ? 'noopener' : undefined}
                className="block rounded-2xl border border-white/10 bg-white/5 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-gold-400/40 hover:bg-white/10"
              >
                <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gold-400/15 text-gold-300">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="mb-1 block font-display font-bold text-white">{t(label)}</span>
                <span className="block text-sm text-sand-100/80">{t(detail)}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center text-sm text-sand-100/80">
          {t('نرد عادة خلال دقائق على واتساب والهاتف.')}
        </p>
      </div>
    </section>
  );
}
