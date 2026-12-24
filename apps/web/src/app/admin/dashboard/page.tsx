'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  Box,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Mail,
  ScrollText,
  ShoppingCart,
  TrendingUp,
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
    title: 'لوحة التحكم',
    welcome: 'مرحباً،',
    overview: 'نظرة عامة',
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
    apiOffline: 'الخدمة غير متصلة',
    today: 'إيرادات اليوم',
    avgOrder: 'متوسط قيمة الطلب',
    integrations: 'التكاملات',
    perOrder: 'لكل طلب'
  },
  en: {
    title: 'Admin Dashboard',
    welcome: 'Welcome,',
    overview: 'Overview',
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
    apiOffline: 'API offline',
    today: "Today's revenue",
    avgOrder: 'Average order value',
    integrations: 'Integrations',
    perOrder: 'per order'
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
  const todayRevenue = Number(revenueSeries[revenueSeries.length - 1]?.amount) || 0;
  const avgOrder = stats.orders > 0 ? Math.round(stats.revenue / stats.orders / 100) : 0;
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
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600">
              {t('overview')}
            </p>
            <h2 className="font-display text-2xl font-black text-ocean-900">
              {t('welcome')} <span dir="ltr">{user?.email || ''}</span>
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  health
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : health === false
                      ? 'border-red-200 bg-red-50 text-red-700'
                      : 'border-emerald-100 bg-white text-ocean-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health ? 'bg-emerald-500' : health === false ? 'bg-red-500' : 'bg-ocean-300'
                  }`}
                />
                {health === null ? '…' : health ? t('apiOnline') : t('apiOffline')}
              </span>
              {Object.entries(integrations).map(([name, on]) => (
                <span
                  key={name}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                    on
                      ? 'border-emerald-100 bg-white text-ocean-600'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-red-500'}`}
                  />
                  {name}
                </span>
              ))}
            </div>
          </div>
          <Link
            href="/admin/orders/"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700"
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            {t('viewAllOrders')}
          </Link>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                icon={ShoppingCart}
                label={t('paidOrders')}
                value={stats.orders.toLocaleString()}
                hint={
                  stats.orders > 0
                    ? `${t('perOrder')} · ${avgOrder.toLocaleString()} ${t('currency')}`
                    : undefined
                }
                tone="emerald"
              />
              <StatCard
                icon={Mail}
                label={t('quoteRequests')}
                value={stats.leads.toLocaleString()}
                tone="gold"
              />
              <StatCard
                icon={Wallet}
                label={t('revenue')}
                value={`${(stats.revenue / 100).toLocaleString()} ${t('currency')}`}
                hint={`${t('today')}: ${(todayRevenue / 100).toLocaleString()} ${t('currency')}`}
                tone="ocean"
              />
              <StatCard
                icon={Box}
                label={t('lowStock')}
                value={stats.lowStock.toLocaleString()}
                tone={stats.lowStock > 0 ? 'red' : 'emerald'}
              />
            </div>

            <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
              {revenueSeries.length > 0 && (
                <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="font-display text-base font-black text-ocean-900">
                      {t('revenue30')}
                    </h3>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <TrendingUp className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <div
                    className="flex h-36 items-end gap-1 rounded-xl bg-sand-50/70 p-3"
                    role="img"
                    aria-label={t('revenue30')}
                  >
                    {revenueSeries.map((day) => (
                      <div
                        key={day.date}
                        title={`${day.date} · ${(day.amount / 100).toLocaleString()} ${t('currency')} · ${day.orders}`}
                        className="flex-1 rounded-t-md bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all hover:from-emerald-700 hover:to-emerald-500"
                        style={{
                          height: `${Math.max(3, Math.round((day.amount / maxRevenue) * 100))}%`
                        }}
                      />
                    ))}
                  </div>
                  {monthlyRevenue.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {monthlyRevenue.map(([month, amount]) => (
                        <span
                          key={month}
                          className="rounded-lg bg-sand-50 px-2.5 py-1 text-[11px] font-bold text-ocean-600 ring-1 ring-inset ring-emerald-100"
                          dir="ltr"
                        >
                          {month} · {(amount / 100).toLocaleString()} {t('currency')}
                        </span>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {funnelStages.length > 0 && (
                <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                  <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                    {t('funnel7')}
                  </h3>
                  <div className="space-y-3">
                    {funnelStages.map((s, index) => (
                      <div key={s.key} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 text-xs font-bold text-ocean-600">
                          {s.label}
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-sand-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-300 transition-all"
                            style={{
                              width:
                                Math.max(
                                  Math.round((s.value / funnelMax) * 100),
                                  s.value > 0 ? 4 : 0
                                ) + '%',
                              opacity: 1 - index * 0.1
                            }}
                          />
                        </div>
                        <span className="w-12 text-end text-xs font-black text-ocean-800" dir="ltr">
                          {s.value.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm lg:col-span-2">
                <div className="flex items-center justify-between border-b border-emerald-50 px-5 py-4 sm:px-6">
                  <h3 className="font-display text-base font-black text-ocean-900">
                    {t('ordersTitle')}
                  </h3>
                  <Link
                    href="/admin/orders/"
                    className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
                  >
                    {t('viewAllOrders')}
                    <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                  </Link>
                </div>
                <div className="divide-y divide-emerald-50">
                  {recentOrders.length === 0 ? (
                    <div className="p-8 text-center text-sm text-ocean-400">{t('noOrders')}</div>
                  ) : (
                    recentOrders.map((o) => (
                      <Link
                        key={o.ref}
                        href="/admin/orders/"
                        className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-sand-50/70 sm:px-6"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-ocean-800" dir="ltr">
                            {o.ref}
                          </p>
                          <p className="truncate text-xs text-ocean-400" dir="ltr">
                            {o.email || '-'}
                          </p>
                        </div>
                        <div className="shrink-0 text-end" dir="ltr">
                          <p className="text-sm font-black text-ocean-900">
                            {(o.amount / 100).toLocaleString()}{' '}
                            {(o.currency || 'myr').toUpperCase()}
                          </p>
                          <p
                            className={`text-[11px] font-bold ${
                              (o.status || 'paid') === 'paid' ? 'text-emerald-600' : 'text-gold-600'
                            }`}
                          >
                            {o.status || t('paid')}
                          </p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </section>

              <div className="space-y-6">
                <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
                  <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                    {t('quickActions')}
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <QuickAction
                      icon={FileText}
                      label={t('reportsTitle')}
                      href="/admin/reports/"
                      tone="emerald"
                    />
                    <QuickAction
                      icon={Box}
                      label={t('stockTitle')}
                      href="/admin/stock/"
                      tone="gold"
                    />
                    <QuickAction
                      icon={Users}
                      label={t('usersTitle')}
                      href="/admin/users/"
                      tone="ocean"
                    />
                    <QuickAction
                      icon={ScrollText}
                      label={t('auditTitle')}
                      href="/admin/audit/"
                      tone="emerald"
                    />
                  </div>
                </section>

                <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-emerald-50 px-5 py-4">
                    <h3 className="font-display text-base font-black text-ocean-900">
                      {t('leadsTitle')}
                    </h3>
                    <Link
                      href="/admin/inquiries/"
                      className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
                    >
                      {t('viewAllLeads')}
                      <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="divide-y divide-emerald-50">
                    {recentLeads.length === 0 ? (
                      <div className="p-8 text-center text-sm text-ocean-400">{t('noLeads')}</div>
                    ) : (
                      recentLeads.map((l, i) => (
                        <div key={`${l.at || ''}-${i}`} className="px-5 py-3.5">
                          <div className="flex items-center justify-between gap-3">
                            <p className="truncate text-sm font-bold text-ocean-800">
                              {l.name || '-'}
                            </p>
                            {l.dest && (
                              <span className="shrink-0 rounded-full bg-gold-50 px-2.5 py-0.5 text-[11px] font-bold text-gold-600">
                                {l.dest}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-ocean-400" dir="ltr">
                            {l.phone || l.email || '-'}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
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
  hint,
  tone
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  hint?: string;
  tone: 'emerald' | 'gold' | 'ocean' | 'red';
}) {
  const TONES = {
    emerald: { chip: 'bg-emerald-50 text-emerald-600', bar: 'from-emerald-500 to-emerald-400' },
    gold: { chip: 'bg-gold-50 text-gold-600', bar: 'from-gold-500 to-gold-300' },
    ocean: { chip: 'bg-ocean-50 text-ocean-600', bar: 'from-ocean-600 to-ocean-400' },
    red: { chip: 'bg-red-50 text-red-600', bar: 'from-red-500 to-red-400' }
  } as const;
  const palette = TONES[tone];
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ocean-900/5">
      <div
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${palette.bar} opacity-80`}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-ocean-400">{label}</p>
          <p
            className="mt-2 font-display text-2xl font-black tracking-tight text-ocean-900"
            dir="ltr"
          >
            {value}
          </p>
          {hint && <p className="mt-1 truncate text-[11px] font-semibold text-ocean-400">{hint}</p>}
        </div>
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${palette.chip}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

function QuickAction({
  icon: Icon,
  label,
  href,
  tone
}: {
  icon: React.ElementType;
  label: string;
  href: string;
  tone: 'emerald' | 'gold' | 'ocean';
}) {
  const TONES = {
    emerald: 'bg-emerald-50 text-emerald-600',
    gold: 'bg-gold-50 text-gold-600',
    ocean: 'bg-ocean-50 text-ocean-600'
  } as const;
  return (
    <Link
      href={href}
      className="group flex items-center gap-2.5 rounded-xl border border-emerald-100 bg-white p-2.5 text-start transition-all hover:border-emerald-200 hover:bg-sand-50/70"
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-xs font-bold leading-snug text-ocean-700">{label}</span>
      <ChevronRight
        className="h-3.5 w-3.5 shrink-0 text-ocean-300 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100"
        aria-hidden="true"
      />
    </Link>
  );
}
