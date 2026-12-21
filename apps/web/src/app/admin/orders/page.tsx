'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Search, Download, ArrowRight } from 'lucide-react';

const API_BASE = 'https://northstars.my/api/admin';

const TR = {
  ar: {
    title: 'إدارة الطلبات',
    subtitle: 'عرض وتتبع جميع الحجوزات المدفوعة وطلبات العروض',
    paidOrders: 'الحجوزات المدفوعة',
    quoteRequests: 'طلبات العروض المجانية',
    allOrders: 'الجميع',
    ref: 'رقم المرجع',
    name: 'الاسم',
    amount: 'المبلغ',
    email: 'البريد الإلكتروني',
    date: 'التاريخ',
    type: 'النوع',
    order: 'طلب',
    lead: 'عرض سعر',
    paid: 'مدفوع',
    search: 'البحث حسب المرجع أو البريد...',
    export: 'تصدير CSV',
    loading: 'جاري التحميل...',
    noData: 'لا توجد بيانات',
    backToDashboard: 'العودة إلى لوحة التحكم',
    currency: 'ر.م',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    logout: 'تسجيل الخروج',
    status: 'الحالة'
  },
  en: {
    title: 'Order Management',
    subtitle: 'View and track all paid bookings and quote requests',
    paidOrders: 'Paid Orders',
    quoteRequests: 'Quote Requests',
    allOrders: 'All',
    ref: 'Reference',
    name: 'Name',
    amount: 'Amount',
    email: 'Email',
    date: 'Date',
    type: 'Type',
    order: 'Order',
    lead: 'Quote',
    paid: 'Paid',
    search: 'Search by reference or email...',
    export: 'Export CSV',
    loading: 'Loading...',
    noData: 'No data',
    backToDashboard: 'Back to dashboard',
    currency: 'MYR',
    error: 'An error occurred. Please try again.',
    logout: 'Logout',
    status: 'Status'
  }
};

interface Record {
  ref: string;
  name?: string;
  phone?: string;
  email: string;
  dest?: string;
  amount?: number;
  currency?: string;
  at: string;
  type: 'order' | 'lead';
  marketing?: boolean;
}

interface ApiOrder {
  ref?: string;
  email?: string;
  amount?: number;
  currency?: string;
  at?: string;
}

interface ApiLead {
  name?: string;
  phone?: string;
  email?: string;
  dest?: string;
  at?: string;
  marketing?: boolean;
}

export default function AdminOrders() {
  const router = useRouter();
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [records, setRecords] = useState<Record[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'order' | 'lead'>('all');

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  useEffect(() => {
    const token = localStorage.getItem('ns_admin_token');
    if (!token) {
      router.replace('/admin/login/');
      return;
    }
    fetch(`${API_BASE}/orders`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem('ns_admin_token');
          localStorage.removeItem('ns_admin_user');
          router.replace('/admin/login/');
          return;
        }
        return res.json();
      })
      .then((data) => {
        const combined: Record[] = [
          ...(data.orders || []).map((o: ApiOrder) => ({
            ref: o.ref ?? '',
            email: o.email ?? '',
            amount: o.amount,
            currency: o.currency,
            at: o.at ?? '',
            type: 'order' as const
          })),
          ...(data.leads || []).map((l: ApiLead) => ({
            ref: l.name ?? '',
            name: l.name,
            phone: l.phone,
            email: l.email ?? '',
            dest: l.dest,
            at: l.at ?? '',
            type: 'lead' as const,
            marketing: l.marketing
          }))
        ];
        combined.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
        setRecords(combined);
      })
      .catch((err) => setError(err instanceof Error ? err.message : t('error')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = records.filter((r) => {
    const matchSearch =
      r.ref.toLowerCase().includes(search.toLowerCase()) ||
      (r.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.name || '').toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || r.type === typeFilter;
    return matchSearch && matchType;
  });

  const handleExport = () => {
    const esc = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [['type', 'ref_or_name', 'amount_or_phone', 'email', 'detail', 'date']];
    filtered.forEach((r) => {
      if (r.type === 'order') {
        rows.push(['order', r.ref, String(r.amount ?? 0), r.email, r.currency || '', r.at]);
      } else {
        rows.push(['lead', r.name || '', r.phone || '', r.email, r.dest || '', r.at]);
      }
    });
    const BOM = String.fromCharCode(0xfeff);
    const NEWLINE = String.fromCharCode(13, 10);
    const csv = BOM + rows.map((r) => r.map(esc).join(',')).join(NEWLINE);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'northstar-orders-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  const handleLogout = () => {
    localStorage.removeItem('ns_admin_token');
    localStorage.removeItem('ns_admin_user');
    router.replace('/admin/login/');
  };

  // Build table rows as React elements to avoid JSX map parsing issues
  const tableRows = filtered.map((r) => {
    const phoneEl =
      r.type === 'lead' && r.phone ? (
        <span className="text-xs text-ocean-400 dir-ltr">{r.phone}</span>
      ) : null;
    const amountEl =
      r.type === 'order' ? (
        <>
          {(r.amount ?? 0) / 100} {t('currency')}
          <br />
          <span className="text-xs text-ocean-400">{r.currency?.toUpperCase()}</span>
        </>
      ) : (
        '-'
      );
    const typeBadge =
      r.type === 'order' ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
          {t('order')}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold-50 text-gold-700 text-xs font-bold">
          {t('lead')}
        </span>
      );
    return (
      <tr key={r.ref + r.at} className="hover:bg-emerald-50">
        <td className="px-4 py-3 font-bold text-ocean-800 dir-ltr">{r.ref}</td>
        <td className="px-4 py-3 text-ocean-700">
          <div className="font-bold">{r.name || r.ref}</div>
          {phoneEl}
        </td>
        <td className="px-4 py-3 dir-ltr">{amountEl}</td>
        <td className="px-4 py-3 text-ocean-700 dir-ltr">{r.email || '-'}</td>
        <td className="px-4 py-3 text-ocean-700 dir-ltr">
          {new Date(r.at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}
        </td>
        <td className="px-4 py-3">{typeBadge}</td>
        <td className="px-4 py-3">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold">
            {t('paid')}
          </span>
        </td>
      </tr>
    );
  });

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-sand-100">
        <span className="text-ocean-600 font-bold text-sm">{t('loading')}</span>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-sand-100 pb-12">
      <header className="bg-ocean-900 text-sand-100 px-4 sm:px-6 lg:px-8 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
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
          <a
            href="/admin/dashboard/"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
          >
            {t('backToDashboard')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
            <p className="text-xs font-bold text-ocean-400 mb-1">{t('paidOrders')}</p>
            <p className="font-display font-black text-2xl text-emerald-600">
              {records.filter((r) => r.type === 'order').length}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
            <p className="text-xs font-bold text-ocean-400 mb-1">{t('quoteRequests')}</p>
            <p className="font-display font-black text-2xl text-gold-600">
              {records.filter((r) => r.type === 'lead').length}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
            <p className="text-xs font-bold text-ocean-400 mb-1">{t('allOrders')}</p>
            <p className="font-display font-black text-2xl text-ocean-700">{records.length}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ocean-400"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder={t('search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-emerald-200 pl-10 pr-4 py-3 text-sm focus:border-emerald-400 focus:outline-none dir-ltr"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-bold border transition-colors ${
                typeFilter === 'all'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-ocean-600 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              {t('allOrders')}
            </button>
            <button
              onClick={() => setTypeFilter('order')}
              className={`px-4 py-2 rounded-lg text-sm font-bold border transition-colors ${
                typeFilter === 'order'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-ocean-600 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              {t('order')}
            </button>
            <button
              onClick={() => setTypeFilter('lead')}
              className={`px-4 py-2 rounded-lg text-sm font-bold border transition-colors ${
                typeFilter === 'lead'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-ocean-600 border-emerald-200 hover:bg-emerald-50'
              }`}
            >
              {t('lead')}
            </button>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-5 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> {t('export')}
          </button>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th className="px-4 py-3 font-bold text-left">{t('ref')}</th>
                  <th className="px-4 py-3 font-bold text-left">{t('name')}</th>
                  <th className="px-4 py-3 font-bold text-left dir-ltr">{t('amount')}</th>
                  <th className="px-4 py-3 font-bold text-left">{t('email')}</th>
                  <th className="px-4 py-3 font-bold text-left dir-ltr">{t('date')}</th>
                  <th className="px-4 py-3 font-bold text-left">{t('type')}</th>
                  <th className="px-4 py-3 font-bold text-left">{t('status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-ocean-400">
                      {t('noData')}
                    </td>
                  </tr>
                ) : (
                  tableRows
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
