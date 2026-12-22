'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, UserPlus, Trash2, Power, Unlock, Pencil } from 'lucide-react';

import {
  AdminBadge,
  AdminForbidden,
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'إدارة المستخدمين',
    subtitle: 'إدارة حسابات فريق الإدارة وأدوار الصلاحيات',
    addUser: 'إضافة مستخدم',
    email: 'البريد الإلكتروني',
    alias: 'البريد البديل',
    name: 'الاسم',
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
    newName: 'الاسم (اختياري)',
    newAlias: 'البريد البديل (اختياري)',
    newRole: 'الدور',
    create: 'إنشاء',
    cancel: 'إلغاء',
    delete: 'حذف',
    confirmDelete: 'هل أنت متأكد من حذف هذا المستخدم؟',
    cannotDeleteSelf: 'لا يمكنك حذف حسابك الخاص',
    activate: 'تفعيل',
    deactivate: 'تعطيل',
    confirmDeactivate: 'تعطيل هذا المستخدم؟ لن يتمكن من تسجيل الدخول.',
    loading: 'جاري التحميل...',
    noUsers: 'لا توجد مستخدمين',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    date: 'التاريخ',
    you: 'أنت',
    locked: 'مقفل',
    unlock: 'فتح القفل',
    edit: 'تعديل',
    save: 'حفظ',
    supremeLeader: 'قائد أعلى (محمي)',
    forbidden: 'فقط مدير عام يمكنه الوصول إلى إدارة المستخدمين'
  },
  en: {
    title: 'User Management',
    subtitle: 'Manage admin team accounts and permission roles',
    addUser: 'Add User',
    email: 'Email Address',
    alias: 'Alias Email',
    name: 'Name',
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
    newName: 'Name (optional)',
    newAlias: 'Alias email (optional)',
    newRole: 'Role',
    create: 'Create',
    cancel: 'Cancel',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this user?',
    cannotDeleteSelf: 'Cannot delete your own account',
    activate: 'Activate',
    deactivate: 'Deactivate',
    confirmDeactivate: 'Deactivate this user? They will not be able to log in.',
    loading: 'Loading...',
    noUsers: 'No users',
    error: 'An error occurred. Please try again.',
    date: 'Date',
    you: 'You',
    locked: 'Locked',
    unlock: 'Unlock',
    edit: 'Edit',
    save: 'Save',
    supremeLeader: 'Supreme Leader (protected)',
    forbidden: 'Only a super admin can access user management'
  }
};

interface AdminUser {
  id: string;
  email: string;
  alias_email?: string;
  name?: string;
  role: string;
  is_active: number;
  created_at: string;
  failures?: number;
  locked_until?: string | null;
}

export default function AdminUsers() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const currentUser = useRequireAdmin();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newAlias, setNewAlias] = useState('');
  const [newRole, setNewRole] = useState('staff');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAlias, setEditAlias] = useState('');

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const isSuperAdmin = currentUser?.role === 'super_admin';

  const loadUsers = () => {
    setLoading(true);
    adminFetch('/users')
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setUsers(data.users || []);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!currentUser) return;
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    loadUsers();
  }, [currentUser]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await adminFetch('/users', {
      method: 'POST',
      body: JSON.stringify({ email: newEmail, name: newName, alias_email: newAlias, role: newRole })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('error'));
      return;
    }
    setNewEmail('');
    setNewName('');
    setNewAlias('');
    setNewRole('staff');
    setCreating(false);
    loadUsers();
  };

  const toggleActive = async (u: AdminUser) => {
    if (u.is_active && !confirm(t('confirmDeactivate'))) return;
    setBusyId(u.id);
    setError('');
    const res = await adminFetch('/users/' + encodeURIComponent(u.id), {
      method: 'PUT',
      body: JSON.stringify({ is_active: !u.is_active })
    });
    setBusyId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('error'));
      return;
    }
    setUsers(users.map((x) => (x.id === u.id ? { ...x, is_active: x.is_active ? 0 : 1 } : x)));
  };

  const changeRole = async (u: AdminUser, role: string) => {
    if (role === u.role) return;
    setBusyId(u.id);
    setError('');
    const res = await adminFetch('/users/' + encodeURIComponent(u.id), {
      method: 'PUT',
      body: JSON.stringify({ role })
    });
    setBusyId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('error'));
      return;
    }
    setUsers(users.map((x) => (x.id === u.id ? { ...x, role } : x)));
  };

  const startEditUser = (u: AdminUser) => {
    setEditingId(u.id);
    setEditName(u.name || '');
    setEditAlias(u.alias_email || '');
  };

  const saveEditUser = async (id: string) => {
    setBusyId(id);
    setError('');
    const res = await adminFetch('/users/' + encodeURIComponent(id), {
      method: 'PUT',
      body: JSON.stringify({ name: editName, alias_email: editAlias })
    });
    setBusyId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('error'));
      return;
    }
    setUsers(
      users.map((x) => (x.id === id ? { ...x, name: editName, alias_email: editAlias } : x))
    );
    setEditingId(null);
  };

  const unlockUser = async (u: AdminUser) => {
    setBusyId(u.id);
    setError('');
    const res = await adminFetch('/users/' + encodeURIComponent(u.id), {
      method: 'PUT',
      body: JSON.stringify({ unlock: true })
    });
    setBusyId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('error'));
      return;
    }
    setUsers(users.map((x) => (x.id === u.id ? { ...x, locked_until: null, failures: 0 } : x)));
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('confirmDelete'))) return;
    if (id === currentUser?.id) {
      setError(t('cannotDeleteSelf'));
      return;
    }
    setBusyId(id);
    const res = await adminFetch('/users/' + encodeURIComponent(id), { method: 'DELETE' });
    setBusyId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || t('error'));
      return;
    }
    setUsers(users.filter((u) => u.id !== id));
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  return (
    <AdminShell
      title={t('title')}
      icon={Users}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      {!currentUser ? (
        <div className="py-12 text-center text-sm font-bold text-ocean-400">{t('loading')}</div>
      ) : !isSuperAdmin ? (
        <AdminForbidden lang={lang} />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
              <p className="text-sm text-ocean-500">{t('subtitle')}</p>
            </div>
            <button
              onClick={() => setCreating(!creating)}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" /> {t('addUser')}
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
              {error}
            </div>
          )}

          {creating && (
            <div className="mb-6 bg-white rounded-2xl shadow-sm border border-emerald-100 p-6">
              <h3 className="font-display font-bold text-lg text-ocean-700 mb-4">
                {t('createUser')}
              </h3>
              <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
              >
                <div>
                  <label className="mb-2 block text-sm font-bold text-ocean-700">
                    {t('newEmail')}
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="admin@northstars.my"
                    dir="ltr"
                    className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-ocean-700">
                    {t('newName')}
                  </label>
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-ocean-700">
                    {t('newAlias')}
                  </label>
                  <input
                    type="email"
                    value={newAlias}
                    onChange={(e) => setNewAlias(e.target.value)}
                    dir="ltr"
                    className="w-full rounded-xl border border-emerald-200 px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-bold text-ocean-700">
                    {t('newRole')}
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="staff">{t('staff')}</option>
                    <option value="admin">{t('admin')}</option>
                    <option value="super_admin">{t('superAdmin')}</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-3 transition-colors"
                >
                  {t('create')}
                </button>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-full border border-emerald-200 text-emerald-600 font-bold text-sm py-2.5 hover:bg-emerald-50 transition-colors"
                >
                  {t('cancel')}
                </button>
              </form>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sand-100 text-ocean-600">
                  <tr>
                    <th className="px-4 py-3 font-bold text-start">{t('email')}</th>
                    <th className="px-4 py-3 font-bold text-start">{t('name')}</th>
                    <th className="px-4 py-3 font-bold text-start">{t('role')}</th>
                    <th className="px-4 py-3 font-bold text-start">{t('status')}</th>
                    <th className="px-4 py-3 font-bold text-start">{t('date')}</th>
                    <th className="px-4 py-3 font-bold text-start">{t('actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-ocean-400">
                        {t('loading')}
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-ocean-400">
                        {t('noUsers')}
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const self = u.id === currentUser?.id;
                      const locked = Boolean(
                        u.locked_until && new Date(u.locked_until) > new Date()
                      );
                      const leader = u.role === 'super_admin';
                      return (
                        <tr key={u.id} className="hover:bg-emerald-50">
                          <td className="px-4 py-3 text-ocean-700" dir="ltr">
                            {u.email}
                            {u.alias_email ? (
                              <span className="block text-xs text-ocean-400">{u.alias_email}</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-ocean-600">
                            {u.name || '-'}
                            {self ? (
                              <span className="ms-2">
                                <AdminBadge tone="gold">{t('you')}</AdminBadge>
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            {leader ? (
                              <AdminBadge tone="gold">{t('superAdmin')}</AdminBadge>
                            ) : (
                              <select
                                value={u.role}
                                disabled={busyId === u.id}
                                onChange={(e) => changeRole(u, e.target.value)}
                                className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs font-bold text-ocean-700"
                              >
                                <option value="staff">{t('staff')}</option>
                                <option value="admin">{t('admin')}</option>
                              </select>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <AdminBadge tone={u.is_active ? 'emerald' : 'red'}>
                                {u.is_active ? t('active') : t('inactive')}
                              </AdminBadge>
                              {locked ? <AdminBadge tone="red">{t('locked')}</AdminBadge> : null}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-ocean-700" dir="ltr">
                            {new Date(u.created_at + 'Z').toLocaleDateString(
                              lang === 'ar' ? 'ar-SA' : 'en-US'
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {editingId === u.id ? (
                              <div className="min-w-[220px] space-y-2">
                                <input
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  placeholder={t('name')}
                                  className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
                                />
                                <input
                                  value={editAlias}
                                  onChange={(e) => setEditAlias(e.target.value)}
                                  placeholder={t('alias')}
                                  dir="ltr"
                                  className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => saveEditUser(u.id)}
                                    disabled={busyId === u.id}
                                    className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    {t('save')}
                                  </button>
                                  <button
                                    onClick={() => setEditingId(null)}
                                    className="flex-1 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50"
                                  >
                                    {t('cancel')}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                {!self && !leader && (
                                  <button
                                    onClick={() => toggleActive(u)}
                                    disabled={busyId === u.id}
                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-50 ${
                                      u.is_active
                                        ? 'border-gold-200 text-gold-700 hover:bg-gold-50'
                                        : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                    }`}
                                  >
                                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                                    {u.is_active ? t('deactivate') : t('activate')}
                                  </button>
                                )}
                                {locked && (
                                  <button
                                    onClick={() => unlockUser(u)}
                                    disabled={busyId === u.id}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                                  >
                                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                                    {t('unlock')}
                                  </button>
                                )}
                                {!self && !leader && (
                                  <button
                                    onClick={() => handleDelete(u.id)}
                                    disabled={busyId === u.id}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                                    {t('delete')}
                                  </button>
                                )}
                                {leader && !self && (
                                  <span className="text-xs text-ocean-400">
                                    {t('supremeLeader')}
                                  </span>
                                )}
                                <button
                                  onClick={() => startEditUser(u)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-ocean-100 px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50 transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> {t('edit')}
                                </button>
                              </div>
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
      )}
    </AdminShell>
  );
}
