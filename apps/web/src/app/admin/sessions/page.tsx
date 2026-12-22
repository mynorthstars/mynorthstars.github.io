'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Monitor, RefreshCw, Trash2 } from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'جلسات الدخول',
    subtitle: 'الأجهزة والدخلات النشطة لحسابك. ألغِ أي جلسة لا تعرفها فورًا.',
    createdAt: 'بدأت',
    expiresAt: 'تنتهي',
    ip: 'عنوان IP',
    device: 'الجهاز',
    status: 'الحالة',
    actions: 'إجراء',
    current: 'الجلسة الحالية',
    active: 'نشطة',
    expired: 'منتهية',
    revoke: 'إلغاء',
    revokeAll: 'إلغاء كل الجلسات الأخرى',
    revokeAllConfirm: 'هل تريد إلغاء كل الجلسات الأخرى؟ سيتم تسجيل خروج جميع الأجهزة الأخرى.',
    revoking: 'جاري الإلغاء...',
    refresh: 'تحديث',
    loading: 'جاري التحميل...',
    noSessions: 'لا توجد جلسات',
    revokeConfirm: 'هل تريد إلغاء هذه الجلسة؟ سيتم تسجيل خروج ذلك الجهاز.',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    cannotRevokeCurrent: 'استخدم زر الخروج لإنهاء جلستك الحالية.'
  },
  en: {
    title: 'Login Sessions',
    subtitle: 'Active devices and logins for your account. Revoke anything you do not recognize.',
    createdAt: 'Started',
    expiresAt: 'Expires',
    ip: 'IP Address',
    device: 'Device',
    status: 'Status',
    actions: 'Action',
    current: 'Current session',
    active: 'Active',
    expired: 'Expired',
    revoke: 'Revoke',
    revokeAll: 'Revoke all other sessions',
    revokeAllConfirm: 'Revoke every other session? All other devices will be logged out.',
    revoking: 'Revoking...',
    refresh: 'Refresh',
    loading: 'Loading...',
    noSessions: 'No sessions',
    revokeConfirm: 'Revoke this session? That device will be logged out.',
    error: 'An error occurred. Please try again.',
    cannotRevokeCurrent: 'Use the logout button to end your current session.'
  }
};

interface Session {
  id: string;
  created_at: string;
  expires_at: string;
  ip?: string;
  user_agent?: string;
}

export default function AdminSessions() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [current, setCurrent] = useState('');
  const [loading, setLoading] = useState(true);
  const [revokingAll, setRevokingAll] = useState(false);
  const [error, setError] = useState('');

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const fetchSessions = () => {
    setLoading(true);
    setError('');
    adminFetch('/sessions')
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setSessions(data.sessions || []);
        setCurrent(data.current || '');
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user) return;
    fetchSessions();
  }, [user]);

  const revoke = async (id: string) => {
    if (!confirm(t('revokeConfirm'))) return;
    setError('');
    const res = await adminFetch('/sessions/' + encodeURIComponent(id), { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('error'));
      return;
    }
    setSessions(sessions.filter((s) => s.id !== id));
  };

  const revokeAllOthers = async () => {
    const others = sessions.filter((s) => s.id !== current);
    if (others.length === 0) return;
    if (!confirm(t('revokeAllConfirm'))) return;
    setError('');
    setRevokingAll(true);
    try {
      for (const s of others) {
        const res = await adminFetch('/sessions/' + encodeURIComponent(s.id), {
          method: 'DELETE'
        });
        if (!res.ok && res.status !== 401) {
          const data = await res.json().catch(() => ({}));
          setError(data.error || t('error'));
          break;
        }
      }
      fetchSessions();
    } finally {
      setRevokingAll(false);
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const isExpired = (s: Session) => new Date(s.expires_at).getTime() <= Date.now();

  return (
    <AdminShell
      title={t('title')}
      icon={Monitor}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
            <p className="text-sm text-ocean-500">{t('subtitle')}</p>
          </div>
          <button
            onClick={fetchSessions}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> {t('refresh')}
          </button>
          {sessions.some((s) => s.id !== current) && (
            <button
              onClick={revokeAllOthers}
              disabled={revokingAll}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {revokingAll ? t('revoking') : t('revokeAll')}
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('createdAt')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('expiresAt')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('ip')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('device')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('status')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-ocean-400">
                      {t('loading')}
                    </td>
                  </tr>
                ) : sessions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-ocean-400">
                      {t('noSessions')}
                    </td>
                  </tr>
                ) : (
                  sessions.map((s) => {
                    const isCurrent = s.id === current;
                    const expired = isExpired(s);
                    return (
                      <tr key={s.id} className={isCurrent ? 'bg-gold-50' : 'hover:bg-emerald-50'}>
                        <td className="px-4 py-3 text-ocean-700 whitespace-nowrap" dir="ltr">
                          {new Date(s.created_at + 'Z').toLocaleString(
                            lang === 'ar' ? 'ar-SA' : 'en-US'
                          )}
                        </td>
                        <td className="px-4 py-3 text-ocean-500 whitespace-nowrap" dir="ltr">
                          {new Date(s.expires_at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}
                        </td>
                        <td className="px-4 py-3 text-ocean-600" dir="ltr">
                          {s.ip || '-'}
                        </td>
                        <td
                          className="px-4 py-3 text-ocean-500 text-xs max-w-xs truncate"
                          dir="ltr"
                          title={s.user_agent || ''}
                        >
                          {s.user_agent || '-'}
                        </td>
                        <td className="px-4 py-3">
                          {isCurrent ? (
                            <AdminBadge tone="gold">{t('current')}</AdminBadge>
                          ) : expired ? (
                            <AdminBadge tone="red">{t('expired')}</AdminBadge>
                          ) : (
                            <AdminBadge tone="emerald">{t('active')}</AdminBadge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isCurrent ? (
                            <span className="text-xs text-ocean-400">
                              {t('cannotRevokeCurrent')}
                            </span>
                          ) : (
                            <button
                              onClick={() => revoke(s.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {t('revoke')}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
