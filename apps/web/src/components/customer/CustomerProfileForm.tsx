'use client';

import { useEffect, useRef, useState } from 'react';

import { Camera } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import {
  changePassword,
  fetchProfile,
  updateProfile,
  uploadProfilePhoto
} from '@/lib/customer-api';

const INPUT =
  'w-full rounded-xl border border-line px-4 py-3 text-sm transition-colors hover:border-line focus:border-emerald-600 focus:outline-none';
const LABEL = 'mb-1 block text-[11px] font-bold text-ocean-600';
const HINT = 'mt-1 text-xs text-ocean-400';

interface CustomerProfileFormProps {
  locale: Locale;
}

export function CustomerProfileForm({ locale }: CustomerProfileFormProps) {
  const t = (source: string) => translate(source, locale);
  const [profile, setProfile] = useState<{
    fullName?: string;
    name?: string;
    phone?: string;
    address?: string;
    notes?: string;
    countryOfOrigin?: string;
    familySize?: string;
    interestedInSecondHome?: 'yes' | 'no';
    interestedInVenture?: 'yes' | 'no';
    investmentAmountRange?: string;
    investmentDomain?: string;
    profilePhotoUrl?: string;
  } | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const photoPreview = useRef<HTMLImageElement | null>(null);

  const interestedSecondHome = profile?.interestedInSecondHome ?? '';
  const interestedVenture = profile?.interestedInVenture ?? '';
  const showInvestment = interestedVenture === 'yes';

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchProfile().then((p) => {
      if (!active) return;
      setLoading(false);
      if (!p) {
        setProfile(null);
        setEmail('');
        return;
      }
      setEmail(p.email || '');
      setProfile(p.profile ?? null);
    });
    return () => {
      active = false;
    };
  }, [locale]);

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(t('يرجى اختيار ملف صورة.'));
      return;
    }
    // Early guardrail: reject files larger than 20 MB before decoding.
    if (file.size > 20 * 1024 * 1024) {
      setError(t('الصورة كبيرة جدًا — يرجى اختيار صورة أقل من ٢٠ ميغابايت.'));
      return;
    }
    setPhotoFile(file);
    const url = URL.createObjectURL(file);
    if (photoPreview.current) photoPreview.current.src = url;
    setError('');
  };

  const handleUploadPhoto = async () => {
    if (!photoFile) return;
    setUploading(true);
    setError('');
    try {
      const result = await uploadProfilePhoto(photoFile);
      if (!result.ok) {
        const msg =
          result.error === 'file_too_large'
            ? t('الصورة كبيرة جدًا بعد الضبط، يرجى المحاولة مرة أخرى.')
            : result.error === 'compression_failed'
              ? t('تعذر ضغط الصورة، يرجى اختيار صورة أخرى.')
              : result.error || t('فشل رفع الصورة.');
        setError(msg);
        return;
      }
      setSuccess(t('تم رفع صورة الملف الشخصي.'));
      setProfile((prev) => (prev ? { ...prev, profilePhotoUrl: result.photoUrl } : null));
      setPhotoFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setProfile((prev) =>
      prev ? { ...prev, profilePhotoUrl: undefined } : null
    );
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const result = await updateProfile({
        fullName: profile?.fullName || undefined,
        name: profile?.name || undefined,
        phone: profile?.phone || undefined,
        address: profile?.address || undefined,
        notes: profile?.notes || undefined,
        countryOfOrigin: profile?.countryOfOrigin || undefined,
        familySize: profile?.familySize || undefined,
        interestedInSecondHome: interestedSecondHome || undefined,
        interestedInVenture: interestedVenture || undefined,
        investmentAmountRange: showInvestment ? profile?.investmentAmountRange || undefined : undefined,
        investmentDomain: showInvestment ? profile?.investmentDomain || undefined : undefined
      });
      if (!result.ok) {
        setError(result.error || t('فشل تحديث الملف الشخصي.'));
        return;
      }
      setSuccess(t('تم تحديث الملف الشخصي بنجاح.'));
    } finally {
      setSaving(false);
    }
  };

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    type: string = 'text',
    hint?: string
  ) => (
    <div key={id}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT}
        dir="ltr"
      />
      {hint ? <p className={HINT}>{hint}</p> : null}
    </div>
  );

  if (loading) {
    return (
      <div className="rounded-xl border border-line bg-white p-6 md:p-8">
        <p className="text-sm text-ocean-600">{t('جاري تحميل الملف الشخصي…')}</p>
      </div>
    );
  }

  if (profile === null) {
    return (
      <div className="rounded-xl border border-line bg-white p-6 md:p-8 text-center">
        <p className="mb-4 text-sm text-ocean-600">
          {t('الرجاء تسجيل الدخول عبر زر "دخول العملاء" في الرأس الأعلى، ثم افتح هذه الصفحة مرة أخرى.')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line bg-white p-6 md:p-8">
        <h2 className="mb-4 font-display text-lg font-bold text-ocean-700">
          {t('ملف التعريف الشخصي')}
        </h2>
        <p className="mb-4 text-sm text-ocean-600">
          {t('يمكنكم تحديث تفاصيلكم اختياريًا. الحقول كلها اختيارية.')}
        </p>

        {/* Photo upload */}
        <div className="mb-6">
          <label htmlFor="profilePhoto" className={LABEL}>
            {t('صورة الملف الشخصي')}
          </label>
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {profile.profilePhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  id="profilePhotoPreview"
                  src={profile.profilePhotoUrl}
                  alt={t('صورة الملف الشخصي')}
                  className="w-24 h-24 rounded-full object-cover border border-line"
                  ref={(el) => {
                    photoPreview.current = el as HTMLImageElement;
                  }}
                />
              ) : (
                <div className="w-24 h-24 rounded-full border-2 border-dashed border-line flex items-center justify-center bg-sand-50">
                  <Camera className="h-8 w-8 text-ocean-400" aria-hidden="true" />
                </div>
              )}
              {photoFile && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={uploading}
                  className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 py-1 text-xs font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
                  aria-label={t('إزالة الصورة')}
                >
                  ×
                </button>
              )}
            </div>
            <div className="flex-1">
              <label
                htmlFor="profilePhoto"
                className="block cursor-pointer rounded-xl border border-line bg-sand-50 px-4 py-3 text-sm font-bold text-ocean-700 transition-colors hover:bg-emerald-50 hover:border-emerald-200"
              >
                {uploading ? t('جاري الرفع…') : t('اختر صورة')}
                <input
                  id="profilePhoto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="sr-only"
                  disabled={uploading}
                />
              </label>
              {photoFile && !profile.profilePhotoUrl && (
                <button
                  type="button"
                  onClick={handleUploadPhoto}
                  disabled={uploading}
                  className="mt-2 w-full rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {t('رفع الصورة')}
                </button>
              )}
              <p className={HINT}>
                {t('تُقَصّ وتُضغَط الصورة تلقائيًا إلى مربع ٢٥٦×٢٥٦ بكسل بحجم أقل من ٥٠ كيلو بايت (حتى لو كانت الصورة الأصلية ١٥ ميغابايت).')}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {field(
            'name',
            t('الاسم الكامل'),
            profile.fullName || profile.name || '',
            (v) => setProfile((prev) => (prev ? { ...prev, fullName: v, name: v } : null)),
            'text',
            t('الاسم كما يظهر في الملف الشخصي.')
          )}
          {field(
            'email',
            t('البريد الإلكتروني'),
            email,
            (v) => setEmail(v),
            'email',
            t('بريد الدخول — لا يمكن تغييره هنا.')
          )}
          {field(
            'phone',
            t('رقم الجوال'),
            profile.phone || '',
            (v) => setProfile((prev) => (prev ? { ...prev, phone: v } : null)),
            'tel',
            t('مثال: +966 5X XXX XXXX')
          )}
          {field(
            'address',
            t('العنوان'),
            profile.address || '',
            (v) => setProfile((prev) => (prev ? { ...prev, address: v } : null)),
            'text',
            t('عنوان الإقامة الحالي.')
          )}
          {field(
            'countryOfOrigin',
            t('بلد المنشأ'),
            profile.countryOfOrigin || '',
            (v) => setProfile((prev) => (prev ? { ...prev, countryOfOrigin: v } : null)),
            'text',
            t('بلد الجنسية أو المنشأ الأصلي.')
          )}
          {field(
            'familySize',
            t('عدد أفراد الأسرة'),
            profile.familySize || '',
            (v) => setProfile((prev) => (prev ? { ...prev, familySize: v } : null)),
            'number',
            t('عدد أفراد الأسرة الذين ستعيشون معهم في ماليزيا.')
          )}

          <div>
            <label className={LABEL}>{t('مهتم بالسكن الثاني في ماليزيا؟')}</label>
            <div className="flex gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="interestedSecondHome"
                  value="yes"
                  checked={interestedSecondHome === 'yes'}
                  onChange={() =>
                    setProfile((prev) =>
                      prev ? { ...prev, interestedInSecondHome: 'yes' } : null
                    )
                  }
                  className="rounded border-emerald-600 text-emerald-600 focus:ring-emerald-600"
                />
                {t('نعم')}
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="interestedSecondHome"
                  value="no"
                  checked={interestedSecondHome === 'no'}
                  onChange={() =>
                    setProfile((prev) =>
                      prev ? { ...prev, interestedInSecondHome: 'no' } : null
                    )
                  }
                  className="rounded border-line text-ocean-600 focus:ring-emerald-600"
                />
                {t('لا')}
              </label>
            </div>
          </div>

          <div>
            <label className={LABEL}>{t('مهتم بالاستثمار أو المغامرة في ماليزيا؟')}</label>
            <div className="flex gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="interestedVenture"
                  value="yes"
                  checked={interestedVenture === 'yes'}
                  onChange={() =>
                    setProfile((prev) =>
                      prev ? { ...prev, interestedInVenture: 'yes' } : null
                    )
                  }
                  className="rounded border-emerald-600 text-emerald-600 focus:ring-emerald-600"
                />
                {t('نعم')}
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="interestedVenture"
                  value="no"
                  checked={interestedVenture === 'no'}
                  onChange={() =>
                    setProfile((prev) =>
                      prev ? { ...prev, interestedInVenture: 'no' } : null
                    )
                  }
                  className="rounded border-line text-ocean-600 focus:ring-emerald-600"
                />
                {t('لا')}
              </label>
            </div>
          </div>

          {showInvestment && (
            <>
              {field(
                'investmentAmountRange',
                t('نطاق المبلغ الاستثماري المقدر'),
                profile.investmentAmountRange || '',
                (v) => setProfile((prev) => (prev ? { ...prev, investmentAmountRange: v } : null)),
                'text',
                t('مثال: ١٠٠,٠٠٠ – ٥٠٠,٠٠٠ رينغيت')
              )}
              {field(
                'investmentDomain',
                t('المجال أو نطاق الاستثمار'),
                profile.investmentDomain || '',
                (v) => setProfile((prev) => (prev ? { ...prev, investmentDomain: v } : null)),
                'text',
                t('مثال: عقارات، سياحة، غذاء، تجارة إلكترونية')
              )}
            </>
          )}
        </form>

        <div className="pt-4 flex gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              void handleSave(e as unknown as React.FormEvent<HTMLFormElement>);
            }}
            disabled={saving}
            className="flex-1 rounded-full bg-emerald-600 px-6 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? t('جاري الحفظ…') : t('حفظ التغييرات')}
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full border border-line px-6 py-3 text-sm font-bold text-ocean-700 transition-colors hover:bg-sand-100"
          >
            {t('إلغاء')}
          </button>
        </div>

        {error ? (
          <p className="mt-3 text-sm font-bold text-red-600" role="alert">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="mt-3 text-sm font-bold text-emerald-700" role="status">
            {success}
          </p>
        ) : null}
      </div>

      {/* Change password */}
      <div className="rounded-xl border border-line bg-white p-6 md:p-8">
        <h3 className="mb-4 font-display text-lg font-bold text-ocean-700">
          {t('تغيير كلمة المرور')}
        </h3>
        <p className="mb-4 text-sm text-ocean-600">
          {t('يمكن تغيير كلمة المرور ما يصل إلى ٥ مرات في اليوم الواحد.')}
        </p>
        <CustomerPasswordForm locale={locale} />
      </div>
    </div>
  );
}

function CustomerPasswordForm({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const result = await changePassword(currentPassword, newPassword);
      if (!result.ok) {
        setError(result.error || t('فشل تغيير كلمة المرور.'));
        return;
      }
      setSuccess(t('تم تغيير كلمة المرور بنجاح.'));
      setCurrentPassword('');
      setNewPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="cpCurrent" className={LABEL}>
          {t('كلمة المرور الحالية')}
        </label>
        <input
          id="cpCurrent"
          type="password"
          required
          autoComplete="current-password"
          minLength={8}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className={INPUT}
          dir="ltr"
        />
      </div>
      <div>
        <label htmlFor="cpNew" className={LABEL}>
          {t('كلمة المرور الجديدة')}
        </label>
        <input
          id="cpNew"
          type="password"
          required
          autoComplete="new-password"
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className={INPUT}
          dir="ltr"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-emerald-600 px-4 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
      >
        {loading ? t('جاري التغيير…') : t('تغيير كلمة المرور')}
      </button>
      {error ? (
        <p className="mt-2 text-sm font-bold text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-2 text-sm font-bold text-emerald-700" role="status">
          {success}
        </p>
      ) : null}
    </form>
  );
}
