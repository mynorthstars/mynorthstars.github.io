'use client';

import { useState } from 'react';

import { X, Mail, Lock, User, ArrowRight, Info } from 'lucide-react';

import { loginCustomer, registerCustomer } from '@/lib/customer-api';
import { translate, type Locale } from '@northstars/i18n';

interface CustomerAuthModalProps {
  locale: Locale;
  open: boolean;
  onClose: () => void;
  onAuthenticated: (email: string) => void;
}

export function CustomerAuthModal({
  locale,
  open,
  onClose,
  onAuthenticated
}: CustomerAuthModalProps) {
  const t = (source: string) => translate(source, locale);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!email || !email.includes('@')) {
      setError(t('الرجاء إدخال بريد إلكتروني صحيح.'));
      return;
    }
    if (!password || password.length < 8) {
      setError(t('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.'));
      return;
    }
    setLoading(true);
    try {
      if (mode === 'register') {
        const result = await registerCustomer(email, password);
        if (!result.ok) {
          setError(result.error || t('فشل إنشاء الحساب.'));
          setLoading(false);
          return;
        }
        setRecoveryCode(result.recoveryCode || '');
        setMode('login'); // fall through to login after registering
      }
      const result = await loginCustomer(email, password);
      if (!result.ok) {
        setError(result.error || t('فشل تسجيل الدخول.'));
        setLoading(false);
        return;
      }
      onClose();
      onAuthenticated(result.user!.email);
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={t('تسجيل الدخول / إنشاء حساب')}
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative mx-auto w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-6 md:p-8 shadow-2xl"
        tabIndex={-1}
        style={{ outline: 'none' }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-bold text-ocean-700">
            {mode === 'register' ? t('إنشاء حساب جديد') : t('تسجيل الدخول')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-ocean-400 hover:text-ocean-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={submit} noValidate className="space-y-4">
          <div>
            <label htmlFor="camEmail" className="mb-1 block text-[11px] font-bold text-ocean-400">
              {t('البريد الإلكتروني')}
            </label>
            <input
              id="camEmail"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="camPassword" className="mb-1 block text-[11px] font-bold text-ocean-400">
              {t('كلمة المرور')}
            </label>
            <input
              id="camPassword"
              type="password"
              required
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {mode === 'register' && (
            <p className="text-xs text-ocean-500">
              {t('عند الإنشاء سيُعرض رمز استعادة مرة واحدة — احفظه في مكان آمن.')}
            </p>
          )}

          {recoveryCode && (
            <div className="rounded-xl border border-gold-200 bg-gold-50 p-4">
              <p className="mb-2 text-sm font-bold text-gold-700">
                {t('رمز الاستعادة — احفظوه في مكان آمن')}
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={recoveryCode}
                  className="flex-1 rounded-lg border border-gold-300 bg-white px-3 py-2 text-sm font-mono text-gold-800 select-all"
                />
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(recoveryCode)}
                  className="rounded-lg bg-gold-400 px-3 py-2 text-xs font-bold text-ocean-900 hover:bg-gold-500"
                >
                  {t('نسخ')}
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm font-bold text-red-600" role="alert">
              {error}
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-emerald-600 px-4 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading
                ? t('جاري المعالجة...')
                : mode === 'register'
                ? t('إنشاء حساب')
                : t('تسجيل الدخول')}
            </button>
          </div>

          <p className="text-center text-xs text-ocean-500">
            {mode === 'register'
              ? t('لديك حساب؟ ') + (
                  <span
                    onClick={() => setMode('login')}
                    className="underline font-bold text-emerald-600 cursor-pointer"
                  >
                    {t('تسجيل الدخول')}
                  </span>
                )
              : t('ليس لديك حساب؟ ') + (
                  <span
                    onClick={() => setMode('register')}
                    className="underline font-bold text-emerald-600 cursor-pointer"
                  >
                    {t('إنشاء حساب جديد')}
                  </span>
                )}
          </p>
        </form>

        <div className="mt-6 pt-4 border-t border-emerald-100 flex items-center gap-2">
          <Info className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          <p className="text-xs text-ocean-500">
            {t('التسجيل اختياري — يمكنكم الاستمرار كزائر بدون حساب.')}
          </p>
        </div>
      </div>
    </div>
  );
}
