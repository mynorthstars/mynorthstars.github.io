'use client';

import { useState } from 'react';

import { Mail } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { STORE_API } from '@/lib/store-api';

/** Newsletter opt-in. The address is stored once; the answer never varies. */
export function StoreNewsletter({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !email) return;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(STORE_API + '/api/store/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, locale })
      });
      // fetch resolves on 4xx/5xx too – only a real 2xx means it was stored.
      if (!res.ok) {
        setFailed(true);
        return;
      }
      setDone(true);
      setEmail('');
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
      <h2 className="mb-2 font-display text-2xl font-bold text-ocean-700">
        {t('النشرة البريدية')}
      </h2>
      <p className="mb-4 text-sm text-ocean-500">{t('سنرسل لكم العروض والمنتجات الجديدة.')}</p>
      {done ? (
        <p className="text-sm font-bold text-emerald-700">{t('تم الاشتراك!')}</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('بريدكم الإلكتروني')}
            aria-label={t('بريدكم الإلكتروني')}
            aria-invalid={failed || undefined}
            dir="ltr"
            className="flex-1 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            <Mail className="h-4 w-4" aria-hidden="true" /> {t('اشتراك')}
          </button>
        </form>
      )}
      {failed ? (
        <p role="alert" className="mt-2 text-sm font-bold text-red-600">
          {t('تعذّر إتمام الاشتراك، يرجى المحاولة مرة أخرى.')}
        </p>
      ) : null}
    </section>
  );
}
