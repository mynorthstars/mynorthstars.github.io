'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  Box,
  FileText,
  LayoutDashboard,
  Mail,
  ScrollText,
  ShoppingCart,
  Users,
  Wallet
} from 'lucide-react';

import {
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'لوحة الإدارة',
    welcome: 'مرحباً،',
    quickStats: 'إحصائيات سريعة',
    paidOrders: 'الطلبات المدفوعة',
    quoteRequests: 'طلبات العروض',
    revenue: 'إجمالي الإيرادات',
    lowStock: 'منتجات مخزون منخفض',
    ordersTitle: 'آخر الطلبات',
    viewAllOrders: 'عرض جميع الطلبات',
    quickActions: 'الإجراءات السريعة',
    reportsTitle: 'التقارير اليومية',
    stockTitle: 'إدارة المخزون',
    usersTitle: 'إدارة المستخدمين',
    auditTitle: 'سجل التدقيق',
    noOrders: 'لا توجد طلبات',
    paid: 'مدفوع',
    loading: 'جاري التحميل...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    currency: 'ر.م',
    revenue30: 'الإيرادات – آخر ٣٠ يومًا',
    monthlyRevenue: 'الإيرادات الشهرية',
    funnel7: 'مسار التحويل – آخر ٧ أيام',
    leadsTitle: 'آخر طلبات العروض',
    viewAllLeads: 'عرض الكل',
    noLeads: 'لا توجد طلبات عروض',
    visits: 'الزيارات',
    pkgClicks: 'نقرات الباقات',
    started: 'بدأوا الحجز',
    payClicks: 'نقرات الدفع',
    waOrders: 'طلبات واتساب',
    apiOnline: 'الخدمة متصلة',
    apiOffline: 'الخدمة غير متصلة'
  },
  en: {
    title: 'Admin Dashboard',
    welcome: 'Welcome,',
    quickStats: 'Quick Stats',
    paidOrders: 'Paid Orders',
    quoteRequests: 'Quote Requests',
    revenue: 'Total Revenue',
    lowStock: 'Low Stock Items',
    ordersTitle: 'Recent Orders',
    viewAllOrders: 'View All Orders',
    quickActions: 'Quick Actions',
    reportsTitle: 'Daily Reports',
    stockTitle: 'Stock Management',
    usersTitle: 'User Management',
    auditTitle: 'Audit Log',
    noOrders: 'No orders',
    paid: 'Paid',
    loading: 'Loading...',
    error: 'An error occurred. Please try again.',
    currency: 'MYR',
    revenue30: 'Revenue – last 30 days',
    monthlyRevenue: 'Monthly revenue',
    funnel7: 'Conversion funnel – last 7 days',
    leadsTitle: 'Recent Quote Requests',
    viewAllLeads: 'View all',
    noLeads: 'No quote requests',
    visits: 'Visits',
    pkgClicks: 'Package clicks',
    started: 'Started booking',
    payClicks: 'Payment clicks',
    waOrders: 'WhatsApp orders',
    apiOnline: 'API online',
    apiOffline: 'API offline'
  }
};

interface Order {
  ref: string;
  amount: number;
  currency: string;
  email: string;
  at: string;
  status?: string;
}

interface Lead {
  name?: string;
  phone?: string;
  email?: string;
  dest?: string;
  at?: string;
}

interface FunnelTotals {
  visits: number;
  packageClicks: number;
  started: number;
  reachedReview: number;
  payClicks: number;
  whatsappOrders: number;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [stats, setStats] = useState({ orders: 0, leads: 0, revenue: 0, lowStock: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [recentLeads, setRecentLeads] = useState<Lead[]>([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState<Array<[string, number]>>([]);
  const [funnel, setFunnel] = useState<FunnelTotals | null>(null);
  const [revenueSeries, setRevenueSeries] = useState<
    Array<{ date: string; amount: number; orders: number }>
  >([]);
  const [health, setHealth] = useState<boolean | null>(null);
  const [integrations, setIntegrations] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const maxRevenue = Math.max(...revenueSeries.map((d) => d.amount), 1);
  const funnelStages = funnel
    ? [
        { key: 'visits', label: t('visits'), value: funnel.visits },
        { key: 'packageClicks', label: t('pkgClicks'), value: funnel.packageClicks },
        { key: 'started', label: t('started'), value: funnel.started },
        { key: 'payClicks', label: t('payClicks'), value: funnel.payClicks },
        { key: 'whatsappOrders', label: t('waOrders'), value: funnel.whatsappOrders }
      ]
    : [];
  const funnelMax = Math.max(...funnelStages.map((s) => s.value), 1);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      adminFetch('/orders'),
      adminFetch('/stats'),
      adminFetch('/health'),
      adminFetch('/stats/revenue'),
      adminFetch('/reports')
    ])
      .then(async ([ordersRes, statsRes, healthRes, revenueRes, reportsRes]) => {
        if (ordersRes.status === 401) {
          router.replace('/admin/login/');
          return;
        }
        const ordersData = await ordersRes.json();
        const statsData = statsRes.ok ? await statsRes.json() : {};
        const healthData = healthRes.ok ? await healthRes.json() : null;
        setHealth(Boolean(healthData && healthData.ok));
        setIntegrations((healthData && healthData.integrations) || {});
        if (revenueRes.ok) {
          const revenueData = await revenueRes.json();
          setRevenueSeries(revenueData.series || []);
        }
        if (reportsRes.ok) {
          const reportsData = await reportsRes.json();
          const reports: Array<{ funnel?: Record<string, number> }> = reportsData.reports || [];
          if (reports.length > 0) {
            const agg: FunnelTotals = {
              visits: 0,
              packageClicks: 0,
              started: 0,
              reachedReview: 0,
              payClicks: 0,
              whatsappOrders: 0
            };
            reports.slice(0, 7).forEach((r) => {
              const f = r.funnel || {};
              agg.visits += f.visits || 0;
              agg.packageClicks += f.packageClicks || 0;
              agg.started += f.started || 0;
              agg.reachedReview += f.reachedReview || 0;
              agg.payClicks += f.payClicks || 0;
              agg.whatsappOrders += f.whatsappOrders || 0;
            });
            setFunnel(agg);
          }
        }
        const allOrders: Order[] = ordersData.orders || [];
        const months = new Map<string, number>();
        allOrders.forEach((o) => {
          if (!o.at) return;
          const month = String(o.at).slice(0, 7);
          months.set(month, (months.get(month) || 0) + (Number(o.amount) || 0));
        });
        setMonthlyRevenue(
          Array.from(months.entries())
            .sort((a, b) => b[0].localeCompare(a[0]))
            .slice(0, 6)
        );
        setRecentOrders(allOrders.slice(0, 5));
        setRecentLeads((ordersData.leads || []).slice(0, 5));
        setStats({
          orders: statsData.orders ?? ordersData.counts?.orders ?? 0,
          leads: statsData.leads ?? ordersData.counts?.leads ?? 0,
          revenue: statsData.revenue ?? 0,
          lowStock: statsData.lowStock ?? 0
        });
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  }, [user]);

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  return (
    <AdminShell
      title={t('title')}
      icon={LayoutDashboard}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">
            {t('welcome')} <span dir="ltr">{user?.email || ''}</span>
          </h2>
          <p className="text-sm text-ocean-500 flex items-center gap-2">
            {t('quickStats')}
            <span
              className={`inline-flex items-center gap-1 text-xs font-bold ${
                health ? 'text-emerald-600' : health === false ? 'text-red-600' : 'text-ocean-400'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health ? 'bg-emerald-500' : health === false ? 'bg-red-500' : 'bg-ocean-300'
                }`}
              />
              {health === null ? '…' : health ? t('apiOnline') : t('apiOffline')}
            </span>
          </p>
          {Object.keys(integrations).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {Object.entries(integrations).map(([name, on]) => (
                <span
                  key={name}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                    on ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-red-500'}`}
                  />
                  {name}
                </span>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center text-ocean-400 py-12">{t('loading')}</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard
                icon={ShoppingCart}
                label={t('paidOrders')}
                value={stats.orders}
                color="emerald"
              />
              <StatCard icon={Mail} label={t('quoteRequests')} value={stats.leads} color="gold" />
              <StatCard
                icon={Wallet}
                label={t('revenue')}
                value={`${(stats.revenue / 100).toLocaleString()} ${t('currency')}`}
                color="ocean"
              />
              <StatCard icon={Box} label={t('lowStock')} value={stats.lowStock} color="red" />
            </div>

            <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {revenueSeries.length > 0 && (
                <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                  <h3 className="mb-4 font-display text-lg font-bold text-ocean-700">
                    {t('revenue30')}
                  </h3>
                  <div
                    className="flex h-28 items-end gap-0.5"
                    role="img"
                    aria-label={t('revenue30')}
                  >
                    {revenueSeries.map((day) => (
                      <div
                        key={day.date}
                        title={`${day.date} · ${(day.amount / 100).toLocaleString()} ${t('currency')} · ${day.orders}`}
                        className="flex-1 rounded-t bg-emerald-500/80 transition-colors hover:bg-emerald-600"
                        style={{
                          height: `${Math.max(2, Math.round((day.amount / maxRevenue) * 100))}%`
                        }}
                      />
                    ))}
                  </div>
                  {monthlyRevenue.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {monthlyRevenue.map(([month, amount]) => (
                        <span
                          key={month}
                          className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700"
                          dir="ltr"
                        >
                          {month} · {(amount / 100).toLocaleString()} {t('currency')}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {funnelStages.length > 0 && (
                <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                  <h3 className="mb-4 font-display text-lg font-bold text-ocean-700">
                    {t('funnel7')}
                  </h3>
                  <div className="space-y-2.5">
                    {funnelStages.map((s) => (
                      <div key={s.key} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 text-xs font-bold text-ocean-600">
                          {s.label}
                        </span>
                        <div className="h-5 flex-1 overflow-hidden rounded-lg bg-sand-100">
                          <div
                            className="h-full rounded-lg bg-gold-500 transition-all"
                            style={{
                              width:
                                Math.max(
                                  Math.round((s.value / funnelMax) * 100),
                                  s.value > 0 ? 2 : 0
                                ) + '%'
                            }}
                          />
                        </div>
                        <span className="w-12 text-end text-xs font-bold text-ocean-800" dir="ltr">
                          {s.value.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
                <div className="p-6 border-b border-emerald-50 flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-ocean-700">
                    {t('ordersTitle')}
                  </h3>
                  <Link
                    href="/admin/orders/"
                    className="text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                  >
                    {t('viewAllOrders')} <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
                <div className="divide-y divide-emerald-50">
                  {recentOrders.length === 0 ? (
                    <div className="p-6 text-center text-ocean-400 text-sm">{t('noOrders')}</div>
                  ) : (
                    recentOrders.map((o) => (
                      <div key={o.ref} className="p-4 flex items-center justify-between">
                        <div className="flex-1">
                          <p className="font-bold text-ocean-800" dir="ltr">
                            {o.ref}
                          </p>
                          <p className="text-xs text-ocean-400" dir="ltr">
                            {o.email || '-'}
                          </p>
                        </div>
                        <div className="text-end" dir="ltr">
                          <p className="font-bold text-ocean-800">
                            {(o.amount / 100).toLocaleString()}{' '}
                            {(o.currency || 'myr').toUpperCase()}
                          </p>
                          <p className="text-xs text-emerald-600 font-bold">
                            {o.status || t('paid')}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-8">
                <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-6">
                  <h3 className="font-display font-bold text-lg text-ocean-700 mb-6">
                    {t('quickActions')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <QuickAction icon={FileText} label={t('reportsTitle')} href="/admin/reports/" />
                    <QuickAction icon={Box} label={t('stockTitle')} href="/admin/stock/" />
                    <QuickAction icon={Users} label={t('usersTitle')} href="/admin/users/" />
                    <QuickAction icon={ScrollText} label={t('auditTitle')} href="/admin/audit/" />
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
                  <div className="p-6 border-b border-emerald-50 flex items-center justify-between">
                    <h3 className="font-display font-bold text-lg text-ocean-700">
                      {t('leadsTitle')}
                    </h3>
                    <Link
                      href="/admin/inquiries/"
                      className="text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                    >
                      {t('viewAllLeads')} <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="divide-y divide-emerald-50">
                    {recentLeads.length === 0 ? (
                      <div className="p-6 text-center text-ocean-400 text-sm">{t('noLeads')}</div>
                    ) : (
                      recentLeads.map((l, i) => (
                        <div key={`${l.at || ''}-${i}`} className="p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-bold text-ocean-800">{l.name || '-'}</p>
                            {l.dest && (
                              <span className="rounded-full bg-gold-50 px-2.5 py-0.5 text-xs font-bold text-gold-600">
                                {l.dest}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-ocean-400" dir="ltr">
                            {l.phone || l.email || '-'}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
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
      <p className="font-display font-black text-2xl" dir="ltr">
        {value}
      </p>
    </div>
  );
}

function QuickAction({
  icon: Icon,
  label,
  href
}: {
  icon: React.ElementType;
  label: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="w-full flex items-center gap-3 rounded-xl border border-emerald-100 bg-white p-4 text-start hover:bg-emerald-50 transition-colors"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <span className="font-bold text-ocean-700">{label}</span>
    </Link>
  );
}
