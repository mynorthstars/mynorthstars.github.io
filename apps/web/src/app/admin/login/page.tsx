'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Database,
  KeyRound,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Users
} from 'lucide-react';

const API_BASE = (process.env.NEXT_PUBLIC_ADMIN_API || 'https://alyafie.my/api/admin') + '/auth';

// Cloudflare Turnstile site key - set via NEXT_PUBLIC_TURNSTILE_SITE_KEY.
// Turnstile keys are strings starting with "0x"; anything else disables the
// widget instead of crashing it with an invalid "sitekey" parameter.
const RAW_TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const TURNSTILE_SITE_KEY =
  typeof RAW_TURNSTILE_KEY === 'string' && /^0x[0-9A-Za-z_-]+$/.test(RAW_TURNSTILE_KEY)
    ? RAW_TURNSTILE_KEY
    : '';
const LOGO_URL = '/brand/alyafie-group-mark-light.png';

declare global {
  interface Window {
    turnstile?: {
      render: (
        element: HTMLElement | string,
        options: {
          siteKey: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => number;
      reset: (widgetId: number | HTMLElement) => void;
    };
  }
}

const TR = {
  ar: {
    brand: 'Alyafie Group',
    title: 'تسجيل الدخول للإدارة',
    subtitle: 'بوابة الإدارة والموظفين',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'sarah أو sarah@northstars.my أو sarah@alyafie.my',
    emailHint: 'اكتب الاسم فقط للبريد @northstars.my، أو البريد الكامل مثل sarah@alyafie.my',
    otpLabel: 'رمز التحقق (6 أرقام)',
    otpPlaceholder: 'أدخل الرمز الذي وصلك',
    sendOtp: 'إرسال رمز التحقق',
    verifyOtp: 'تحقق ودخول',
    resendOtp: 'إعادة الإرسال',
    loggingIn: 'جاري الدخول...',
    sending: 'جاري الإرسال...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    invalidOtp: 'رمز التحقق غير صحيح أو منتهي الصلاحية.',
    otpExpired: 'انتهت صلاحية الرمز. اطلب رمزًا جديدًا.',
    ipBlocked: 'عنوان IP الخاص بك غير مسموح له بالوصول إلى لوحة الإدارة.',
    rateLimited: 'محاولات كثيرة – انتظر قليلًا ثم أعد المحاولة.',
    turnstileFailed: 'فشل التحقق الأمني. أعد المحاولة.',
    missingCredentials: 'يرجى إدخال البريد الإلكتروني والرمز.',
    locked:
      'تم قفل الحساب مؤقتًا بعد محاولات خاطئة متكررة. حاول بعد ١٥ دقيقة أو اطلب من المدير العام فتح القفل.',
    backToSite: 'العودة للموقع',
    adminOnly: 'مخصص لموظفي الإدارة فقط',
    sentTo: 'تم إرسال رمز التحقق إلى',
    successTitle: 'تم تسجيل الدخول بنجاح',
    successNote: 'يرجى الانتظار لتوجيهك إلى لوحة الإدارة...',
    goDashboard: 'الانتقال إلى لوحة الإدارة',
    featureRbac: 'صلاحيات حسب الدور',
    featureOtp: 'دخول عبر رمز OTP',
    featureData: 'قاعدة بيانات D1',
    featureSecure: 'محمي ومراقب'
  },
  en: {
    brand: 'Alyafie Group',
    title: 'Admin Login',
    subtitle: 'Admin & Staff Portal',
    emailLabel: 'Email Address',
    emailPlaceholder: 'sarah or sarah@northstars.my or sarah@alyafie.my',
    emailHint: 'Type just the name for @northstars.my, or the full email such as sarah@alyafie.my',
    otpLabel: 'Verification Code (6 digits)',
    otpPlaceholder: 'Enter the code you received',
    sendOtp: 'Send Verification Code',
    verifyOtp: 'Verify & Login',
    resendOtp: 'Resend Code',
    loggingIn: 'Logging in...',
    sending: 'Sending...',
    error: 'An error occurred. Please try again.',
    invalidOtp: 'Invalid or expired verification code.',
    otpExpired: 'The code expired. Request a new one.',
    ipBlocked: 'Your IP address is not allowed to access the admin panel.',
    rateLimited: 'Too many attempts – wait a moment and try again.',
    turnstileFailed: 'Security verification failed. Try again.',
    missingCredentials: 'Enter your email and the verification code.',
    locked:
      'Account temporarily locked after repeated wrong codes. Try again in 15 minutes or ask a super admin to unlock it.',
    backToSite: 'Back to website',
    adminOnly: 'Admin staff only',
    sentTo: 'Verification code sent to',
    successTitle: 'Logged in successfully',
    successNote: 'Redirecting you to the admin dashboard...',
    goDashboard: 'Go to admin dashboard',
    featureRbac: 'Role-based access',
    featureOtp: 'OTP login',
    featureData: 'D1 database',
    featureSecure: 'Monitored & secured'
  }
};

type Step = 'email' | 'otp' | 'success';

export default function AdminLogin() {
  const router = useRouter();
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [step, setStep] = useState<Step>('email');
  // Shorthand: a bare name ("sarah") resolves to sarah@northstars.my.
  // Any value containing "@" is treated as the full email address.
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  /** Map API error codes to localized messages. */
  const errorMessage = (code: string) => {
    if (code === 'account_locked') return t('locked');
    if (code === 'otp_expired') return t('otpExpired');
    if (code === 'invalid_otp') return t('invalidOtp');
    if (code === 'ip_not_allowed') return t('ipBlocked');
    if (code === 'rate_limited') return t('rateLimited');
    if (code === 'turnstile_failed' || code === 'turnstile_required') return t('turnstileFailed');
    if (code === 'missing_credentials') return t('missingCredentials');
    return code || t('error');
  };

  /** "sarah" → sarah@northstars.my; "x@gmail.com" stays unchanged. */
  const resolveEmail = (input: string) => {
    const value = input.trim();
    return value.includes('@') ? value : value ? value + '@northstars.my' : '';
  };

  useEffect(() => {
    if (step === 'email') emailRef.current?.focus();
  }, [step]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setInterval(() => setResendCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
      return () => clearInterval(timer);
    }
  }, [resendCountdown]);

  // Initialize Turnstile widget after mount (skipped when no site key is configured)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!TURNSTILE_SITE_KEY) return;
    if (window.turnstile) {
      renderTurnstile();
    } else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => renderTurnstile();
      document.head.appendChild(script);
    }
  }, []);

  const renderTurnstile = () => {
    if (!TURNSTILE_SITE_KEY || !turnstileRef.current || !window.turnstile) return;
    window.turnstile.render(turnstileRef.current, {
      siteKey: TURNSTILE_SITE_KEY,
      callback: (token: string) => {
        setTurnstileToken(token);
        setError('');
      },
      'expired-callback': () => {
        setTurnstileToken(null);
      },
      'error-callback': () => {
        setTurnstileToken(null);
        setError('التحقق فشل، يُرجى المحاولة مرة أخرى. / Verification failed, please try again.');
      }
    });
  };

  const resetTurnstile = () => {
    if (window.turnstile && turnstileRef.current) {
      window.turnstile.reset(turnstileRef.current);
    }
    setTurnstileToken(null);
  };

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const resolved = resolveEmail(email);
    if (!resolved || !resolved.includes('@') || !resolved.includes('.')) {
      setError(
        lang === 'ar'
          ? 'الرجاء إدخال اسم أو بريد إلكتروني صحيح.'
          : 'Please enter a valid name or email address.'
      );
      return;
    }
    setEmail(resolved);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resolved, turnstile_token: turnstileToken })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(errorMessage(data.error));
        setLockedUntil(data.error === 'account_locked' ? data.locked_until || '' : null);
        resetTurnstile();
        return;
      }
      setStep('otp');
      if (data.email_sent) {
        setResendCountdown(60);
        setResendDisabled(true);
      }
    } catch {
      setError(t('error'));
      resetTurnstile();
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/verify-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        // Empty OTP boxes are stored as spaces so positions stay fixed.
        body: JSON.stringify({
          email,
          otp: otp.replace(/\s/g, ''),
          turnstile_token: turnstileToken
        })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(errorMessage(data.error));
        setLockedUntil(data.error === 'account_locked' ? data.locked_until || '' : null);
        resetTurnstile();
        return;
      }
      // The session is now an HttpOnly cookie set by the Worker response;
      // only the non-sensitive UI cache goes into localStorage.
      try {
        localStorage.removeItem('ns_admin_token');
        localStorage.setItem('ns_admin_user', JSON.stringify(data.user));
        localStorage.setItem('ns_admin_expires', data.expires_at || '');
      } catch {
        /* storage unavailable */
      }
      setStep('success');
      setTimeout(() => {
        router.replace('/admin/dashboard/');
      }, 900);
    } catch {
      setError(t('error'));
      resetTurnstile();
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (resendDisabled) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstile_token: turnstileToken })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setResendCountdown(60);
        setResendDisabled(true);
      } else {
        setError(errorMessage(data.error));
        setLockedUntil(data.error === 'account_locked' ? data.locked_until || '' : null);
      }
    } catch {
      setError(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: ShieldCheck, label: t('featureRbac') },
    { icon: KeyRound, label: t('featureOtp') },
    { icon: Database, label: t('featureData') },
    { icon: Users, label: t('featureSecure') }
  ];

  return (
    <main
      className="relative min-h-screen flex items-center justify-center px-4 py-10"
      style={{
        backgroundImage:
          "linear-gradient(160deg, rgba(13,18,48,0.92) 0%, rgba(9,47,44,0.88) 55%, rgba(13,18,48,0.95) 100%), url('/travel/hero-kl.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <div className="relative z-10 w-full max-w-4xl">
        <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-center">
          {/* Brand panel */}
          <section className="text-center md:text-start">
            <div className="mb-5 inline-flex items-center justify-center rounded-2xl bg-white p-3 shadow-lg md:mb-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO_URL} alt={t('brand')} className="h-12 w-auto" />
            </div>
            <h1 className="font-display text-3xl font-extrabold text-white mb-2 md:text-4xl">
              {t('title')}
            </h1>
            <p className="mb-6 text-sm font-semibold text-sand-100 md:text-base">{t('subtitle')}</p>
            <ul className="grid grid-cols-2 gap-2.5 text-start sm:grid-cols-2">
              {features.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-bold text-ocean-900 shadow-md"
                >
                  <Icon className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </section>

          {/* Login card */}
          <section className="rounded-3xl border border-white/40 bg-white/95 p-7 shadow-2xl backdrop-blur sm:p-9">
            {step === 'email' ? (
              <>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-ocean-900">{t('title')}</h2>
                    <p className="text-xs text-ocean-500">{t('adminOnly')}</p>
                  </div>
                </div>
                <form onSubmit={requestOtp} className="space-y-4">
                  <div>
                    <label
                      htmlFor="adminEmail"
                      className="mb-2 block text-sm font-bold text-ocean-700"
                    >
                      {t('emailLabel')}
                    </label>
                    <div className="relative">
                      <Mail
                        className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-red-500"
                        aria-hidden="true"
                      />
                      <input
                        id="adminEmail"
                        ref={emailRef}
                        type="text"
                        inputMode="email"
                        autoComplete="email"
                        required
                        placeholder={t('emailPlaceholder')}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        dir="ltr"
                        className="w-full rounded-xl border-2 border-red-400 bg-red-50/40 px-4 py-3 ps-10 text-sm font-semibold text-ocean-900 placeholder:font-normal placeholder:text-ocean-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-100"
                      />
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-ocean-500">
                      {t('emailHint')}
                    </p>
                  </div>
                  <div ref={turnstileRef} className="my-2" />
                  {error && (
                    <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-600">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {error}
                    </p>
                  )}
                  {lockedUntil ? <LockCountdown until={lockedUntil} lang={lang} /> : null}
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {loading ? t('sending') : t('sendOtp')}
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </>
            ) : step === 'otp' ? (
              <>
                <div className="mb-6 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <KeyRound className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-ocean-900">
                      {t('otpLabel')}
                    </h2>
                    <p className="text-xs text-ocean-500">
                      {t('sentTo')}{' '}
                      <span dir="ltr" className="font-bold text-ocean-700">
                        {email}
                      </span>
                    </p>
                  </div>
                </div>
                <form onSubmit={verifyOtp} className="space-y-4">
                  <OtpBoxes value={otp} onChange={setOtp} dir="ltr" label={t('otpLabel')} />
                  {error && (
                    <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-600">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {error}
                    </p>
                  )}
                  {lockedUntil ? <LockCountdown until={lockedUntil} lang={lang} /> : null}
                  <button
                    type="submit"
                    disabled={loading || otp.replace(/\s/g, '').length !== 6}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {loading ? t('loggingIn') : t('verifyOtp')}
                    <ArrowRight
                      className={`h-4 w-4 ${dir === 'rtl' ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                  <div className="flex items-center justify-between text-sm">
                    <button
                      type="button"
                      onClick={() => setStep('email')}
                      className="font-bold text-ocean-400 hover:text-ocean-600"
                    >
                      {t('emailLabel')}
                    </button>
                    <button
                      type="button"
                      disabled={resendDisabled}
                      onClick={resendOtp}
                      className="font-bold text-emerald-600 hover:text-emerald-700 disabled:text-ocean-300"
                    >
                      {resendDisabled ? `${t('resendOtp')} (${resendCountdown}s)` : t('resendOtp')}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="py-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Check className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mb-2 font-display text-xl font-bold text-ocean-900">
                  {t('successTitle')}
                </h2>
                <p className="mb-6 text-sm text-ocean-500">{t('successNote')}</p>
                <a
                  href="/admin/dashboard/"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  {t('goDashboard')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </section>
        </div>

        {/* Footer controls */}
        <div className="mt-8 flex items-center justify-center gap-3" dir="ltr">
          <div className="flex overflow-hidden rounded-full border border-white/40">
            <button
              onClick={() => setLang('ar')}
              className={`px-3.5 py-1.5 text-xs font-bold transition-colors ${
                lang === 'ar'
                  ? 'bg-gold-400 text-ocean-900'
                  : 'bg-ocean-900 text-white hover:bg-ocean-800'
              }`}
            >
              AR
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-3.5 py-1.5 text-xs font-bold transition-colors ${
                lang === 'en'
                  ? 'bg-gold-400 text-ocean-900'
                  : 'bg-ocean-900 text-white hover:bg-ocean-800'
              }`}
            >
              EN
            </button>
          </div>
          <a
            href="/"
            className="rounded-full bg-ocean-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-ocean-800"
          >
            {t('backToSite')}
          </a>
        </div>
      </div>
    </main>
  );
}

/** Minutes remaining until a locked account unlocks (updates every 30s). */
function LockCountdown({ until, lang }: { until: string; lang: 'ar' | 'en' }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const ms = now && until ? new Date(until).getTime() - now : 0;
  if (!until || ms <= 0) return null;
  const minutes = Math.ceil(ms / 60000);
  return (
    <p className="text-xs font-bold text-red-500" role="status">
      {lang === 'ar'
        ? `متبقٍ ${minutes} دقيقة على فتح القفل`
        : `${minutes} min until the account unlocks`}
    </p>
  );
}

/** Six single-digit OTP boxes with auto-advance, backspace and paste support. */
function OtpBoxes({
  value,
  onChange,
  dir,
  label
}: {
  value: string;
  onChange: (value: string) => void;
  dir: 'ltr' | 'rtl';
  label: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const setDigit = (index: number, digit: string) => {
    // Spaces keep empty slots in place, so correcting an earlier digit never
    // shifts the digits after it. The caller strips them before sending.
    const digits = value.slice(0, 6).split('');
    while (digits.length < 6) digits.push(' ');
    digits[index] = digit || ' ';
    onChange(digits.join(''));
  };

  const handleChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    setDigit(index, digit);
    if (digit && index < 5) refs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    onChange(pasted);
    const next = Math.min(pasted.length, 5);
    refs.current[next]?.focus();
  };

  return (
    <div className="flex items-center justify-center gap-2" dir={dir}>
      {Array.from({ length: 6 }).map((_, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          aria-label={`${label} ${index + 1}`}
          value={value[index] ?? ''}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className="h-12 w-11 rounded-xl border-2 border-line bg-sand-50 text-center font-mono text-lg font-bold text-ocean-900 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100"
        />
      ))}
    </div>
  );
}
