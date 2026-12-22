'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserCircle, Save } from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  getStoredAdminUser,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'ملفي الشخصي',
    subtitle: 'بياناتك ووسيلة عرض اسمك في لوحة الإدارة',
    email: 'البريد الإلكتروني',
    aliasEmail: 'البريد البديل',
    emailHint: 'بريد الدخول الخاص بك (يجب أن يكون فريدًا)',
    emailTaken: 'هذا البريد مستخدم من قبل حساب آخر.',
    invalidEmail: 'صيغة البريد الإلكتروني غير صحيحة.',
    role: 'الدور',
    name: 'الاسم',
    photo: 'رابط الصورة الشخصية',
    photoHint: 'رابط صورة عام (https://...) يظهر بجانب اسمك',
    save: 'حفظ التغييرات',
    saving: 'جاري الحفظ...',
    saved: 'تم الحفظ بنجاح',
    loading: 'جاري التحميل...',
    sessions: 'عرض جلسات الدخول',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    superAdmin: 'مدير عام',
    admin: 'مدير',
    staff: 'موظف',
    preview: 'معاينة',
    backupTitle: 'رموز الاحتياط (2FA)',
    backupHint:
      'رموز لمرة واحدة تُستخدم لتسجيل الدخول إذا تعذّر وصول رمز البريد الإلكتروني. كل رمز يعمل مرة واحدة فقط.',
    backupRemaining: 'الرموز المتبقية',
    generateCodes: 'إنشاء رموز جديدة',
    confirmGenerate: 'سيتم إلغاء الرموز القديمة وإنشاء 10 رموز جديدة. متابعة؟',
    backupCodesShownOnce: 'احفظ هذه الرموز الآن – لن تظهر مرة أخرى:',
    generating: 'جاري الإنشاء...'
  },
  en: {
    title: 'My Profile',
    subtitle: 'Your account details and how your name is displayed in the admin panel',
    email: 'Email Address',
    aliasEmail: 'Alias Email',
    emailHint: 'Your login email (must be unique)',
    emailTaken: 'This email is already used by another account.',
    invalidEmail: 'Invalid email address.',
    role: 'Role',
    name: 'Name',
    photo: 'Profile Photo URL',
    photoHint: 'A public image URL (https://...) shown next to your name',
    save: 'Save Changes',
    saving: 'Saving...',
    saved: 'Saved successfully',
    loading: 'Loading...',
    sessions: 'View login sessions',
    error: 'An error occurred. Please try again.',
    superAdmin: 'Super Admin',
    admin: 'Admin',
    staff: 'Staff',
    preview: 'Preview',
    backupTitle: '2FA Backup Codes',
    backupHint:
      'One-time codes to sign in when the email OTP cannot reach you. Each code works once.',
    backupRemaining: 'Remaining codes',
    generateCodes: 'Generate new codes',
    confirmGenerate: 'Old codes will be invalidated and 10 new codes created. Continue?',
    backupCodesShownOnce: 'Save these codes now – they will not be shown again:',
    generating: 'Generating...'
  }
};

interface Profile {
  id: string;
  email: string;
  alias_email?: string;
  name?: string;
  role: string;
  profile_photo_url?: string;
}

export default function AdminProfile() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [photo, setPhoto] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [backupRemaining, setBackupRemaining] = useState<number | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  useEffect(() => {
    if (!user) return;
    adminFetch('/auth/me')
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setProfile(data.user);
        setName(data.user?.name || '');
        setEmail(data.user?.email || '');
        setPhoto(data.user?.profile_photo_url || '');
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    adminFetch('/auth/backup-codes')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setBackupRemaining(data.remaining ?? 0);
      })
      .catch(() => {
        /* optional */
      });
  }, [user]);

  const generateBackupCodes = async () => {
    if (!confirm(t('confirmGenerate'))) return;
    setGenerating(true);
    setError('');
    setMessage('');
    try {
      const res = await adminFetch('/auth/backup-codes', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setBackupCodes(data.codes || []);
      setBackupRemaining((data.codes || []).length);
    } catch {
      setError(t('error'));
    } finally {
      setGenerating(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await adminFetch('/auth/me', {
        method: 'PUT',
        body: JSON.stringify({ name, email, profile_photo_url: photo })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error === 'email_taken'
            ? t('emailTaken')
            : data.error === 'invalid_email'
              ? t('invalidEmail')
              : data.error || t('error')
        );
        return;
      }
      setProfile((p) => (p ? { ...p, ...data.user } : data.user));
      // Keep the cached identity used by every other admin page in sync.
      const stored = getStoredAdminUser();
      if (stored && data.user) {
        localStorage.setItem('ns_admin_user', JSON.stringify({ ...stored, ...data.user }));
      }
      setMessage(t('saved'));
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const roleLabel = (role: string) =>
    role === 'super_admin' ? t('superAdmin') : role === 'admin' ? t('admin') : t('staff');

  return (
    <AdminShell
      title={t('title')}
      icon={UserCircle}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
          <p className="text-sm text-ocean-500">{t('subtitle')}</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-bold">
            {message}
          </div>
        )}

        {loading ? (
          <div className="text-center text-ocean-400 py-12">{t('loading')}</div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-6 sm:p-8">
            <div className="flex items-center gap-4 mb-8">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo}
                  alt={name || profile?.email || ''}
                  className="h-16 w-16 rounded-full object-cover border border-emerald-100"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <UserCircle className="h-8 w-8" aria-hidden="true" />
                </div>
              )}
              <div>
                <p className="font-display font-bold text-lg text-ocean-900" dir="ltr">
                  {profile?.email}
                </p>
                {profile?.alias_email && (
                  <p className="text-xs text-ocean-400" dir="ltr">
                    {t('aliasEmail')}: {profile.alias_email}
                  </p>
                )}
                <AdminBadge tone={profile?.role === 'super_admin' ? 'gold' : 'emerald'}>
                  {roleLabel(profile?.role || 'staff')}
                </AdminBadge>
              </div>
            </div>

            <form onSubmit={save} className="space-y-5">
              <div>
                <label
                  className="mb-2 block text-sm font-bold text-ocean-700"
                  htmlFor="profileEmail"
                >
                  {t('email')}
                </label>
                <input
                  id="profileEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-ocean-400">{t('emailHint')}</p>
              </div>
              <div>
                <label
                  className="mb-2 block text-sm font-bold text-ocean-700"
                  htmlFor="profileName"
                >
                  {t('name')}
                </label>
                <input
                  id="profileName"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  className="mb-2 block text-sm font-bold text-ocean-700"
                  htmlFor="profilePhoto"
                >
                  {t('photo')}
                </label>
                <input
                  id="profilePhoto"
                  type="url"
                  value={photo}
                  onChange={(e) => setPhoto(e.target.value)}
                  placeholder="https://..."
                  dir="ltr"
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-ocean-400">{t('photoHint')}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-3 transition-colors disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {saving ? t('saving') : t('save')}
                </button>
                <a
                  href="/admin/sessions/"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white text-emerald-700 font-display font-bold px-6 py-3 transition-colors hover:bg-emerald-50"
                >
                  {t('sessions')}
                </a>
              </div>
            </form>
          </div>
        )}

        {!loading && (
          <div className="mt-8 bg-white rounded-2xl shadow-sm border border-emerald-100 p-6 sm:p-8">
            <h3 className="font-display font-bold text-lg text-ocean-900 mb-1">
              {t('backupTitle')}
            </h3>
            <p className="text-sm text-ocean-500 mb-4">{t('backupHint')}</p>
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm font-bold text-ocean-700">
                {t('backupRemaining')}: <span dir="ltr">{backupRemaining ?? '–'}</span>
              </span>
              <button
                onClick={generateBackupCodes}
                disabled={generating}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white text-emerald-700 font-display font-bold px-6 py-2.5 text-sm transition-colors hover:bg-emerald-50 disabled:opacity-60"
              >
                {generating ? t('generating') : t('generateCodes')}
              </button>
            </div>
            {backupCodes.length > 0 && (
              <div className="mt-4 rounded-xl border border-gold-200 bg-gold-50 p-4">
                <p className="mb-2 text-xs font-bold text-gold-700">{t('backupCodesShownOnce')}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" dir="ltr">
                  {backupCodes.map((code) => (
                    <code
                      key={code}
                      className="rounded bg-white px-2 py-1 text-center font-mono text-sm text-ocean-800"
                    >
                      {code}
                    </code>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
