'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, UserPlus, AlertTriangle } from 'lucide-react';

const API_BASE = 'https://northstars.my/api/admin';

const TR = {
  ar: {
    title: 'إدارة المستخدمين',
    subtitle: 'إدارة حسابات فريق الإدارة وأدوار الصلاحيات',
    addUser: 'إضافة مستخدم',
    email: 'البريد الإلكتروني',
    role: 'الدور',
    status: 'الحالة',
    actions: 'الإجراءات',
    superAdmin: 'مدير عام',
    admin: 'مدير',
    staff: 'موظف',
    active: 'نشط',
    inactive: 'غير نشط',
    createUser: 'إنشاء مستخدم',
    newEmail: 'البريد الإلكتروني الجديد',
    newRole: 'الدور الجديد',
    create: 'إنشاء',
    cancel: 'إلغاء',
    delete: 'حذف',
    confirmDelete: 'هل أنت متأكد من حذف هذا المستخدم؟',
    cannotDeleteSelf: 'لا يمكنك حذف حسابك الخاص',
    loading: 'جاري التحميل...',
    noUsers: 'لا توجد مستخدمين',
    backToDashboard: 'العودة إلى لوحة التحكم',
    logout: 'تسجيل الخروج',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    date: 'التاريخ'
  },
  en: {
    title: 'User Management',
    subtitle: 'Manage admin team accounts and permission roles',
    addUser: 'Add User',
    email: 'Email Address',
    role: 'Role',
    status: 'Status',
    actions: 'Actions',
    superAdmin: 'Super Admin',
    admin: 'Admin',
    staff: 'Staff',
    active: 'Active',
    inactive: 'Inactive',
    createUser: 'Create User',
    newEmail: 'New Email',
    newRole: 'New Role',
    create: 'Create',
    cancel: 'Cancel',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this user?',
    cannotDeleteSelf: 'Cannot delete your own account',
    loading: 'Loading...',
    noUsers: 'No users',
    backToDashboard: 'Back to dashboard',
    logout: 'Logout',
    error: 'An error occurred. Please try again.',
    date: 'Date'
  }
};

interface AdminUser {
  id: string;
  email: string;
  role: string;
  is_active: number;
  created_at: string;
}

export default function AdminUsers() {
  const router = useRouter();
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('staff');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email: string;
    role: string;
  } | null>(null);

  useEffect(() => {
    const userStr = localStorage.getItem('ns_admin_user');
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch {
        /* ignore */
      }
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('ns_admin_token');
    if (!token) {
      router.replace('/admin/login/');
      return;
    }
    fetch(`${API_BASE}/users`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('ns_admin_token');
          localStorage.removeItem('ns_admin_user');
          router.replace('/admin/login/');
          return;
        }
        return res.json();
      })
      .then((data) => setUsers(data.users || []))
      .catch((err) => setError(err instanceof Error ? err.message : t('error')))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const token = localStorage.getItem('ns_admin_token');
    try {
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: newEmail, role: newRole })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      setNewEmail('');
      setNewRole('staff');
      setCreating(false);
      // Refresh list
      const res2 = await fetch(`${API_BASE}/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data2 = await res2.json();
      setUsers(data2.users || []);
    } catch {
      setError(t('error'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('confirmDelete'))) return;
    if (id === currentUser?.id) {
      setError(t('cannotDeleteSelf'));
      return;
    }
    setDeletingId(id);
    const token = localStorage.getItem('ns_admin_token');
    try {
      const res = await fetch(`${API_BASE}/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        setError(t('error'));
        setDeletingId(null);
        return;
      }
      setUsers(users.filter((u) => u.id !== id));
      setDeletingId(null);
    } catch {
      setError(t('error'));
      setDeletingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ns_admin_token');
    localStorage.removeItem('ns_admin_user');
    router.replace('/admin/login/');
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-sand-100">
        <span className="text-ocean-600 font-bold text-sm">{t('loading')}</span>
      </main>
    );
  }

  // Only super_admin can access user management
  if (currentUser?.role !== 'super_admin') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-sand-100 p-6">
        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-8 text-center max-w-md">
          <AlertTriangle className="mx-auto h-12 w-12 text-gold-600 mb-4" aria-hidden="true" />
          <h2 className="font-display font-bold text-xl text-ocean-900 mb-2">الوصول غير مصرح به</h2>
          <p className="text-ocean-500 text-sm mb-6">
            فقط مدير عام يمكنه الوصول إلى إدارة المستخدمين
          </p>
          <a
            href="/admin/dashboard/"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-3 transition-colors"
          >
            العودة إلى لوحة التحكم
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-sand-100 pb-12">
      <header className="bg-ocean-900 text-sand-100 px-4 sm:px-6 lg:px-8 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display font-bold text-lg text-sand-100">{t('title')}</h1>
          </div>
          <div className="flex items-center gap-4">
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
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-sm transition-colors"
            >
              {t('logout')}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
            <p className="text-sm text-ocean-500">{t('subtitle')}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCreating(!creating)}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {t('addUser')}
            </button>
            <a
              href="/admin/dashboard/"
              className="inline-flex items-center gap-2 rounded-full bg-white border border-emerald-200 text-emerald-600 font-display font-bold text-sm px-5 py-2.5 transition-colors"
            >
              {t('backToDashboard')}
            </a>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Create user form */}
        {creating && (
          <div className="mb-6 bg-white rounded-2xl shadow-sm border border-emerald-100 p-6">
            <h3 className="font-display font-bold text-lg text-ocean-700 mb-4">
              {t('createUser')}
            </h3>
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-bold text-ocean-700">
                  {t('newEmail')}
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="admin@northstars.my"
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none dir-ltr"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="mb-2 block text-sm font-bold text-ocean-700">
                  {t('newRole')}
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'super_admin' | 'admin' | 'staff')}
                  className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                >
                  <option value="super_admin">{t('superAdmin')}</option>
                  <option value="admin">{t('admin')}</option>
                  <option value="staff">{t('staff')}</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-3.5 transition-colors"
              >
                {t('create')}
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="mt-3 sm:mt-0 w-full border border-emerald-200 text-emerald-600 font-bold text-sm py-2.5 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                {t('cancel')}
              </button>
            </form>
          </div>
        )}

        {/* Users table */}
        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th className="px-4 py-3 font-bold">{t('email')}</th>
                  <th className="px-4 py-3 font-bold">{t('role')}</th>
                  <th className="px-4 py-3 font-bold">{t('status')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('date')}</th>
                  <th className="px-4 py-3 font-bold">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-ocean-400">
                      {t('noUsers')}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-emerald-50">
                      <td className="px-4 py-3 text-ocean-700 dir-ltr">{u.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                            u.role === 'super_admin'
                              ? 'bg-gold-50 text-gold-700'
                              : u.role === 'admin'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-ocean-50 text-ocean-700'
                          }`}
                        >
                          {u.role === 'super_admin'
                            ? t('superAdmin')
                            : u.role === 'admin'
                              ? t('admin')
                              : t('staff')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                            u.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {u.is_active ? t('active') : t('inactive')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ocean-700 dir-ltr">
                        {new Date(u.created_at).toLocaleDateString(
                          lang === 'ar' ? 'ar-SA' : 'en-US'
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {u.id !== currentUser?.id ? (
                          <button
                            onClick={() => handleDelete(u.id)}
                            disabled={deletingId === u.id}
                            className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                            {t('delete')}
                          </button>
                        ) : (
                          <span className="text-xs text-ocean-400">أنت</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
