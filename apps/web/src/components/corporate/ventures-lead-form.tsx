'use client';

import { useState } from 'react';

import { Send } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { trackEvent } from '@/lib/analytics';

const API_BASE = process.env.NEXT_PUBLIC_STORE_API || '';

/**
 * Structured inquiry form for business/partnership leads. Posts to the same
 * Worker lead endpoint as the travel quote form, tagged with the business so
 * it lands in v.sales@.
 */
export function VenturesLeadForm({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(API_BASE + '/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          notes: message,
          business: 'ventures',
          marketing: true
        })
      });
      if (!res.ok) {
        setError(t('تعذّر الإرسال، حاولوا مرة أخرى.'));
        return;
      }
      trackEvent('generate_lead', { form: 'ventures', category: 'ventures' });
      setSent(true);
    } catch {
      setError(t('تعذّر الإرسال، حاولوا مرة أخرى.'));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
        {t('تم الاستلام! سنتواصل معكم قريبًا.')}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <input
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t('الاسم')}
        aria-label={t('الاسم')}
        className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
      />
      <input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t('البريد الإلكتروني')}
        aria-label={t('البريد الإلكتروني')}
        dir="ltr"
        className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
      />
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder={t('الجوال')}
        aria-label={t('الجوال')}
        dir="ltr"
        className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
      />
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={t('رسالتكم')}
        aria-label={t('رسالتكم')}
        rows={3}
        className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none sm:col-span-2"
      />
      {error && (
        <p role="alert" className="text-sm font-bold text-red-600 sm:col-span-2">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-7 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 sm:col-span-2"
      >
        <Send className="h-4 w-4" aria-hidden="true" />
        {busy ? t('جارٍ الإرسال...') : t('إرسال')}
      </button>
    </form>
  );
}
