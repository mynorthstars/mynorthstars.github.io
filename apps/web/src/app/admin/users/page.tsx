'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, UserPlus, Trash2, Power, Unlock, Pencil, Send, KeyRound } from 'lucide-react';

import { BUSINESSES } from '@northstars/branding';

import {
  AdminBadge,
  AdminForbidden,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';
import { PERMISSION_GROUPS, permissionLabel } from '@/lib/permissions';

const TR = {
  ar: {
    title: 'إدارة المستخدمين',
    subtitle: 'إدارة حسابات فريق الإدارة وأدوار الصلاحيات',
    addUser: 'إضافة مستخدم',
    email: 'البريد الإلكتروني',
    alias: 'البريد البديل',
    photo: 'رابط الصورة الشخصية',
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
    business: 'الشركة',
    group: 'المجموعة',
    create: 'إنشاء',
    cancel: 'إلغاء',
    saving: 'جاري الحفظ...',
    saved: 'تم الحفظ',
    allowlistTitle: 'قائمة عناوين IP المسموح لها',
    allowlistHint:
      'مفصولة بفواصل: عنوان IPv4 أو IPv6 أو نطاق CIDR مثل 203.0.113.0/24. اتركها فارغة للسماح للجميع. تحذير: إذا لم تُدرج عنوانك الحالي فقد تُقفل خارج اللوحة (يمكن مسحها من لوحة Cloudflare KV).',
    currentIp: 'عنوانك الحالي',
    saveAllowlist: 'حفظ القائمة',
    invalidAllowlist: 'عنصر غير صالح:',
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
    resendOtp: 'إرسال رمز دخول',
    otpSent: 'تم إرسال رمز الدخول',
    otpFailed: 'تعذّر إرسال الرمز (خدمة البريد غير مهيأة)',
    edit: 'تعديل',
    save: 'حفظ',
    supremeLeader: 'قائد أعلى (محمي)',
    forbidden: 'فقط مدير عام يمكنه الوصول إلى إدارة المستخدمين',
    permissions: 'الصلاحيات',
    permissionHint:
      'المربع المحدد = صلاحية مفعّلة. العلامة الذهبية تعني تخصيصًا يختلف عن الدور الافتراضي.',
    custom: 'مخصص',
    resetDefaults: 'إعادة الافتراضي',
    savePermissions: 'حفظ الصلاحيات',
    permissionsSaved: 'تم حفظ الصلاحيات'
  },
  en: {
    title: 'User Management',
    subtitle: 'Manage admin team accounts and permission roles',
    addUser: 'Add User',
    email: 'Email Address',
    alias: 'Alias Email',
    photo: 'Profile photo URL',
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
    business: 'Business',
    group: 'Group',
    create: 'Create',
    cancel: 'Cancel',
    saving: 'Saving...',
    saved: 'Saved',
    allowlistTitle: 'Admin IP allowlist',
    allowlistHint:
      'Comma-separated IPv4, IPv6 or CIDR ranges (e.g. 203.0.113.0/24). Leave empty to allow everyone. Warning: if you omit your current IP you can lock yourself out (clear it from the Cloudflare KV dashboard).',
    currentIp: 'Your current IP',
    saveAllowlist: 'Save allowlist',
    invalidAllowlist: 'Invalid entry:',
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
    resendOtp: 'Send login code',
    otpSent: 'Login code sent',
    otpFailed: 'Could not send the code (email service not configured)',
    edit: 'Edit',
    save: 'Save',
    supremeLeader: 'Supreme Leader (protected)',
    forbidden: 'Only a super admin can access user management',
    permissions: 'Permissions',
    permissionHint: 'Ticked = allowed. A gold mark means a custom override of the role default.',
    custom: 'custom',
    resetDefaults: 'Reset to role default',
    savePermissions: 'Save permissions',
    permissionsSaved: 'Permissions saved'
  }
};

interface AdminUser {
  id: string;
  email: string;
  alias_email?: string;
  name?: string;
  role: string;
  business?: string;
  is_active: number;
  profile_photo_url?: string;
  created_at: string;
  failures?: number;
  locked_until?: string | null;
  permission_overrides?: string;
}

interface PermissionCatalog {
  permissions: string[];
  roles: Record<string, string[]>;
}

function parseOverrides(raw?: string): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const part of (raw || '').split(',')) {
    const [key, value] = part.split('=');
    if (key) out[key] = value === '1';
  }
  return out;
}

const UNIT_KEYS = ['group', 'travel', 'medical', 'ecommerce', 'ventures'] as const;

const UNIT_LABELS: Record<string, string> = {
  group: 'Alyafie Group',
  travel: BUSINESSES.travel.name,
  medical: BUSINESSES.medical.name,
  ecommerce: BUSINESSES.ecommerce.name,
  ventures: BUSINESSES.ventures.name
};

export default function AdminUsers() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const currentUser = useRequireAdmin();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [creating, setCreating] = useState(false);
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newAlias, setNewAlias] = useState('');
  const [newRole, setNewRole] = useState('staff');
  const [newBusiness, setNewBusiness] = useState('group');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAlias, setEditAlias] = useState('');
  const [editBusiness, setEditBusiness] = useState('group');
  const [editPhoto, setEditPhoto] = useState('');
  const [allowlist, setAllowlist] = useState('');
  const [currentIp, setCurrentIp] = useState('');
  const [savingAllowlist, setSavingAllowlist] = useState(false);
  const [allowlistMsg, setAllowlistMsg] = useState('');
  const [catalog, setCatalog] = useState<PermissionCatalog | null>(null);
  const [permUserId, setPermUserId] = useState<string | null>(null);
  const [permDraft, setPermDraft] = useState<Record<string, boolean>>({});
  const [permBusy, setPermBusy] = useState(false);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const canManageUsers = can(currentUser, 'users.view');
  const canEditPermissions = can(currentUser, 'users.permissions');
  const canSecurity = can(currentUser, 'security.ip_allowlist');
  const isSupreme = currentUser?.role === 'super_admin';
  const myBusiness = currentUser?.business || 'group';

  const loadUsers = () => {
    setLoading(true);
    setError('');
    adminFetch('/users')
      .then((res) => {
        // A 401 is handled globally (session expired → login). A 403 means the
        // session is valid but lacks users.view – never log the user out.
        if (res.status === 401) return null;
        if (res.status === 403) {
          setError(t('forbidden'));
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setUsers(data.users || []);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!currentUser) return;
    if (!canManageUsers) {
      setLoading(false);
      return;
    }
    loadUsers();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !canSecurity) return;
    adminFetch('/security/ip-allowlist')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setAllowlist(data.allowlist || '');
          setCurrentIp(data.current_ip || '');
        }
      })
      .catch(() => {
        /* optional */
      });
  }, [currentUser, canSecurity]);

  useEffect(() => {
    if (!currentUser || !canEditPermissions) return;
    adminFetch('/permissions')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setCatalog(data);
      })
      .catch(() => {
        /* optional */
      });
  }, [currentUser, canEditPermissions]);

  // One place for busy state + network error handling on every mutation.
  const runAction = async (
    id: string,
    action: () => Promise<Response>
  ): Promise<Record<string, unknown> | null> => {
    setBusyId(id);
    setError('');
    setMessage('');
    try {
      const res = await action();
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        setError(String(data.error || t('error')));
        return null;
      }
      return data;
    } catch {
      setError(t('error'));
      return null;
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingBusy) return;
    setCreatingBusy(true);
    setError('');
    try {
      const res = await adminFetch('/users', {
        method: 'POST',
        body: JSON.stringify({
          email: newEmail,
          name: newName,
          alias_email: newAlias,
          role: newRole,
          business: newBusiness
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setNewEmail('');
      setNewName('');
      setNewAlias('');
      setNewRole('staff');
      setNewBusiness('group');
      setCreating(false);
      loadUsers();
    } catch {
      setError(t('error'));
    } finally {
      setCreatingBusy(false);
    }
  };

  const toggleActive = async (u: AdminUser) => {
    if (u.is_active && !confirm(t('confirmDeactivate'))) return;
    const ok = await runAction(u.id, () =>
      adminFetch('/users/' + encodeURIComponent(u.id), {
        method: 'PUT',
        body: JSON.stringify({ is_active: !u.is_active })
      })
    );
    if (!ok) return;
    setUsers(users.map((x) => (x.id === u.id ? { ...x, is_active: x.is_active ? 0 : 1 } : x)));
  };

  const changeRole = async (u: AdminUser, role: string) => {
    if (role === u.role) return;
    const ok = await runAction(u.id, () =>
      adminFetch('/users/' + encodeURIComponent(u.id), {
        method: 'PUT',
        body: JSON.stringify({ role })
      })
    );
    if (!ok) return;
    setUsers(users.map((x) => (x.id === u.id ? { ...x, role } : x)));
  };

  const startEditUser = (u: AdminUser) => {
    setEditingId(u.id);
    setEditName(u.name || '');
    setEditAlias(u.alias_email || '');
    setEditBusiness(u.business || 'group');
    setEditPhoto(u.profile_photo_url || '');
  };

  const saveEditUser = async (u: AdminUser) => {
    // The API refuses a business change on your own row and for anyone who is
    // not a Supreme Leader, so the field is only sent when it actually changes.
    const body: Record<string, unknown> = { name: editName, alias_email: editAlias };
    if (isSupreme && editBusiness !== (u.business || 'group')) {
      body.business = editBusiness;
    }
    const ok = await runAction(u.id, () =>
      adminFetch('/users/' + encodeURIComponent(u.id), {
        method: 'PUT',
        body: JSON.stringify(body)
      })
    );
    if (!ok) return;
    let photoUrl = u.profile_photo_url || '';
    const nextPhoto = editPhoto.trim();
    if (nextPhoto !== (u.profile_photo_url || '')) {
      const photoOk = await runAction(u.id, () =>
        adminFetch('/users/' + encodeURIComponent(u.id) + '/profile/photo', {
          method: 'POST',
          body: JSON.stringify({ photo_url: nextPhoto })
        })
      );
      if (!photoOk) return;
      photoUrl = nextPhoto;
    }
    setUsers(
      users.map((x) =>
        x.id === u.id
          ? {
              ...x,
              name: editName,
              alias_email: editAlias,
              business: editBusiness,
              profile_photo_url: photoUrl
            }
          : x
      )
    );
    setEditingId(null);
  };

  const unlockUser = async (u: AdminUser) => {
    const ok = await runAction(u.id, () =>
      adminFetch('/users/' + encodeURIComponent(u.id), {
        method: 'PUT',
        body: JSON.stringify({ unlock: true })
      })
    );
    if (!ok) return;
    setUsers(users.map((x) => (x.id === u.id ? { ...x, locked_until: null, failures: 0 } : x)));
  };

  const resendOtp = async (u: AdminUser) => {
    const data = await runAction(u.id, () =>
      adminFetch('/users/' + encodeURIComponent(u.id) + '/send-otp', { method: 'POST' })
    );
    if (data) setMessage(data.email_sent ? t('otpSent') : t('otpFailed'));
  };

  const saveAllowlist = async () => {
    setSavingAllowlist(true);
    setAllowlistMsg('');
    const res = await adminFetch('/security/ip-allowlist', {
      method: 'PUT',
      body: JSON.stringify({ allowlist })
    });
    const data = await res.json().catch(() => ({}));
    setSavingAllowlist(false);
    if (!res.ok) {
      setAllowlistMsg(
        data.error === 'invalid_allowlist_entry'
          ? t('invalidAllowlist') + ' ' + (data.entry || '')
          : data.error || t('error')
      );
      return;
    }
    setAllowlist(data.allowlist || '');
    setAllowlistMsg(t('saved'));
  };

  const roleDefault = (permission: string, role: string) =>
    (catalog?.roles[role] || []).includes(permission);

  const effectivePermission = (permission: string, role: string) =>
    permDraft[permission] !== undefined ? permDraft[permission] : roleDefault(permission, role);

  const openPermissions = (u: AdminUser) => {
    setPermUserId(u.id);
    setPermDraft(parseOverrides(u.permission_overrides));
    setError('');
    setMessage('');
  };

  const togglePermission = (permission: string, role: string) => {
    const nextValue = !effectivePermission(permission, role);
    const next = { ...permDraft };
    if (nextValue === roleDefault(permission, role)) delete next[permission];
    else next[permission] = nextValue;
    setPermDraft(next);
  };

  const savePermissions = async (u: AdminUser) => {
    setPermBusy(true);
    setError('');
    try {
      const res = await adminFetch('/users/' + encodeURIComponent(u.id) + '/permissions', {
        method: 'PUT',
        body: JSON.stringify({ overrides: permDraft })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      const raw = Object.entries(permDraft)
        .map(([key, value]) => key + '=' + (value ? 1 : 0))
        .join(',');
      setUsers(users.map((x) => (x.id === u.id ? { ...x, permission_overrides: raw } : x)));
      setMessage(t('permissionsSaved'));
      setPermUserId(null);
    } catch {
      setError(t('error'));
    } finally {
      setPermBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('confirmDelete'))) return;
    if (id === currentUser?.id) {
      setError(t('cannotDeleteSelf'));
      return;
    }
    const ok = await runAction(id, () =>
      adminFetch('/users/' + encodeURIComponent(id), { method: 'DELETE' })
    );
    if (!ok) return;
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
      ) : !canManageUsers ? (
        <AdminForbidden lang={lang} />
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
              <p className="text-sm text-ocean-500">{t('subtitle')}</p>
            </div>
            {can(currentUser, 'users.create') && (
              <button
                onClick={() => {
                  setCreating(!creating);
                  setNewBusiness(myBusiness);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" /> {t('addUser')}
              </button>
            )}
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-line text-emerald-700 text-sm font-bold">
              {message}
            </div>
          )}

          {canSecurity && (
            <div className="mb-6 bg-white rounded-2xl shadow-sm border border-line-soft p-6">
              <h3 className="font-display font-bold text-lg text-ocean-700 mb-1">
                {t('allowlistTitle')}
              </h3>
              <p className="text-xs text-ocean-500 mb-3">{t('allowlistHint')}</p>
              <p className="mb-3 text-xs font-bold text-ocean-600">
                {t('currentIp')}: <span dir="ltr">{currentIp || '–'}</span>
              </p>
              <textarea
                value={allowlist}
                onChange={(e) => setAllowlist(e.target.value)}
                rows={2}
                dir="ltr"
                placeholder="203.0.113.0/24, 198.51.100.7"
                className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
              />
              <div className="mt-3 flex items-center gap-3">
                <button
                  onClick={saveAllowlist}
                  disabled={savingAllowlist}
                  className="rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-sm font-bold text-white transition-colors disabled:opacity-60"
                >
                  {savingAllowlist ? t('saving') : t('saveAllowlist')}
                </button>
                {allowlistMsg && (
                  <span className="text-sm font-bold text-ocean-600">{allowlistMsg}</span>
                )}
              </div>
            </div>
          )}

          {creating && (
            <div className="mb-6 bg-white rounded-2xl shadow-sm border border-line-soft p-6">
              <h3 className="font-display font-bold text-lg text-ocean-700 mb-4">
                {t('createUser')}
              </h3>
              <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
              >
                <div>
                  <label
                    htmlFor="u_newEmail"
                    className="mb-2 block text-sm font-bold text-ocean-700"
                  >
                    {t('newEmail')}
                  </label>
                  <input
                    id="u_newEmail"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="admin@northstars.my"
                    dir="ltr"
                    className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="u_newName"
                    className="mb-2 block text-sm font-bold text-ocean-700"
                  >
                    {t('newName')}
                  </label>
                  <input
                    id="u_newName"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="u_newAlias"
                    className="mb-2 block text-sm font-bold text-ocean-700"
                  >
                    {t('newAlias')}
                  </label>
                  <input
                    id="u_newAlias"
                    type="email"
                    value={newAlias}
                    onChange={(e) => setNewAlias(e.target.value)}
                    dir="ltr"
                    className="w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="u_newRole"
                    className="mb-2 block text-sm font-bold text-ocean-700"
                  >
                    {t('newRole')}
                  </label>
                  <select
                    id="u_newRole"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="staff">{t('staff')}</option>
                    <option value="admin">{t('admin')}</option>
                    {isSupreme && <option value="super_admin">{t('superAdmin')}</option>}
                  </select>
                </div>
                {isSupreme && (
                  <div>
                    <label
                      htmlFor="u_newBusiness"
                      className="mb-2 block text-sm font-bold text-ocean-700"
                    >
                      {t('business')}
                    </label>
                    <select
                      id="u_newBusiness"
                      value={newBusiness}
                      onChange={(e) => setNewBusiness(e.target.value)}
                      className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
                    >
                      {UNIT_KEYS.map((key) => (
                        <option key={key} value={key}>
                          {UNIT_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={creatingBusy}
                  className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-3 transition-colors disabled:opacity-60"
                >
                  {creatingBusy ? t('saving') : t('create')}
                </button>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="rounded-full border border-line text-emerald-600 font-bold text-sm py-2.5 hover:bg-emerald-50 transition-colors"
                >
                  {t('cancel')}
                </button>
              </form>
            </div>
          )}

          {permUserId &&
            (() => {
              const target = users.find((u) => u.id === permUserId);
              if (!target) return null;
              return (
                <div className="mb-6 bg-white rounded-2xl shadow-sm border border-gold-400 p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display font-bold text-lg text-ocean-700">
                        {t('permissions')} · <span dir="ltr">{target.email}</span>
                      </h3>
                      <p className="text-xs text-ocean-500">{t('permissionHint')}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setPermDraft({})}
                        className="rounded-full border border-line px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                      >
                        {t('resetDefaults')}
                      </button>
                      <button
                        onClick={() => savePermissions(target)}
                        disabled={permBusy}
                        className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {permBusy ? t('saving') : t('savePermissions')}
                      </button>
                      <button
                        onClick={() => setPermUserId(null)}
                        className="rounded-full border border-line px-4 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50"
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-5">
                    {PERMISSION_GROUPS.map((group) => (
                      <fieldset key={group.key}>
                        <legend className="mb-2 font-display text-sm font-bold text-ocean-700">
                          {lang === 'ar' ? group.ar : group.en}
                        </legend>
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {group.permissions.map((permission) => {
                            const overridden = permDraft[permission] !== undefined;
                            return (
                              <label
                                key={permission}
                                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                                  overridden
                                    ? 'border-gold-500 bg-gold-50/40 text-ocean-800'
                                    : 'border-line-soft text-ocean-600 hover:bg-sand-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={effectivePermission(permission, target.role)}
                                  onChange={() => togglePermission(permission, target.role)}
                                  className="h-4 w-4 accent-emerald-600"
                                />
                                <span className="flex-1">{permissionLabel(permission, lang)}</span>
                                {overridden && (
                                  <span className="rounded-full bg-gold-400 px-1.5 py-0.5 text-[9px] text-ocean-900">
                                    {t('custom')}
                                  </span>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    ))}
                  </div>
                </div>
              );
            })()}

          <div className="bg-white rounded-2xl shadow-sm border border-line-soft overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sand-100 text-ocean-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('email')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('name')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('role')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('status')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('date')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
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
                            <div className="flex items-center gap-2">
                              {u.profile_photo_url && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={u.profile_photo_url}
                                  alt=""
                                  className="h-7 w-7 rounded-full border border-line-soft object-cover"
                                />
                              )}
                              <span>
                                {u.name || '-'}
                                {self ? (
                                  <span className="ms-2">
                                    <AdminBadge tone="gold">{t('you')}</AdminBadge>
                                  </span>
                                ) : null}
                                <span className="ms-2 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                  {UNIT_LABELS[u.business || 'group']}
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {leader ? (
                              <AdminBadge tone="gold">{t('superAdmin')}</AdminBadge>
                            ) : self ? (
                              <AdminBadge tone="emerald">
                                {u.role === 'admin' ? t('admin') : t('staff')}
                              </AdminBadge>
                            ) : (
                              <select
                                value={u.role}
                                disabled={busyId === u.id}
                                onChange={(e) => changeRole(u, e.target.value)}
                                className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs font-bold text-ocean-700"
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
                                  className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                                />
                                <input
                                  value={editAlias}
                                  onChange={(e) => setEditAlias(e.target.value)}
                                  placeholder={t('alias')}
                                  dir="ltr"
                                  className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                                />
                                {isSupreme && (
                                  <select
                                    value={editBusiness}
                                    onChange={(e) => setEditBusiness(e.target.value)}
                                    aria-label={t('business')}
                                    className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                                  >
                                    {UNIT_KEYS.map((key) => (
                                      <option key={key} value={key}>
                                        {UNIT_LABELS[key]}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                <input
                                  value={editPhoto}
                                  onChange={(e) => setEditPhoto(e.target.value)}
                                  placeholder={t('photo')}
                                  dir="ltr"
                                  className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => saveEditUser(u)}
                                    disabled={busyId === u.id}
                                    className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    {t('save')}
                                  </button>
                                  <button
                                    onClick={() => setEditingId(null)}
                                    className="flex-1 rounded-lg border border-line px-3 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50"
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
                                        ? 'border-gold-400 text-gold-700 hover:bg-gold-50'
                                        : 'border-line text-emerald-700 hover:bg-emerald-50'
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
                                {u.is_active && (
                                  <button
                                    onClick={() => resendOtp(u)}
                                    disabled={busyId === u.id}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-soft px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50 transition-colors disabled:opacity-50"
                                  >
                                    <Send className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                                    {t('resendOtp')}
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
                                {!leader && canEditPermissions && u.id !== currentUser?.id && (
                                  <button
                                    onClick={() => openPermissions(u)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gold-400 px-3 py-1.5 text-xs font-bold text-gold-700 hover:bg-gold-50 transition-colors"
                                  >
                                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                                    {t('permissions')}
                                  </button>
                                )}
                                <button
                                  onClick={() => startEditUser(u)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-soft px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50 transition-colors"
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
