'use client';

import { Send } from 'lucide-react';
import { useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';

import { WHATSAPP } from '@/catalogue';
import { STORE_API } from '@/lib/store-api';

const DESTINATIONS = [
  'كوالالمبور',
  'لنكاوي',
  'بينانج',
  'بورنيو',
  'تايلاند',
  'إندونيسيا',
  'سنغافورة',
  'تركيا',
  'غير محددة'
] as const;

/**
 * Free quote form – same fields, validation, honeypot and WhatsApp handoff
 * as the legacy booking module. The lead is also posted to /api/lead
 * (best effort) exactly like before.
 */
export function QuoteForm({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [destination, setDestination] = useState<string>(DESTINATIONS[0] ?? '');
  const [notes, setNotes] = useState('');
  const [marketing, setMarketing] = useState(false);
  const [company, setCompany] = useState(''); // honeypot
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [sending, setSending] = useState(false);

  function reset() {
    setName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setMarketing(false);
    setCompany('');
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess(false);

    // Anti-spam honeypot: humans never see this field
    if (company) {
      reset();
      setSuccess(true);
      return;
    }

    if (name.trim().length < 2) {
      setError(t('الرجاء إدخال اسم صحيح (حرفان على الأقل).'));
      return;
    }
    const cleanPhone = phone.trim().replace(/[\s\-().]/g, '');
    if (!/^\+?\d{7,15}$/.test(cleanPhone)) {
      setError(t('الرجاء إدخال رقم جوال صحيح مع رمز الدولة (مثال: +966 5X XXX XXXX).'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError(t('الرجاء إدخال بريد إلكتروني صحيح.'));
      return;
    }

    setSending(true);
    const payload = {
      name: name.trim(),
      phone: cleanPhone,
      email: email.trim(),
      dest: destination,
      notes: notes.trim(),
      marketing,
      source: 'quote-form'
    };
    const ar = locale === 'ar';
    const whatsappMessage = (
      ar
        ? [
            'طلب عرض سعر جديد 📋',
            '• الاسم: ' + payload.name,
            '• الجوال: ' + payload.phone,
            '• البريد: ' + payload.email,
            '• الوجهة: ' + payload.dest,
            payload.notes ? '• ملاحظات: ' + payload.notes : '',
            '• موافق على العروض: ' + (marketing ? 'نعم' : 'لا')
          ]
        : [
            'New quote request 📋',
            '• Name: ' + payload.name,
            '• Phone: ' + payload.phone,
            '• Email: ' + payload.email,
            '• Destination: ' + payload.dest,
            payload.notes ? '• Notes: ' + payload.notes : '',
            '• Marketing opt-in: ' + (marketing ? 'yes' : 'no')
          ]
    )
      .filter(Boolean)
      .join('\n');

    // Open the WhatsApp tab synchronously – after an await the browser may
    // consider the user activation expired and block the popup.
    const waWindow = window.open('about:blank', '_blank');
    try {
      // Best effort – the legacy behaviour always continues to WhatsApp
      await fetch(STORE_API + '/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      /* the lead continues through WhatsApp */
    }

    const waUrl = WHATSAPP + '?text=' + encodeURIComponent(whatsappMessage);
    if (waWindow) waWindow.location.href = waUrl;
    // Popup blocked: retry once as a normal popup instead of leaving the page.
    else window.open(waUrl, '_blank', 'noopener');
    setSending(false);
    setSuccess(true);
    reset();
  }

  return (
    <section id="quote" className="relative scroll-mt-24 overflow-hidden bg-emerald-600 py-20">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, #f7941d 0, transparent 35%), radial-gradient(circle at 80% 60%, #29abe2 0, transparent 40%)'
        }}
      />
      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <p className="mb-3 inline-flex items-center gap-2.5 font-display text-sm font-bold text-gold-300 before:inline-block before:h-0.5 before:w-7 before:bg-gold-400">
            {t('احصل على عرض سعر')}
          </p>
          <h2 className="font-display text-3xl font-extrabold text-white md:text-4xl">
            {t('عروض مخصصة تناسبكم')}
          </h2>
          <p className="mt-4 leading-relaxed text-sand-100/70">
            {t(
              'أرسلوا بياناتكم وسيتواصل معكم مستشار السفر خلال دقائق بعرض سعر مخصص — بدون التزام بالدفع.'
            )}
          </p>
        </div>

        <form onSubmit={submit} noValidate className="rounded-2xl bg-white p-6 shadow-soft md:p-8">
          <input
            id="qCompany"
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            className="absolute h-px w-px overflow-hidden opacity-0"
            style={{ left: -9999 }}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="qName" className="mb-1 block text-[11px] font-bold text-ocean-400">
                {t('الاسم الكامل')}
              </label>
              <input
                id="qName"
                type="text"
                required
                autoComplete="name"
                placeholder={t('أحمد السالم')}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="qPhone" className="mb-1 block text-[11px] font-bold text-ocean-400">
                {t('رقم الجوال (واتساب)')}
              </label>
              <input
                id="qPhone"
                type="tel"
                required
                autoComplete="tel"
                dir="ltr"
                placeholder="+966 5X XXX XXXX"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="qEmail" className="mb-1 block text-[11px] font-bold text-ocean-400">
                {t('البريد الإلكتروني')}
              </label>
              <input
                id="qEmail"
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="qDest" className="mb-1 block text-[11px] font-bold text-ocean-400">
                {t('الوجهة المفضلة')}
              </label>
              <select
                id="qDest"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
              >
                {DESTINATIONS.map((option) => (
                  <option key={option} value={option}>
                    {t(option)}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="qNotes" className="mb-1 block text-[11px] font-bold text-ocean-400">
                {t('رغباتكم الخاصة (اختياري)')}
              </label>
              <textarea
                id="qNotes"
                rows={3}
                placeholder={t('عدد الأيام، عدد الأشخاص، المناسبة (شهر عسل، عائلة، عمل)...')}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2 text-sm text-ocean-600">
            <input
              id="qMarketing"
              type="checkbox"
              checked={marketing}
              onChange={(event) => setMarketing(event.target.checked)}
              className="mt-1 accent-emerald-600"
            />
            <label htmlFor="qMarketing">
              {t('أوافق على تلقي العروض والتحديثات عبر واتساب والبريد الإلكتروني')}
            </label>
          </div>

          <button
            type="submit"
            id="qSubmit"
            disabled={sending}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 px-8 py-4 font-display font-bold text-ocean-900 transition-colors hover:bg-gold-500 disabled:opacity-60 md:w-auto"
          >
            <Send className="h-5 w-5" aria-hidden="true" />
            {sending ? t('جاري الإرسال...') : t('طلب عرض سعر مجاني')}
          </button>

          {error ? (
            <p id="qError" role="alert" className="mt-4 text-sm font-bold text-red-600">
              {error}
            </p>
          ) : null}
          {success ? (
            <p id="qSuccess" className="mt-4 text-center text-sm font-bold text-emerald-600">
              {t('تم الإرسال! سنتواصل معكم عبر واتساب قريبًا.')}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
