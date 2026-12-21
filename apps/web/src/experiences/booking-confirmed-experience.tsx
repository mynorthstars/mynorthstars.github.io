'use client';

import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';

type Status = 'idle' | 'verifying' | 'paid' | 'not-found' | 'error' | 'cancelled';

interface VerifiedOrder {
  ref: string;
  amount: number;
  currency: string;
}

/**
 * Booking confirmation. The payment status ALWAYS comes from the Worker
 * (verified webhook data in KV) – never from the URL or browser state.
 * `?session_id=` is only the lookup key.
 */
export function BookingConfirmedExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [status, setStatus] = useState<Status>('idle');
  const [order, setOrder] = useState<VerifiedOrder | null>(null);
  const [sessionId, setSessionId] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('session_id') ?? '';
    setSessionId(id);
    if (params.get('cancelled')) {
      setStatus('cancelled');
      return;
    }
    if (!id) return;

    let active = true;
    setStatus('verifying');
    fetch('/api/order/session/' + encodeURIComponent(id))
      .then(async (response) => {
        if (!active) return;
        if (response.status === 404) {
          setStatus('not-found');
          return;
        }
        const data = (await response.json()) as Partial<VerifiedOrder> & { paid?: boolean };
        if (!response.ok || !data.paid) {
          setStatus('error');
          return;
        }
        setOrder({
          ref: data.ref ?? '',
          amount: data.amount ?? 0,
          currency: data.currency ?? 'myr'
        });
        setStatus('paid');
      })
      .catch(() => {
        if (active) setStatus('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const box = 'mx-auto max-w-xl text-center';

  return (
    <main className="flex-1 px-4 py-20">
      <div className={box} data-testid="booking-confirmed">
        {status === 'paid' && order ? (
          <>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </div>
            <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700 md:text-4xl">
              {t('تم تأكيد الدفع')}
            </h1>
            <p className="mb-1 text-ocean-500">{t('رقم الحجز المرجعي')}</p>
            <p
              dir="ltr"
              data-testid="confirmed-reference"
              className="mb-4 font-display text-xl font-black tracking-wider text-emerald-600"
            >
              {order.ref}
            </p>
            <p className="mb-8 text-ocean-500">
              {t('المبلغ المدفوع')}: {(order.amount / 100).toLocaleString('en-US')}{' '}
              {order.currency.toUpperCase()}
            </p>
            <p className="text-sm text-ocean-400">
              {t('سيتواصل معكم فريقنا خلال 24 ساعة لتأكيد الحجز وتفاصيل الرحلة.')}
            </p>
          </>
        ) : null}

        {status === 'verifying' ? (
          <>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gold-50 text-gold-600">
              <Clock className="h-10 w-10" aria-hidden="true" />
            </div>
            <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700">
              {t('جارٍ التحقق من الدفع...')}
            </h1>
            <p className="text-ocean-500">{t('يرجى الانتظار لحظات.')}</p>
          </>
        ) : null}

        {status === 'not-found' || status === 'error' ? (
          <>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-red-600">
              <XCircle className="h-10 w-10" aria-hidden="true" />
            </div>
            <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700">
              {status === 'not-found' ? t('لم نجد هذا الحجز') : t('تعذّر التحقق من حالة الدفع')}
            </h1>
            <p className="mb-8 text-ocean-500">
              {status === 'not-found'
                ? t('تأكدوا من الرابط أو تواصلوا معنا عبر واتساب.')
                : t('قد يكون الدفع قيد المعالجة. تواصلوا معنا عبر واتساب وسنتحقق يدويًا.')}
            </p>
            {sessionId ? (
              <p className="mb-8 break-all text-xs text-ocean-300" dir="ltr">
                {sessionId}
              </p>
            ) : null}
          </>
        ) : null}

        {status === 'cancelled' ? (
          <>
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-gold-50 text-gold-600">
              <XCircle className="h-10 w-10" aria-hidden="true" />
            </div>
            <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700">
              {t('لم يكتمل الدفع')}
            </h1>
            <p className="mb-8 text-ocean-500">
              {t('ألغيت عملية الدفع. يمكنكم المحاولة مرة أخرى من صفحة الحجز.')}
            </p>
          </>
        ) : null}

        {status === 'idle' ? (
          <>
            <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700">
              {t('حالة الحجز')}
            </h1>
            <p className="mb-8 text-ocean-500">
              {t('افتحوا هذا الرابط من رسالة الدفع أو واتساب للتحقق من حالة حجزكم.')}
            </p>
          </>
        ) : null}

        <a
          href="https://wa.me/601157829925"
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-7 py-3.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700"
        >
          {t('متابعة عبر واتساب')}
        </a>
      </div>
    </main>
  );
}
