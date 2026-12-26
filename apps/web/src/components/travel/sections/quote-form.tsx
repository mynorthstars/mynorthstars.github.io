'use client';

import { Send, User, Lock, Info } from 'lucide-react';
import { useEffect, useState } from 'react';

import { translate, type Locale } from '@northstars/i18n';

import { WHATSAPP } from '@/catalogue';
import { trackEvent } from '@/lib/analytics';
import { STORE_API } from '@/lib/store-api';
import {
  changePassword,
  CUSTOMER_SESSION_EVENT,
  fetchProfile,
  logoutCustomer,
  submitCustomerInquiry,
  updateProfile
} from '@/lib/customer-api';
import { CustomerAuthModal } from '@/components/customer/CustomerAuthModal';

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
 * Free quote form. Browsing, package selection and contact stay open to
 * guests. When a customer is logged in, their email and optional profile
 * fields are prefilled and they can edit or clear them freely. When logged
 * out, email is the single required field and a "sign in to link your
 * account" link is offered.
 */
export function QuoteForm({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);

  const [profile, setProfile] = useState<{
    id: string;
    email: string;
    profile: { fullName?: string; phone?: string; address?: string; notes?: string };
    pwChangesRemainingToday: number;
  } | null>(null);
  const [checking, setChecking] = useState(true);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [destination, setDestination] = useState<string>(DESTINATIONS[0] ?? '');
  const [notes, setNotes] = useState('');
  const [address, setAddress] = useState('');
  const [marketing, setMarketing] = useState(false);
  const [company, setCompany] = useState(''); // honeypot
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [sending, setSending] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [cpCurrent, setCpCurrent] = useState('');
  const [cpNew, setCpNew] = useState('');
  const [cpLoading, setCpLoading] = useState(false);
  const [cpError, setCpError] = useState('');
  const [cpSuccess, setCpSuccess] = useState('');

  useEffect(() => {
    let mounted = true;
    const loadProfile = async () => {
      const p = await fetchProfile();
      if (mounted) {
        setProfile(p);
        if (p) {
          setEmail(p.email);
          setName(p.profile.fullName || '');
          setPhone(p.profile.phone || '');
          setAddress(p.profile.address || '');
          setNotes(p.profile.notes || '');
        }
        setChecking(false);
      }
    };
    void loadProfile();
    // Keep the form in sync when the customer signs in/out from the header.
    const onSession = () => void loadProfile();
    window.addEventListener(CUSTOMER_SESSION_EVENT, onSession);
    return () => {
      mounted = false;
      window.removeEventListener(CUSTOMER_SESSION_EVENT, onSession);
    };
  }, []);

  function reset() {
    setName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setAddress('');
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

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setError(t('الرجاء إدخال بريد إلكتروني صحيح.'));
      return;
    }

    const cleanPhone = phone.trim().replace(/[\s\-().]/g, '');
    if (cleanPhone && !/^\+?\d{7,15}$/.test(cleanPhone)) {
      setError(t('الرجاء إدخال رقم جوال صحيح مع رمز الدولة (مثال: +966 5X XXX XXXX).'));
      return;
    }

    // If logged in, sync optional profile fields first.
    if (profile) {
      const upd = await updateProfile({
        fullName: name.trim() || undefined,
        phone: cleanPhone || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined
      });
      if (!upd.ok) {
        // Non-fatal: still send the inquiry with the logged-in email.
        setError(upd.error || t('تعذر تحديث الملف الشخصي، سيُرسل الطلب على أي حال.'));
      }
    }

    setSending(true);
    const payload = {
      name: name.trim(),
      phone: cleanPhone,
      email: cleanEmail,
      dest: destination,
      notes: notes.trim(),
      marketing,
      source: profile ? 'quote-form-logged-in' : 'quote-form'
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

    const waWindow = window.open('about:blank', '_blank');
    try {
      await submitCustomerInquiry({
        contactEmail: cleanEmail,
        packageSlug: destination,
        message: [
          payload.name ? 'الاسم: ' + payload.name : '',
          payload.phone ? 'الجوال: ' + payload.phone : '',
          payload.notes ? 'ملاحظات: ' + payload.notes : ''
        ]
          .filter(Boolean)
          .join(' | ')
      });
      await fetch(STORE_API + '/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      /* the lead continues through WhatsApp */
    }
    trackEvent('generate_lead', {
      form: 'travel_quote',
      category: 'travel',
      destination: payload.dest || ''
    });

    const waUrl = WHATSAPP + '?text=' + encodeURIComponent(whatsappMessage);
    if (waWindow) waWindow.location.href = waUrl;
    else window.open(waUrl, '_blank', 'noopener');
    setSending(false);
    setSuccess(true);
    reset();
  }

  async function handleLogin(_email: string) {
    const p = await fetchProfile();
    if (p) {
      setProfile(p);
      setEmail(p.email);
      setName(p.profile.fullName || '');
      setPhone(p.profile.phone || '');
      setAddress(p.profile.address || '');
      setNotes(p.profile.notes || '');
    }
    setAuthModalOpen(false);
    setError('');
  }

  return (
    <section id="quote" className="relative scroll-mt-24 overflow-hidden bg-ocean-900 py-20">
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
          <p className="mt-4 leading-relaxed text-sand-100/80">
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

          {!profile ? (
            // ---------- Logged out: single required email ----------
            <div className="space-y-4">
              <div>
                <label htmlFor="qEmail" className="mb-1 block text-[11px] font-bold text-ocean-500">
                  {t('البريد الإلكتروني (مطلوب)')}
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
                  className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="qDest" className="mb-1 block text-[11px] font-bold text-ocean-500">
                  {t('الوجهة المفضلة (اختياري)')}
                </label>
                <select
                  id="qDest"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                  className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {DESTINATIONS.map((option) => (
                    <option key={option} value={option}>
                      {t(option)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="qNotes" className="mb-1 block text-[11px] font-bold text-ocean-500">
                  {t('رغباتكم الخاصة (اختياري)')}
                </label>
                <textarea
                  id="qNotes"
                  rows={3}
                  placeholder={t('عدد الأيام، عدد الأشخاص، المناسبة (شهر عسل، عائلة، عمل)...')}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="flex items-start gap-2 text-sm text-ocean-600 mt-2">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50"
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  {t('تسجيل الدخول لربط الطلب بحسابكم')}
                </button>
                <span className="text-[10px] text-ocean-500">
                  {t('اختياري — يمكنكم الاستمرار كزائر')}
                </span>
              </div>
            </div>
          ) : (
            // ---------- Logged in: prefilled optional profile ----------
            <div className="space-y-4">
              <div>
                <label htmlFor="qEmail" className="mb-1 block text-[11px] font-bold text-ocean-500">
                  {t('البريد الإلكتروني')}
                </label>
                <input
                  id="qEmail"
                  type="email"
                  readOnly
                  autoComplete="email"
                  dir="ltr"
                  value={email}
                  className="w-full rounded-xl border border-line px-4 py-3 text-sm bg-sand-50 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="qName"
                    className="mb-1 block text-[11px] font-bold text-ocean-500"
                  >
                    {t('الاسم الكامل (اختياري)')}
                  </label>
                  <input
                    id="qName"
                    type="text"
                    autoComplete="name"
                    placeholder={t('أحمد السالم')}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="qPhone"
                    className="mb-1 block text-[11px] font-bold text-ocean-500"
                  >
                    {t('رقم الجوال (اختياري)')}
                  </label>
                  <input
                    id="qPhone"
                    type="tel"
                    autoComplete="tel"
                    dir="ltr"
                    placeholder="+966 5X XXX XXXX"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="qAddress"
                    className="mb-1 block text-[11px] font-bold text-ocean-500"
                  >
                    {t('العنوان (اختياري)')}
                  </label>
                  <input
                    id="qAddress"
                    type="text"
                    autoComplete="address-line1"
                    placeholder={t('شقة ١، برج XYZ، كوالالمبور')}
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="qNotes"
                    className="mb-1 block text-[11px] font-bold text-ocean-500"
                  >
                    {t('ملاحظاتكم (اختياري)')}
                  </label>
                  <textarea
                    id="qNotes"
                    rows={3}
                    placeholder={t('عدد الأيام، عدد الأشخاص، المناسبة (شهر عسل، عائلة، عمل)...')}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-line-soft flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2 text-emerald-600 font-semibold">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  {t('تغيير كلمة المرور: ')}
                  <span className="font-bold">
                    {profile.pwChangesRemainingToday} {t('بقيَت اليوم')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCpCurrent('');
                    setCpNew('');
                    setCpError('');
                    setCpSuccess('');
                    setChangePasswordOpen(true);
                  }}
                  className="underline text-emerald-600 text-sm font-bold"
                >
                  {t('تغيير')}
                </button>
              </div>

              <div className="flex items-start gap-2 text-sm text-ocean-600">
                <Info className="h-4 w-4 mt-0.5" aria-hidden="true" />
                <p className="text-[11px] leading-relaxed">
                  {t(
                    'الحساب اختياري — يمكنكم الاستمرار كزائر. يمكن تحديث أو مسح أي حقل اختياري في أي وقت.'
                  )}
                </p>
              </div>

              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    logoutCustomer();
                    setProfile(null);
                    setChecking(false);
                    reset();
                    setAuthModalOpen(false);
                  }}
                  className="text-xs font-bold text-ocean-500 underline hover:text-ocean-700"
                >
                  {t('تسجيل الخروج')}
                </button>
              </div>
            </div>
          )}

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

      {checking ? null : (
        <CustomerAuthModal
          locale={locale}
          open={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={handleLogin}
        />
      )}

      {/* Change password modal */}
      {changePasswordOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t('تغيير كلمة المرور')}
        >
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setChangePasswordOpen(false)}
            aria-hidden="true"
          />
          <div className="relative mx-auto w-full max-w-md rounded-2xl border border-line bg-white p-6 md:p-8 shadow-2xl">
            <h2 className="mb-6 font-display text-xl font-bold text-ocean-700">
              {t('تغيير كلمة المرور')}
            </h2>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setCpError('');
                setCpSuccess('');
                if (!cpCurrent || !cpNew) {
                  setCpError(t('الرجاء إدخال كلمتي المرور.'));
                  return;
                }
                if (cpNew.length < 8) {
                  setCpError(t('كلمة المرور الجديدة يجب أن تكون ٨ أحرف على الأقل.'));
                  return;
                }
                setCpLoading(true);
                changePassword(cpCurrent, cpNew).then((result) => {
                  setCpLoading(false);
                  if (!result.ok) {
                    setCpError(result.error || t('فشل تغيير كلمة المرور.'));
                    return;
                  }
                  setCpSuccess(t('تم تغيير كلمة المرور بنجاح.'));
                  setCpCurrent('');
                  setCpNew('');
                });
              }}
              noValidate
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="cpCurrent"
                  className="mb-1 block text-[11px] font-bold text-ocean-500"
                >
                  {t('كلمة المرور الحالية')}
                </label>
                <input
                  id="cpCurrent"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={cpCurrent}
                  onChange={(event) => setCpCurrent(event.target.value)}
                  className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="cpNew" className="mb-1 block text-[11px] font-bold text-ocean-500">
                  {t('كلمة المرور الجديدة')}
                </label>
                <input
                  id="cpNew"
                  type="password"
                  required
                  autoComplete="new-password"
                  minLength={8}
                  value={cpNew}
                  onChange={(event) => setCpNew(event.target.value)}
                  className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              {cpError && (
                <p className="text-sm font-bold text-red-600" role="alert">
                  {cpError}
                </p>
              )}
              {cpSuccess && (
                <p className="text-sm font-bold text-emerald-600" role="status">
                  {cpSuccess}
                </p>
              )}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={cpLoading}
                  className="w-full rounded-full bg-emerald-600 px-4 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {cpLoading ? t('جاري التغيير...') : t('تغيير كلمة المرور')}
                </button>
              </div>
              <p className="text-center text-xs text-ocean-500 mt-3">
                <button
                  type="button"
                  onClick={() => setChangePasswordOpen(false)}
                  className="underline text-emerald-600 font-bold"
                >
                  {t('إلغاء')}
                </button>
              </p>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
