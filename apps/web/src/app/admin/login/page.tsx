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

const API_BASE = 'https://northstars.my/api/admin/auth';

// Cloudflare Turnstile site key - set via NEXT_PUBLIC_TURNSTILE_SITE_KEY (empty = widget disabled)
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const LOGO_URL = '/brand/logo.png';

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
    brand: 'NorthStars Group',
    title: 'تسجيل الدخول للإدارة',
    subtitle: 'بوابة الإدارة والموظفين',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'admin@northstars.my',
    otpLabel: 'رمز التحقق (6 أرقام)',
    otpPlaceholder: 'أدخل الرمز الذي وصلك',
    sendOtp: 'إرسال رمز التحقق',
    verifyOtp: 'تحقق ودخول',
    resendOtp: 'إعادة الإرسال',
    loggingIn: 'جاري الدخول...',
    sending: 'جاري الإرسال...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    invalidOtp: 'رمز التحقق غير صحيح أو منتهي الصلاحية.',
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
    brand: 'NorthStars Group',
    title: 'Admin Login',
    subtitle: 'Admin & Staff Portal',
    emailLabel: 'Email Address',
    emailPlaceholder: 'admin@northstars.my',
    otpLabel: 'Verification Code (6 digits)',
    otpPlaceholder: 'Enter the code you received',
    sendOtp: 'Send Verification Code',
    verifyOtp: 'Verify & Login',
    resendOtp: 'Resend Code',
    loggingIn: 'Logging in...',
    sending: 'Sending...',
    error: 'An error occurred. Please try again.',
    invalidOtp: 'Invalid or expired verification code.',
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
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendDisabled, setResendDisabled] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError('يُرجى إكمال التحقق من Turnstile. / Please complete Turnstile verification.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstile_token: turnstileToken })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || t('error'));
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, turnstile_token: turnstileToken })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || t('invalidOtp'));
        resetTurnstile();
        return;
      }
      if (data.token) {
        try {
          localStorage.setItem('ns_admin_token', data.token);
          localStorage.setItem('ns_admin_user', JSON.stringify(data.user));
        } catch {
          /* storage unavailable */
        }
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
        setError(data.error || t('error'));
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
            <div className="mb-5 inline-flex items-center justify-center rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur md:mb-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO_URL} alt={t('brand')} className="h-12 w-auto" />
            </div>
            <h1 className="font-display text-3xl font-extrabold text-white mb-2 md:text-4xl">
              {t('title')}
            </h1>
            <p className="mb-6 text-sm text-sand-100/70 md:text-base">{t('subtitle')}</p>
            <ul className="grid grid-cols-2 gap-2.5 text-start sm:grid-cols-2">
              {features.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-bold text-sand-100/85 backdrop-blur"
                >
                  <Icon className="h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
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
                    <label htmlFor="adminEmail" className="mb-2 block text-sm font-bold text-ocean-700">
                      {t('emailLabel')}
                    </label>
                    <div className="relative">
                      <Mail
                        className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ocean-400"
                        aria-hidden="true"
                      />
                      <input
                        id="adminEmail"
                        type="email"
                        autoComplete="email"
                        required
                        placeholder={t('emailPlaceholder')}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        dir="ltr"
                        className="w-full rounded-xl border border-emerald-200 bg-white px-4 py-3 ps-10 text-sm text-ocean-900 placeholder:text-ocean-300 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                      />
                    </div>
                  </div>
                  <div ref={turnstileRef} className="my-2" />
                  {error && (
                    <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-600">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={loading || (!!TURNSTILE_SITE_KEY && !turnstileToken)}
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
                    <h2 className="font-display text-lg font-bold text-ocean-900">{t('otpLabel')}</h2>
                    <p className="text-xs text-ocean-500">
                      {t('sentTo')} <span dir="ltr" className="font-bold text-ocean-700">{email}</span>
                    </p>
                  </div>
                </div>
                <form onSubmit={verifyOtp} className="space-y-4">
                  <OtpBoxes value={otp} onChange={setOtp} dir="ltr" />
                  {error && (
                    <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-600">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {error}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {loading ? t('loggingIn') : t('verifyOtp')}
                    <ArrowRight className={`h-4 w-4 ${dir === 'rtl' ? 'rotate-180' : ''}`} aria-hidden="true" />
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
                      {resendDisabled
                        ? `${t('resendOtp')} (${resendCountdown}s)`
                        : t('resendOtp')}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="py-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Check className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mb-2 font-display text-xl font-bold text-ocean-900">{t('successTitle')}</h2>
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
          <div className="flex overflow-hidden rounded-full border border-white/20">
            <button
              onClick={() => setLang('ar')}
              className={`px-3.5 py-1.5 text-xs font-bold transition-colors ${
                lang === 'ar' ? 'bg-gold-400 text-ocean-900' : 'bg-white/10 text-sand-100 hover:bg-white/20'
              }`}
            >
              AR
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-3.5 py-1.5 text-xs font-bold transition-colors ${
                lang === 'en' ? 'bg-gold-400 text-ocean-900' : 'bg-white/10 text-sand-100 hover:bg-white/20'
              }`}
            >
              EN
            </button>
          </div>
          <a href="/" className="text-xs font-bold text-sand-100/70 hover:text-white">
            {t('backToSite')}
          </a>
        </div>
      </div>
    </main>
  );
}

/** Six single-digit OTP boxes with auto-advance, backspace and paste support. */
function OtpBoxes({
  value,
  onChange,
  dir
}: {
  value: string;
  onChange: (value: string) => void;
  dir: 'ltr' | 'rtl';
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const setDigit = (index: number, digit: string) => {
    const digits = value.padEnd(6, ' ').split('');
    digits[index] = digit || ' ';
    onChange(digits.join('').replace(/\s/g, '').slice(0, 6));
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
          aria-label={`OTP digit ${index + 1}`}
          value={value[index] ?? ''}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className="h-12 w-11 rounded-xl border border-emerald-200 bg-white text-center font-mono text-lg font-bold text-ocean-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
        />
      ))}
    </div>
  );
}
