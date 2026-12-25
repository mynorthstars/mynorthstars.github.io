'use client';

import { useState } from 'react';

import { Info, X } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import {
  loginCustomer,
  recoverCustomer,
  registerCustomer,
  requestPasswordResetOtp,
  resetPasswordWithOtp
} from '@/lib/customer-api';

interface CustomerAuthModalProps {
  locale: Locale;
  open: boolean;
  onClose: () => void;
  onAuthenticated: (email: string) => void;
}

type Mode = 'login' | 'register' | 'recover' | 'forgot';
type Screen = 'form' | 'register-done' | 'recover-done';
type ForgotStep = 'email' | 'code' | 'done';

const INPUT =
  'w-full rounded-xl border border-line px-4 py-3 text-sm transition-colors hover:border-line focus:border-emerald-600 focus:outline-none';
const LABEL = 'mb-1 block text-[11px] font-bold text-ocean-600';

export function CustomerAuthModal({
  locale,
  open,
  onClose,
  onAuthenticated
}: CustomerAuthModalProps) {
  const t = (source: string) => translate(source, locale);
  const [mode, setMode] = useState<Mode>('login');
  const [screen, setScreen] = useState<Screen>('form');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [forgotStep, setForgotStep] = useState<ForgotStep>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');

  const errorMessage = (code: string) => {
    switch (code) {
      case 'invalid_email':
        return t('الرجاء إدخال بريد إلكتروني صحيح.');
      case 'password_too_short':
        return t('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.');
      case 'email_in_use':
        return t('هذا البريد مسجل مسبقًا. سجّلوا الدخول.');
      case 'invalid_credentials':
        return t('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      case 'too_many_attempts':
        return t('محاولات كثيرة — حاولوا بعد قليل.');
      case 'invalid_recovery_code':
        return t('رمز الاستعادة غير صحيح.');
      case 'invalid_or_expired':
        return t('رمز غير صحيح أو منتهي الصلاحية.');
      case 'missing_fields':
        return t('يرجى تعبئة جميع الحقول.');
      case 'network':
        return t('تعذّر الاتصال. حاولوا مرة أخرى.');
      default:
        return code || t('حدث خطأ، يُرجى المحاولة مرة أخرى.');
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setScreen('form');
    setError('');
    setPassword('');
    setRecoveryInput('');
    setNewPassword('');
    setRecoveryCode('');
    setCopied(false);
    setForgotStep('email');
    setForgotEmail('');
    setForgotCode('');
    setForgotNewPassword('');
  };

  const startForgot = () => {
    setMode('forgot');
    setScreen('form');
    setError('');
    setForgotStep('email');
    setForgotEmail('');
    setForgotCode('');
    setForgotNewPassword('');
  };

  const finishLogin = (accountEmail: string) => {
    setEmail(accountEmail);
    setPassword('');
    setError('');
    onClose();
    onAuthenticated(accountEmail);
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (mode === 'forgot') {
      await submitForgot();
      return;
    }

    if (!email || !email.includes('@')) {
      setError(t('الرجاء إدخال بريد إلكتروني صحيح.'));
      return;
    }
    if (mode === 'login' || mode === 'register') {
      if (!password || password.length < 8) {
        setError(t('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.'));
        return;
      }
    } else {
      if (!recoveryInput.trim()) {
        setError(t('يرجى تعبئة جميع الحقول.'));
        return;
      }
      if (!newPassword || newPassword.length < 8) {
        setError(t('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.'));
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const result = await registerCustomer(email, password);
        if (!result.ok) {
          setError(errorMessage(result.error || ''));
          return;
        }
        setRecoveryCode(result.recoveryCode || '');
        setScreen('register-done');
        return;
      }
      if (mode === 'recover') {
        const result = await recoverCustomer(email, recoveryInput, newPassword);
        if (!result.ok) {
          setError(errorMessage(result.error || ''));
          return;
        }
        setRecoveryCode(result.recoveryCode || '');
        setPassword('');
        setRecoveryInput('');
        setNewPassword('');
        setScreen('recover-done');
        return;
      }
      const result = await loginCustomer(email, password);
      if (!result.ok) {
        setError(errorMessage(result.error || ''));
        return;
      }
      finishLogin(result.user!.email);
    } finally {
      setLoading(false);
    }
  }

  /** Two-step forgot password: email → code + new password. */
  async function submitForgot() {
    setError('');
    if (forgotStep === 'email') {
      if (!forgotEmail || !forgotEmail.includes('@')) {
        setError(t('الرجاء إدخال بريد إلكتروني صحيح.'));
        return;
      }
      setLoading(true);
      try {
        const result = await requestPasswordResetOtp(forgotEmail);
        if (!result.ok) {
          setError(errorMessage(result.error || ''));
          return;
        }
        setForgotStep('code');
      } finally {
        setLoading(false);
      }
      return;
    }
    if (forgotStep === 'code') {
      if (!/^\d{6}$/.test(forgotCode)) {
        setError(t('الرجاء إدخال رمز التحقق من ٦ أرقام.'));
        return;
      }
      if (!forgotNewPassword || forgotNewPassword.length < 8) {
        setError(t('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.'));
        return;
      }
      setLoading(true);
      try {
        const result = await resetPasswordWithOtp(forgotEmail, forgotCode, forgotNewPassword);
        if (!result.ok) {
          setError(errorMessage(result.error || ''));
          return;
        }
        setForgotStep('done');
      } finally {
        setLoading(false);
      }
    }
  }

  async function continueAfterRegister() {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const result = await loginCustomer(email, password);
      if (!result.ok) {
        setError(errorMessage(result.error || ''));
        setMode('login');
        setScreen('form');
        return;
      }
      finishLogin(result.user!.email);
    } finally {
      setLoading(false);
    }
  }

  async function copyRecovery() {
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('تسجيل الدخول / إنشاء حساب')}
    >
      <div
        className="fixed inset-0 bg-ocean-900/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative mx-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-2xl md:p-8"
        tabIndex={-1}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ocean-700">
            {screen === 'recover-done'
              ? t('استعادة كلمة المرور')
              : screen === 'register-done'
                ? t('تم إنشاء الحساب')
                : mode === 'register'
                  ? t('إنشاء حساب جديد')
                  : mode === 'recover'
                    ? t('استعادة كلمة المرور')
                    : t('تسجيل الدخول')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('إغلاق')}
            className="rounded-full p-1 text-ocean-500 transition-colors hover:bg-sand-100 hover:text-ocean-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {screen === 'register-done' ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ocean-600">
              {t('عند الإنشاء سيُعرض رمز استعادة مرة واحدة — احفظه في مكان آمن.')}
            </p>
            <div className="rounded-xl border border-gold-400 bg-gold-50 p-4">
              <p className="mb-2 text-sm font-bold text-gold-700">
                {t('رمز الاستعادة — احفظوه في مكان آمن')}
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={recoveryCode}
                  aria-label={t('رمز الاستعادة')}
                  className="flex-1 select-all rounded-lg border border-gold-500 bg-white px-3 py-2 font-mono text-sm text-gold-800"
                />
                <button
                  type="button"
                  onClick={() => void copyRecovery()}
                  className="rounded-lg bg-gold-400 px-3 py-2 text-xs font-bold text-ocean-900 transition-colors hover:bg-gold-500"
                >
                  {copied ? t('تم النسخ') : t('نسخ')}
                </button>
              </div>
            </div>
            {error ? (
              <p className="text-sm font-bold text-red-600" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="button"
              disabled={loading}
              onClick={() => void continueAfterRegister()}
              className="w-full rounded-full bg-emerald-600 px-4 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? t('جاري المعالجة...') : t('متابعة وتسجيل الدخول')}
            </button>
          </div>
        ) : screen === 'recover-done' ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ocean-600">
              {t('تم تغيير كلمة المرور — احفظوا رمز الاستعادة الجديد')}
            </p>
            <div className="rounded-xl border border-gold-400 bg-gold-50 p-4">
              <p className="mb-2 text-sm font-bold text-gold-700">{t('رمز الاستعادة الجديد')}</p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={recoveryCode}
                  aria-label={t('رمز الاستعادة')}
                  className="flex-1 select-all rounded-lg border border-gold-500 bg-white px-3 py-2 font-mono text-sm text-gold-800"
                />
                <button
                  type="button"
                  onClick={() => void copyRecovery()}
                  className="rounded-lg bg-gold-400 px-3 py-2 text-xs font-bold text-ocean-900 transition-colors hover:bg-gold-500"
                >
                  {copied ? t('تم النسخ') : t('نسخ')}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full rounded-full bg-emerald-600 px-4 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700"
            >
              {t('العودة لتسجيل الدخول')}
            </button>
          </div>
        ) : mode === 'forgot' && forgotStep === 'done' ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ocean-600">
              {t('تم إعادة تعيين كلمة المرور. يمكنكم تسجيل الدخول الآن.')}
            </p>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full rounded-full bg-emerald-600 px-4 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700"
            >
              {t('العودة لتسجيل الدخول')}
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={submit} noValidate className="space-y-4">
              {mode !== 'forgot' || forgotStep === 'email' ? (
                <div>
                  <label htmlFor="camEmail" className={LABEL}>
                    {t('البريد الإلكتروني')}
                  </label>
                  <input
                    id="camEmail"
                    type="email"
                    required
                    autoComplete="email"
                    dir="ltr"
                    value={mode === 'forgot' ? forgotEmail : email}
                    onChange={(event) => {
                      if (mode === 'forgot') setForgotEmail(event.target.value);
                      else setEmail(event.target.value);
                    }}
                    className={INPUT}
                  />
                </div>
              ) : null}

              {mode === 'recover' ? (
                <>
                  <div>
                    <label htmlFor="camRecovery" className={LABEL}>
                      {t('رمز الاستعادة')}
                    </label>
                    <input
                      id="camRecovery"
                      type="text"
                      required
                      autoComplete="one-time-code"
                      dir="ltr"
                      value={recoveryInput}
                      onChange={(event) =>
                        setRecoveryInput(event.target.value.toUpperCase().trim())
                      }
                      className={INPUT + ' font-mono uppercase'}
                    />
                  </div>
                  <div>
                    <label htmlFor="camNewPassword" className={LABEL}>
                      {t('كلمة المرور الجديدة')}
                    </label>
                    <input
                      id="camNewPassword"
                      type="password"
                      required
                      autoComplete="new-password"
                      minLength={8}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      className={INPUT}
                    />
                  </div>
                </>
              ) : mode === 'forgot' && forgotStep === 'code' ? (
                <>
                  <div>
                    <label htmlFor="camForgotCode" className={LABEL}>
                      {t('رمز التحقق')}
                    </label>
                    <input
                      id="camForgotCode"
                      type="text"
                      required
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      maxLength={6}
                      dir="ltr"
                      value={forgotCode}
                      onChange={(event) => setForgotCode(event.target.value)}
                      className={INPUT + ' font-mono'}
                    />
                  </div>
                  <div>
                    <label htmlFor="camForgotNewPassword" className={LABEL}>
                      {t('كلمة المرور الجديدة')}
                    </label>
                    <input
                      id="camForgotNewPassword"
                      type="password"
                      required
                      autoComplete="new-password"
                      minLength={8}
                      value={forgotNewPassword}
                      onChange={(event) => setForgotNewPassword(event.target.value)}
                      className={INPUT}
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label htmlFor="camPassword" className={LABEL}>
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
                    className={INPUT}
                  />
                </div>
              )}

              {mode === 'register' ? (
                <p className="text-xs leading-relaxed text-ocean-500">
                  {t('عند الإنشاء سيُعرض رمز استعادة مرة واحدة — احفظه في مكان آمن.')}
                </p>
              ) : null}

              {mode === 'forgot' && forgotStep === 'code' ? (
                <p className="text-xs text-ocean-500">
                  {t('إذا كان هذا البريد مسجلاً لدى النظام، تم إرسال رمز التحقق إليه.')}
                </p>
              ) : null}

              {error ? (
                <p className="text-sm font-bold text-red-600" role="alert">
                  {error}
                </p>
              ) : null}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-emerald-600 px-4 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {loading
                    ? t('جاري المعالجة...')
                    : mode === 'register'
                      ? t('إنشاء حساب')
                      : mode === 'recover'
                        ? t('استعادة الحساب')
                        : mode === 'forgot'
                          ? forgotStep === 'email'
                            ? t('إرسال رمز التحقق')
                            : t('إعادة تعيين كلمة المرور')
                          : t('تسجيل الدخول')}
                </button>
              </div>

              {mode === 'login' ? (
                <p className="text-center">
                  <button
                    type="button"
                    onClick={() => startForgot()}
                    className="text-xs font-bold text-emerald-700 underline underline-offset-2 transition-colors hover:text-emerald-900"
                  >
                    {t('هل نسيت كلمة المرور؟')}
                  </button>
                </p>
              ) : null}

              <p className="text-center text-xs text-ocean-600">
                {mode === 'register' ? (
                  <>
                    {t('لديك حساب؟')}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-bold text-emerald-700 underline underline-offset-2 transition-colors hover:text-emerald-900"
                    >
                      {t('تسجيل الدخول')}
                    </button>
                  </>
                ) : mode === 'forgot' ? null : (
                  <>
                    {t('ليس لديك حساب؟')}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('register')}
                      className="font-bold text-emerald-700 underline underline-offset-2 transition-colors hover:text-emerald-900"
                    >
                      {t('إنشاء حساب جديد')}
                    </button>
                  </>
                )}
              </p>
            </form>

            <div className="mt-6 flex items-center gap-2 border-t border-line-soft pt-4">
              <Info className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <p className="text-xs text-ocean-500">
                {t('التسجيل اختياري — يمكنكم الاستمرار كزائر بدون حساب.')}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
