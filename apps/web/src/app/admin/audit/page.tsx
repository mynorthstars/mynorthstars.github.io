'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ScrollText, Download, Search, RefreshCw } from 'lucide-react';

import {
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'سجل التدقيق',
    subtitle: 'كل إجراء إداري مسجّل: من فعله، وماذا، ومتى، ومن أي عنوان IP',
    date: 'التاريخ',
    actor: 'المستخدم',
    action: 'الإجراء',
    resource: 'المورد',
    resourceId: 'معرّف المورد',
    details: 'التفاصيل',
    ip: 'عنوان IP',
    search: 'بحث في الإجراء أو التفاصيل أو المستخدم...',
    export: 'تصدير CSV',
    refresh: 'تحديث',
    limit: 'الحد الأقصى',
    loading: 'جاري التحميل...',
    noLogs: 'لا توجد سجلات بعد',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    forbidden: 'سجلات التدقيق متاحة للمدير العام والمدير فقط.',
    loadMore: 'تحميل المزيد',
    from: 'من',
    to: 'إلى',
    allUsers: 'كل المستخدمين',
    allActions: 'كل الإجراءات',
    allResources: 'كل الموارد'
  },
  en: {
    title: 'Audit Log',
    subtitle: 'Every admin action recorded: who did what, when, and from which IP',
    date: 'Date',
    actor: 'User',
    action: 'Action',
    resource: 'Resource',
    resourceId: 'Resource ID',
    details: 'Details',
    ip: 'IP Address',
    search: 'Search action, details or user...',
    export: 'Export CSV',
    refresh: 'Refresh',
    limit: 'Limit',
    loading: 'Loading...',
    noLogs: 'No logs yet',
    error: 'An error occurred. Please try again.',
    forbidden: 'Audit logs are available to super admins and admins only.',
    loadMore: 'Load more',
    from: 'From',
    to: 'To',
    allUsers: 'All users',
    allActions: 'All actions',
    allResources: 'All resources'
  }
};

interface AuditLog {
  id: string;
  user_id?: string;
  actor_email?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: string;
  ip?: string;
  created_at: string;
}

export default function AdminAudit() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(200);
  const [total, setTotal] = useState(0);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [userId, setUserId] = useState('');
  const [action, setAction] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [facets, setFacets] = useState<{
    actions: string[];
    resourceTypes: string[];
    users: Array<{ id: string; email: string }>;
  }>({ actions: [], resourceTypes: [], users: [] });

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const canView = !user || user.role === 'super_admin' || user.role === 'admin';
  const requestRef = useRef(0);

  const fetchLogs = (append = false) => {
    setLoading(true);
    setError('');
    const requestId = ++requestRef.current;
    const offset = append ? logs.length : 0;
    const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    if (userId) params.set('user_id', userId);
    if (action) params.set('action', action);
    if (resourceType) params.set('resource_type', resourceType);
    adminFetch(`/audit?${params.toString()}`)
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        if (res.status === 403) {
          setError(t('forbidden'));
          return null;
        }
        return res.json();
      })
      .then((data) => {
        // Ignore stale responses when filters changed while loading.
        if (!data || requestId !== requestRef.current) return;
        setLogs((prev) => {
          if (!append) return data.logs || [];
          const seen = new Set(prev.map((l) => l.id));
          return [...prev, ...(data.logs || []).filter((l: AuditLog) => !seen.has(l.id))];
        });
        setTotal(data.total ?? 0);
        if (data.facets) setFacets(data.facets);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user) return;
    if (!canView) {
      setError(t('forbidden'));
      setLoading(false);
      return;
    }
    fetchLogs();
  }, [user, limit, fromDate, toDate, userId, action, resourceType]);

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const filtered = logs.filter((l) => {
    const q = search.toLowerCase();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      (l.details || '').toLowerCase().includes(q) ||
      (l.actor_email || '').toLowerCase().includes(q) ||
      (l.resource_type || '').toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    const esc = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [['date', 'actor', 'action', 'resource_type', 'resource_id', 'details', 'ip']];
    filtered.forEach((l) =>
      rows.push([
        l.created_at,
        l.actor_email || '',
        l.action,
        l.resource_type,
        l.resource_id || '',
        l.details || '',
        l.ip || ''
      ])
    );
    const BOM = String.fromCharCode(0xfeff);
    const NEWLINE = String.fromCharCode(13, 10);
    const csv = BOM + rows.map((r) => r.map(esc).join(',')).join(NEWLINE);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'northstar-audit-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  return (
    <AdminShell
      title={t('title')}
      icon={ScrollText}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
            <p className="text-sm text-ocean-500">{t('subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label={t('from')}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-ocean-700"
            />
            <span className="text-ocean-400 text-sm">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label={t('to')}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-ocean-700"
            />
            <select
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value, 10))}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm font-bold text-ocean-700"
              aria-label={t('limit')}
            >
              {[50, 100, 200, 500].map((n) => (
                <option key={n} value={n}>
                  {t('limit')}: {n}
                </option>
              ))}
            </select>
            <button
              onClick={() => fetchLogs()}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> {t('refresh')}
            </button>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> {t('export')}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ocean-400"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder={t('search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-emerald-200 bg-white ps-10 pe-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            aria-label={t('actor')}
            className="rounded-xl border border-emerald-200 bg-white px-3 py-3 text-sm font-bold text-ocean-700"
          >
            <option value="">{t('allUsers')}</option>
            {facets.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.email}
              </option>
            ))}
          </select>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            aria-label={t('action')}
            className="rounded-xl border border-emerald-200 bg-white px-3 py-3 text-sm font-bold text-ocean-700"
          >
            <option value="">{t('allActions')}</option>
            {facets.actions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value)}
            aria-label={t('resource')}
            className="rounded-xl border border-emerald-200 bg-white px-3 py-3 text-sm font-bold text-ocean-700"
          >
            <option value="">{t('allResources')}</option>
            {facets.resourceTypes.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('date')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('actor')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('action')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('resource')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('details')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('ip')}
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
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-ocean-400">
                      {t('noLogs')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((l) => (
                    <tr key={l.id} className="hover:bg-emerald-50">
                      <td className="px-4 py-3 text-ocean-600 whitespace-nowrap" dir="ltr">
                        {new Date(l.created_at + 'Z').toLocaleString(
                          lang === 'ar' ? 'ar-SA' : 'en-US'
                        )}
                      </td>
                      <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                        {l.actor_email || l.user_id || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                          {l.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ocean-600">
                        {l.resource_type}
                        {l.resource_id ? (
                          <span className="block text-xs text-ocean-400" dir="ltr">
                            {l.resource_id}
                          </span>
                        ) : null}
                      </td>
                      <td
                        className="px-4 py-3 text-ocean-600 max-w-xs truncate"
                        title={l.details || ''}
                      >
                        {l.details || '-'}
                      </td>
                      <td className="px-4 py-3 text-ocean-400 text-xs" dir="ltr">
                        {l.ip || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {!loading && logs.length < total && (
          <div className="mt-4 text-center">
            <button
              onClick={() => fetchLogs(true)}
              disabled={loading}
              className="rounded-full border border-emerald-200 bg-white px-6 py-2.5 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
            >
              {t('loadMore')} ({logs.length}/{total})
            </button>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
