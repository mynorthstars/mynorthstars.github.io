'use client';

import { useEffect, useState } from 'react';
import { Mail, Users, ShoppingCart, CreditCard, FileText, Clock, ShieldCheck, ArrowRight } from 'lucide-react';

const API_BASE = 'https://northstars.my/api/admin';

const TR = {
  ar: {
    title: 'لوحة الإدارة',
    welcome: 'مرحباً،',
    quickStats: 'إحصائيات سريعة',
    paidOrders: 'الطلبات المدفوعة',
    quoteRequests: 'طلبات العروض',
    totalRecords: 'إجمالي السجلات',
    lowStock: 'منتجات مخزون منخفض',
    ordersTitle: 'آخر الطلبات',
    viewAllOrders: 'عرض جميع الطلبات',
    stockTitle: 'إدارة المخزون',
    viewAllStock: 'عرض كل المخزون',
    usersTitle: 'إدارة المستخدمين',
    viewAllUsers: 'عرض كل المستخدمين',
    reportsTitle: 'التقارير اليومية',
    generateReport: 'إنشاء تقرير',
    shareReport: 'مشاركة عبر واتساب',
    noOrders: 'لا توجد طلبات',
    noLeads: 'لا توجد طلبات عروض',
    amount: 'المبلغ',
    ref: 'رقم المرجع',
    email: 'البريد',
    date: 'التاريخ',
    status: 'الحالة',
    paid: 'مدفوع',
    loading: 'جاري التحميل...',
    logout: 'تسجيل الخروج',
    backToSite: 'العودة للموقع',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.'
  },
  en: {
    title: 'Admin Dashboard',
    welcome: 'Welcome,',
    quickStats: 'Quick Stats',
    paidOrders: 'Paid Orders',
    quoteRequests: 'Quote Requests',
    totalRecords: 'Total Records',
    lowStock: 'Low Stock Items',
    ordersTitle: 'Recent Orders',
    viewAllOrders: 'View All Orders',
    stockTitle: 'Stock Management',
    viewAllStock: 'View All Stock',
    usersTitle: 'User Management',
    viewAllUsers: 'View All Users',
    reportsTitle: 'Daily Reports',
    generateReport: 'Generate Report',
    shareReport: 'Share via WhatsApp',
    noOrders: 'No orders',
    noLeads: 'No quote requests',
    amount: 'Amount',
    ref: 'Reference',
    email: 'Email',
    date: 'Date',
    status: 'Status',
    paid: 'Paid',
    loading: 'Loading...',
    logout: 'Logout',
    backToSite: 'Back to website',
    error: 'An error occurred. Please try again.'
  }
};

interface AdminUser {
  id: string;
  email: string;
  role: string;
}

interface Order {
  ref: string;
  amount: number;
  currency: string;
  email: string;
  at: string;
  type: string;
}

interface Lead {
  name: string;
  phone: string;
  email: string;
  dest: string;
  at: string;
}

export default function AdminDashboard() {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [user, setUser] = useState<AdminUser | null>(null);
  const [stats, setStats] = useState({ orders: 0, leads: 0, total: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    const token = localStorage.getItem('ns_admin_token');
    if (!token) {
      window.location.href = '/admin/login/';
      return;
    }
    const stored = localStorage.getItem('ns_admin_user');
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        /* ignore */
      }
    }
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const token = localStorage.getItem('ns_admin_token');
      const res = await fetch(`${API_BASE}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) {
        localStorage.removeItem('ns_admin_token');
        localStorage.removeItem('ns_admin_user');
        window.location.href = '/admin/login/';
        return;
      }
      if (!res.ok) throw new Error(t('error'));
      const data = await res.json();
      setStats({
        orders: data.counts?.orders ?? 0,
        leads: data.counts?.leads ?? 0,
        total: (data.counts?.orders ?? 0) + (data.counts?.leads ?? 0)
      });
      setRecentOrders((data.orders || []).slice(0, 5));
      setRecentLeads((data.leads || []).slice(0, 5));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ns_admin_token');
    localStorage.removeItem('ns_admin_user');
    window.location.href = '/admin/login/';
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-sand-100">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-ocean-600 font-bold text-sm">{t('loading')}</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-sand-100 pb-12">
      {/* Header */}
      <header className="bg-ocean-900 text-sand-100 px-4 sm:px-6 lg:px-8 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display font-bold text-lg text-sand-100">{t('title')}</h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setLang('ar')}
              className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
                lang === 'ar' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-white text-ocean-600 border-emerald-200'
              }`}
            >
              AR
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
                lang === 'en' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-white text-ocean-600 border-emerald-200'
              }`}
            >
              EN
            </button>
            <span className="text-sm text-sand-300 dir-ltr">
              {user?.email || ''} ({user?.role || ''})
            </span>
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
        {/* Welcome */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">
              {t('welcome')} {user?.email || ''}
            </h2>
            <p className="text-sm text-ocean-500">
              لوحة الإدارة – NorthStar Travel
            </p>
          </div>
          <a
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
          >
            {t('backToSite')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={ShoppingCart}
            label={t('paidOrders')}
            value={stats.orders}
            color="emerald"
          />
          <StatCard
            icon={Mail}
            label={t('quoteRequests')}
            value={stats.leads}
            color="gold"
          />
          <StatCard
            icon={Users}
            label={t('totalRecords')}
            value={stats.total}
            color="ocean"
          />
          <StatCard
            icon={Clock}
            label={t('lowStock')}
            value="–"
            color="red"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Orders */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
            <div className="p-6 border-b border-emerald-50 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-ocean-700">{t('ordersTitle')}</h3>
              <a
                href="/admin/orders/"
                className="text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
              >
                {t('viewAllOrders')} <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <div className="divide-y divide-emerald-50">
              {recentOrders.length === 0 ? (
                <div className="p-6 text-center text-ocean-400 text-sm">{t('noOrders')}</div>
              ) : (
                recentOrders.map((o) => (
                  <div key={o.ref} className="p-4 flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-bold text-ocean-800 dir-ltr">{o.ref}</p>
                      <p className="text-xs text-ocean-400 dir-ltr">{o.email || '-'}</p>
                    </div>
                    <div className="text-right dir-ltr">
                      <p className="font-bold text-ocean-800">
                        {o.amount / 100} {o.currency.toUpperCase()}
                      </p>
                      <p className="text-xs text-emerald-600 font-bold">{t('paid')}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-6">
            <h3 className="font-display font-bold text-lg text-ocean-700 mb-6">
              الإجراءات السريعة
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <QuickAction
                icon={FileText}
                label={t('reportsTitle')}
                onClick={() => (window.location.href = '/admin/reports/')}
              />
              <QuickAction
                icon={CreditCard}
                label={t('stockTitle')}
                onClick={() => (window.location.href = '/admin/stock/')}
              />
              <QuickAction
                icon={Users}
                label={t('usersTitle')}
                onClick={() => (window.location.href = '/admin/users/')}
              />
              <QuickAction
                icon={Clock}
                label={t('generateReport')}
                onClick={() => {
                  const token = localStorage.getItem('ns_admin_token');
                  fetch(`${API_BASE}/reports/run`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` }
                  }).then(() => {
                    window.location.href = '/admin/reports/';
                  });
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: 'emerald' | 'gold' | 'ocean' | 'red';
}) {
  const colors: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    gold: 'bg-gold-50 text-gold-600 border-gold-100',
    ocean: 'bg-ocean-50 text-ocean-600 border-ocean-100',
    red: 'bg-red-50 text-red-600 border-red-100'
  };
  return (
    <div className={`bg-white rounded-2xl p-6 shadow-sm border ${colors[color]}`}>
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white mb-4 shadow-sm">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-bold text-ocean-400 mb-1">{label}</p>
      <p className="font-display font-black text-2xl">{value}</p>
    </div>
  );
}

function QuickAction({
  icon: Icon,
  label,
  onClick
}: {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 rounded-xl border border-emerald-100 bg-white p-4 text-left hover:bg-emerald-50 transition-colors"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <span className="font-bold text-ocean-700">{label}</span>
    </button>
  );
}
