'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, AlertCircle, Send, ArrowRight } from 'lucide-react';

const API_BASE = 'https://northstars.my/api/admin/auth';

// Cloudflare Turnstile site key - set via NEXT_PUBLIC_TURNSTILE_SITE_KEY (empty = widget disabled)
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

// Cloudflare Zero Trust Access login URL - set via NEXT_PUBLIC_CF_ACCESS_LOGIN_URL
// Example: https://your-team.cloudflareaccess.com/cdn-cgi/access/login?callback=https://northstars.my/admin/dashboard/
const CF_ACCESS_LOGIN_URL = process.env.NEXT_PUBLIC_CF_ACCESS_LOGIN_URL || '';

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
    title: 'تسجيل الدخول للإدارة',
    subtitle: 'Northstar Travel – لوحة الإدارة',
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
    adminOnly: 'مخصص لموظفي الإدارة فقط'
  },
  en: {
    title: 'Admin Login',
    subtitle: 'Northstar Travel – Administration Panel',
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
    adminOnly: 'Admin staff only'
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

  // If Cloudflare Zero Trust Access is configured, redirect to its login page
  // instead of showing the OTP form. Cloudflare handles authentication at the edge.
  useEffect(() => {
    if (CF_ACCESS_LOGIN_URL && typeof window !== 'undefined') {
      const callback = encodeURIComponent(window.location.origin + '/admin/dashboard/');
      const loginUrl = CF_ACCESS_LOGIN_URL.includes('?')
        ? CF_ACCESS_LOGIN_URL + '&callback=' + callback
        : CF_ACCESS_LOGIN_URL + '?callback=' + callback;
      window.location.href = loginUrl;
    }
  }, []);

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
      // Load Turnstile script dynamically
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
      // Store session token.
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
      }, 800);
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

  return (
    <main className="min-h-screen flex items-center justify-center bg-sand-100 pt-20 pb-10 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-4">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-ocean-900 mb-2">{t('title')}</h1>
          <p className="text-ocean-500 text-sm">{t('subtitle')}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-8 sm:p-10">
          {step === 'email' ? (
            <>
              <p className="mb-6 text-ocean-600 text-sm">{t('adminOnly')}</p>
              <form onSubmit={requestOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="adminEmail"
                    className="mb-2 block text-sm font-bold text-ocean-700"
                  >
                    {t('emailLabel')}
                  </label>
                  <input
                    id="adminEmail"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder={t('emailPlaceholder')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none dir-ltr"
                  />
                </div>
                <div ref={turnstileRef} className="my-4" />
                {error && (
                  <p className="text-sm font-bold text-red-600 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading || !turnstileToken}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-3.5 transition-colors disabled:opacity-60"
                >
                  {loading ? t('sending') : t('sendOtp')}{' '}
                  <Send className="h-5 w-5" aria-hidden="true" />
                </button>
              </form>
            </>
          ) : step === 'otp' ? (
            <>
              <p className="mb-6 text-ocean-600 text-sm">
                تم إرسال رمز التحقق إلى <strong className="text-ocean-900 dir-ltr">{email}</strong>
              </p>
              <form onSubmit={verifyOtp} className="space-y-4">
                <div>
                  <label htmlFor="adminOtp" className="mb-2 block text-sm font-bold text-ocean-700">
                    {t('otpLabel')}
                  </label>
                  <input
                    id="adminOtp"
                    type="text"
                    maxLength={6}
                    required
                    placeholder={t('otpPlaceholder')}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm font-mono font-bold text-center dir-ltr focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                {error && (
                  <p className="text-sm font-bold text-red-600 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    {error}
                  </p>
                )}
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={resendDisabled}
                    onClick={resendOtp}
                    className="text-sm font-bold text-ocean-500 hover:text-emerald-600 disabled:text-ocean-300"
                  >
                    {resendDisabled ? `إعادة الإرسال (${resendCountdown}s)` : t('resendOtp')}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || otp.length !== 6}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-3.5 transition-colors disabled:opacity-60"
                  >
                    {loading ? t('loggingIn') : t('verifyOtp')}{' '}
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-4">
                <ArrowRight className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="font-display font-bold text-xl text-ocean-900 mb-2">
                تم تسجيل الدخول بنجاح
              </h2>
              <p className="text-ocean-500 text-sm mb-6">
                يرجى الانتظار لتوجيهك إلى لوحة الإدارة...
              </p>
              <a
                href="/admin/dashboard/"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-3 transition-colors"
              >
                الانتقال إلى لوحة الإدارة <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-center gap-3">
          <button
            onClick={() => setLang('ar')}
            className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
              lang === 'ar'
                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                : 'bg-white text-ocean-600 border-emerald-200'
            }`}
          >
            AR
          </button>
          <button
            onClick={() => setLang('en')}
            className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
              lang === 'en'
                ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                : 'bg-white text-ocean-600 border-emerald-200'
            }`}
          >
            EN
          </button>
          <a href="/" className="text-sm font-bold text-ocean-500 hover:text-emerald-600">
            {t('backToSite')}
          </a>
        </div>
      </div>
    </main>
  );
}
