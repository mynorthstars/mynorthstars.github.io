'use client';

import { useEffect, useState } from 'react';

import Link from 'next/link';

import { Mail, ReceiptText } from 'lucide-react';

import { localizePath, translate, type Locale } from '@northstars/i18n';

import { fetchAccountOrders, requestMagicLink, type AccountOrder } from '@/lib/store-api';

type Phase = 'idle' | 'loading' | 'ready' | 'invalid';

/**
 * Passwordless order history: enter an email → get a single-use link →
 * the page lists every order of that address. No accounts, no passwords.
 */
export function StoreAccountExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [accountEmail, setAccountEmail] = useState('');
  const [orders, setOrders] = useState<AccountOrder[]>([]);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token') || '';
    if (!token) return;
    setPhase('loading');
    fetchAccountOrders(token).then((result) => {
      if ('error' in result) {
        setPhase('invalid');
        return;
      }
      setAccountEmail(result.email);
      setOrders(result.orders);
      setPhase('ready');
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !email) return;
    setSent(false);
    setBusy(true);
    try {
      const ok = await requestMagicLink(email);
      setSent(ok);
    } finally {
      setBusy(false);
    }
  };

  const statusLabel = (order: AccountOrder) =>
    order.payment_status !== 'paid'
      ? t('بانتظار الدفع')
      : order.fulfillment_status === 'delivered'
        ? t('تم التسليم')
        : order.fulfillment_status === 'shipped'
          ? t('تم الشحن')
          : t('تم الدفع – قيد التجهيز');

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700">{t('طلباتي')}</h1>

      {phase === 'loading' ? (
        <div className="rounded-2xl border border-emerald-100 bg-white p-10 text-center text-sm text-ocean-500">
          {t('جارٍ التحميل...')}
        </div>
      ) : null}

      {phase === 'invalid' ? (
        <div className="rounded-2xl border border-emerald-100 bg-white p-7">
          <p className="mb-4 text-sm font-bold text-red-600">
            {t('رابط الدخول غير صالح أو منتهي.')}
          </p>
          <form onSubmit={submit} className="space-y-3">
            <label htmlFor="accountEmail" className="block text-xs font-bold text-ocean-500">
              {t('أدخلوا بريدكم الإلكتروني وسنرسل لكم رابط دخول')}
            </label>
            <input
              id="accountEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-emerald-600 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {t('إرسال الرابط')}
            </button>
            {sent && (
              <p role="status" className="text-sm font-bold text-emerald-700">
                {t('تم إرسال الرابط إذا كان البريد مسجلًا.')}
              </p>
            )}
          </form>
        </div>
      ) : null}

      {phase === 'idle' ? (
        <div className="rounded-2xl border border-emerald-100 bg-white p-7">
          <form onSubmit={submit} className="space-y-3">
            <label
              htmlFor="accountEmail"
              className="flex items-center gap-2 text-xs font-bold text-ocean-500"
            >
              <Mail className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              {t('أدخلوا بريدكم الإلكتروني وسنرسل لكم رابط دخول')}
            </label>
            <input
              id="accountEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-emerald-600 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {t('إرسال الرابط')}
            </button>
            {sent && (
              <p role="status" className="text-sm font-bold text-emerald-700">
                {t('تم إرسال الرابط إذا كان البريد مسجلًا.')}
              </p>
            )}
          </form>
        </div>
      ) : null}

      {phase === 'ready' ? (
        <div className="rounded-2xl border border-emerald-100 bg-white p-7">
          <p className="mb-4 text-xs font-bold text-ocean-400" dir="ltr">
            {accountEmail}
          </p>
          {orders.length === 0 ? (
            <p className="text-sm text-ocean-500">{t('لا توجد طلبات لهذا البريد.')}</p>
          ) : (
            <ul className="divide-y divide-emerald-50">
              {orders.map((order) => (
                <li
                  key={order.ref}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <Link
                      href={localizePath(
                        '/ecommerce/order/?ref=' +
                          encodeURIComponent(order.ref) +
                          '&email=' +
                          encodeURIComponent(accountEmail),
                        locale
                      )}
                      className="flex items-center gap-2 font-bold text-ocean-800 underline-offset-2 hover:underline"
                      dir="ltr"
                    >
                      <ReceiptText className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      {order.ref}
                    </Link>
                    <p className="text-xs text-ocean-400" dir="ltr">
                      {order.created_at
                        ? new Date(order.created_at.replace(' ', 'T') + 'Z').toLocaleString(locale)
                        : ''}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-bold text-ocean-800" dir="ltr">
                      {(order.total_cents / 100).toLocaleString()} {t('ر.م')}
                    </p>
                    <p className="text-xs font-bold text-emerald-600">{statusLabel(order)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
