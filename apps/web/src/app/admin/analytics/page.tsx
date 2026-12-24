'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Clock,
  Download,
  Eye,
  Globe,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Tablet,
  Target,
  Users,
  Wallet
} from 'lucide-react';

import {
  AdminForbidden,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'تحليلات الموقع',
    subtitle: 'سلوك الزوار، مصادر الزيارات، التحويلات وأفضل الصفحات – بيانات مباشرة من موقعنا',
    refresh: 'تحديث',
    last7: '٧ أيام',
    last28: '٢٨ يومًا',
    last90: '٩٠ يومًا',
    export: 'تصدير CSV',
    loading: 'جاري التحميل...',
    error: 'تعذّر تحميل التحليلات، حاول مرة أخرى.',
    noData: 'لا توجد بيانات بعد – ستظهر هنا فور وصول أول الزيارات.',
    sessions: 'الجلسات',
    users: 'الزوار',
    pageviews: 'مشاهدات الصفحات',
    avgEngagement: 'متوسط التفاعل',
    bounceRate: 'نسبة الارتداد',
    conversionRate: 'معدل التحويل',
    conversions: 'التحويلات',
    revenue: 'الإيرادات المنسوبة',
    traffic: 'حركة الزيارات اليومية',
    sessionsLegend: 'جلسات',
    pageviewsLegend: 'مشاهدات',
    funnel: 'مسار التحويل',
    funnelPageView: 'زيارات الصفحات',
    funnelViewItem: 'مشاهدة منتج',
    funnelAddToCart: 'إضافة للسلة',
    funnelBeginCheckout: 'بدء الدفع',
    funnelPurchase: 'عملية شراء',
    funnelLead: 'طلب عرض',
    funnelWhatsapp: 'نقرات واتساب',
    topPages: 'أكثر الصفحات زيارة',
    page: 'الصفحة',
    views: 'مشاهدات',
    sources: 'مصادر الزيارات',
    sourceMedium: 'المصدر / الوسيط',
    conversionsCol: 'تحويلات',
    revenueCol: 'إيرادات',
    referrers: 'المواقع المحيلة',
    referrer: 'الموقع',
    devices: 'الأجهزة',
    desktop: 'حاسوب',
    mobile: 'جوال',
    tablet: 'لوحي',
    unknown: 'غير معروف',
    countries: 'الدول',
    country: 'الدولة',
    events: 'أحداث مخصصة',
    event: 'الحدث',
    count: 'العدد',
    products: 'أداء المنتجات',
    product: 'المنتج',
    carts: 'أُضيف للسلة',
    purchases: 'مشتريات',
    hourly: 'الزيارات حسب الساعة (بتوقيت ماليزيا)',
    realtime: 'الآن',
    activeNow: 'زائر نشط خلال ٣٠ دقيقة',
    activePages: 'الصفحات النشطة',
    direct: 'مباشر',
    seconds: 'ث',
    exportEmpty: 'لا توجد بيانات للتصدير'
  },
  en: {
    title: 'Site Analytics',
    subtitle: 'Visitor behaviour, acquisition, conversions and top pages – live first-party data',
    refresh: 'Refresh',
    last7: '7 days',
    last28: '28 days',
    last90: '90 days',
    export: 'Export CSV',
    loading: 'Loading...',
    error: 'Could not load analytics. Please try again.',
    noData: 'No data yet – visits will appear here as soon as they arrive.',
    sessions: 'Sessions',
    users: 'Users',
    pageviews: 'Pageviews',
    avgEngagement: 'Avg. engagement',
    bounceRate: 'Bounce rate',
    conversionRate: 'Conversion rate',
    conversions: 'Conversions',
    revenue: 'Attributed revenue',
    traffic: 'Daily traffic',
    sessionsLegend: 'Sessions',
    pageviewsLegend: 'Pageviews',
    funnel: 'Conversion funnel',
    funnelPageView: 'Page views',
    funnelViewItem: 'Product views',
    funnelAddToCart: 'Add to cart',
    funnelBeginCheckout: 'Begin checkout',
    funnelPurchase: 'Purchases',
    funnelLead: 'Leads',
    funnelWhatsapp: 'WhatsApp clicks',
    topPages: 'Top pages',
    page: 'Page',
    views: 'Views',
    sources: 'Acquisition sources',
    sourceMedium: 'Source / medium',
    conversionsCol: 'Conv.',
    revenueCol: 'Revenue',
    referrers: 'Referrers',
    referrer: 'Referrer',
    devices: 'Devices',
    desktop: 'Desktop',
    mobile: 'Mobile',
    tablet: 'Tablet',
    unknown: 'Unknown',
    countries: 'Countries',
    country: 'Country',
    events: 'Custom events',
    event: 'Event',
    count: 'Count',
    products: 'Product performance',
    product: 'Product',
    carts: 'Add to cart',
    purchases: 'Purchases',
    hourly: 'Visits by hour (Malaysia time)',
    realtime: 'Realtime',
    activeNow: 'active visitors in the last 30 min',
    activePages: 'Active pages',
    direct: 'Direct',
    seconds: 's',
    exportEmpty: 'Nothing to export yet'
  }
};

interface Overview {
  days: number;
  totals: {
    sessions: number;
    users: number;
    pageviews: number;
    events: number;
    avgEngagementSec: number;
    bounceRate: number;
    conversions: number;
    conversionRate: number;
    revenue: number;
  };
  series: Array<{
    date: string;
    sessions: number;
    users: number;
    pageviews: number;
    events: number;
    conversions: number;
    revenue: number;
  }>;
  topPages: Array<{ path: string; pageviews: number; sessions: number; users: number }>;
  referrers: Array<{ referrer: string; sessions: number }>;
  sources: Array<{
    source: string;
    medium: string;
    sessions: number;
    conversions: number;
    revenue: number;
  }>;
  devices: Array<{ device: string; sessions: number; conversions: number }>;
  countries: Array<{ country: string; sessions: number; users: number; conversions: number }>;
  events: Array<{ event: string; count: number; sessions: number }>;
  products: Array<{
    item_id: string;
    item_name: string;
    views: number;
    add_to_carts: number;
    purchases: number;
    revenue: number;
  }>;
  funnel: Record<string, number>;
  hourly: Array<{ hour: number; sessions: number }>;
  realtime: { active: number; pages: Array<{ path: string; views: number; sessions: number }> };
}

function flagEmoji(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return '🌐';
  return String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)));
}

function fmt(n: number): string {
  return (Number(n) || 0).toLocaleString();
}

export default function AdminAnalytics() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [days, setDays] = useState(28);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const allowed = Boolean(user) && can(user, 'reports.view') && !forbidden;

  const load = useCallback(
    (range: number) => {
      setLoading(true);
      setError('');
      adminFetch('/analytics/overview?days=' + range)
        .then(async (res) => {
          if (res.status === 401) {
            router.replace('/admin/login/');
            return;
          }
          if (res.status === 403) {
            // The cached permission set said yes, the server said no.
            setForbidden(true);
            setData(null);
            return;
          }
          if (!res.ok) throw new Error('analytics');
          setData((await res.json()) as Overview);
        })
        .catch(() => setError(t('error')))
        .finally(() => setLoading(false));
    },
    [lang, router]
  );

  useEffect(() => {
    if (!user || !allowed) return;
    load(days);
  }, [user, allowed, days, load]);

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const maxSeries = useMemo(() => {
    if (!data) return 1;
    return Math.max(...data.series.map((d) => Math.max(d.pageviews, d.sessions)), 1);
  }, [data]);
  const maxHour = useMemo(
    () => (data ? Math.max(...data.hourly.map((h) => h.sessions), 1) : 1),
    [data]
  );
  const totalDevices = useMemo(
    () => (data ? data.devices.reduce((sum, d) => sum + d.sessions, 0) : 0),
    [data]
  );

  const exportCsv = () => {
    if (!data) return;
    const rows: Array<Array<string | number>> = [
      ['metric', 'value'],
      ['range_days', days],
      ['sessions', data.totals.sessions],
      ['users', data.totals.users],
      ['pageviews', data.totals.pageviews],
      ['avg_engagement_sec', data.totals.avgEngagementSec],
      ['bounce_rate_pct', data.totals.bounceRate],
      ['conversions', data.totals.conversions],
      ['conversion_rate_pct', data.totals.conversionRate],
      ['attributed_revenue', data.totals.revenue],
      [],
      ['date', 'sessions', 'users', 'pageviews', 'conversions', 'revenue']
    ];
    for (const d of data.series) {
      rows.push([d.date, d.sessions, d.users, d.pageviews, d.conversions, d.revenue]);
    }
    rows.push([], ['page', 'pageviews', 'sessions']);
    for (const p of data.topPages) rows.push([p.path, p.pageviews, p.sessions]);
    rows.push([], ['source', 'medium', 'sessions', 'conversions', 'revenue']);
    for (const s of data.sources) {
      rows.push([s.source, s.medium, s.sessions, s.conversions, s.revenue]);
    }
    const csv = rows
      .map((r) =>
        r
          .map((cell) => {
            const value = String(cell ?? '');
            return /[",\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
          })
          .join(',')
      )
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `northstars-analytics-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (user && !allowed) {
    return (
      <AdminShell
        title={t('title')}
        icon={BarChart3}
        lang={lang}
        onLangChange={setLang}
        onLogout={handleLogout}
      >
        <AdminForbidden lang={lang} />
      </AdminShell>
    );
  }

  const totals = data?.totals;
  const funnelStages = data
    ? [
        { key: 'pageView', label: t('funnelPageView'), value: data.funnel.pageView || 0 },
        { key: 'viewItem', label: t('funnelViewItem'), value: data.funnel.viewItem || 0 },
        { key: 'addToCart', label: t('funnelAddToCart'), value: data.funnel.addToCart || 0 },
        {
          key: 'beginCheckout',
          label: t('funnelBeginCheckout'),
          value: data.funnel.beginCheckout || 0
        },
        { key: 'purchase', label: t('funnelPurchase'), value: data.funnel.purchase || 0 },
        { key: 'generateLead', label: t('funnelLead'), value: data.funnel.generateLead || 0 },
        {
          key: 'whatsappClick',
          label: t('funnelWhatsapp'),
          value: data.funnel.whatsappClick || 0
        }
      ]
    : [];
  const funnelMax = Math.max(...funnelStages.map((s) => s.value), 1);
  const hasTraffic = Boolean(data && data.totals.pageviews > 0);

  return (
    <AdminShell
      title={t('title')}
      icon={BarChart3}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-600">
              {t('title')}
            </p>
            <h2 className="font-display text-2xl font-black text-ocean-900">{t('subtitle')}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center rounded-xl border border-emerald-100 bg-white p-0.5"
              role="group"
            >
              {[7, 28, 90].map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() => setDays(range)}
                  aria-pressed={days === range}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    days === range
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-ocean-500 hover:text-ocean-800'
                  }`}
                >
                  {range === 7 ? t('last7') : range === 28 ? t('last28') : t('last90')}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => load(days)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-100 bg-white px-3 py-2 text-xs font-bold text-ocean-600 transition-colors hover:bg-sand-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {t('refresh')}
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={!data}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t('export')}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-emerald-100 bg-white"
              />
            ))}
          </div>
        ) : data && totals ? (
          <>
            {!hasTraffic && (
              <div className="mb-6 rounded-xl border border-gold-200 bg-gold-50 p-4 text-sm font-bold text-gold-700">
                {t('noData')}
              </div>
            )}

            {/* KPI cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
              <Kpi
                icon={Activity}
                label={t('sessions')}
                value={fmt(totals.sessions)}
                hint={`${t('bounceRate')}: ${totals.bounceRate}%`}
                tone="emerald"
              />
              <Kpi icon={Users} label={t('users')} value={fmt(totals.users)} tone="ocean" />
              <Kpi
                icon={Eye}
                label={t('pageviews')}
                value={fmt(totals.pageviews)}
                hint={`${fmt(totals.events)} ${t('event')}`}
                tone="emerald"
              />
              <Kpi
                icon={Clock}
                label={t('avgEngagement')}
                value={`${totals.avgEngagementSec} ${t('seconds')}`}
                tone="gold"
              />
              <Kpi
                icon={Target}
                label={t('conversionRate')}
                value={`${totals.conversionRate}%`}
                hint={`${fmt(totals.conversions)} ${t('conversions')}`}
                tone="emerald"
              />
              <Kpi
                icon={Wallet}
                label={t('revenue')}
                value={`RM ${fmt(totals.revenue)}`}
                tone="ocean"
              />
            </div>

            {/* Traffic chart + realtime */}
            <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
              <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm xl:col-span-2">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-black text-ocean-900">
                    {t('traffic')}
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] font-bold text-ocean-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-600" />
                      {t('sessionsLegend')}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-gold-400" />
                      {t('pageviewsLegend')}
                    </span>
                  </div>
                </div>
                <div
                  className="flex h-44 items-end gap-1 rounded-xl bg-sand-50/70 p-3"
                  role="img"
                  aria-label={t('traffic')}
                >
                  {data.series.map((d) => (
                    <div
                      key={d.date}
                      className="group relative h-full flex-1"
                      title={`${d.date} · ${d.sessions} ${t('sessionsLegend')} · ${d.pageviews} ${t('pageviewsLegend')}`}
                    >
                      <div
                        className="absolute inset-x-0 bottom-0 rounded-t bg-gold-400/60 transition-all group-hover:bg-gold-400/80"
                        style={{
                          height: `${Math.max(2, Math.round((d.pageviews / maxSeries) * 100))}%`
                        }}
                      />
                      <div
                        className="absolute bottom-0 left-1/2 w-1/2 -translate-x-1/2 rounded-t bg-emerald-600/90 transition-all group-hover:bg-emerald-700"
                        style={{
                          height: `${Math.max(2, Math.round((d.sessions / maxSeries) * 100))}%`
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div
                  className="mt-2 flex justify-between text-[10px] font-semibold text-ocean-400"
                  dir="ltr"
                >
                  <span>{data.series[0]?.date || ''}</span>
                  <span>{data.series[data.series.length - 1]?.date || ''}</span>
                </div>
              </section>

              <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-base font-black text-ocean-900">
                    {t('realtime')}
                  </h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                    {data.realtime.active}
                  </span>
                </div>
                <p className="mb-4 text-xs font-semibold text-ocean-400">{t('activeNow')}</p>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ocean-400">
                  {t('activePages')}
                </p>
                {data.realtime.pages.length === 0 ? (
                  <p className="text-xs text-ocean-400">—</p>
                ) : (
                  <ul className="space-y-2">
                    {data.realtime.pages.slice(0, 6).map((p) => (
                      <li key={p.path} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-bold text-ocean-700" dir="ltr">
                          {p.path}
                        </span>
                        <span className="shrink-0 rounded-full bg-sand-100 px-2 py-0.5 font-black text-ocean-600">
                          {p.views}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Funnel + sources */}
            <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                  {t('funnel')}
                </h3>
                <div className="space-y-3">
                  {funnelStages.map((s) => (
                    <div key={s.key} className="flex items-center gap-3">
                      <span className="w-32 shrink-0 truncate text-xs font-bold text-ocean-600">
                        {s.label}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-sand-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                          style={{
                            width:
                              Math.max(
                                Math.round((s.value / funnelMax) * 100),
                                s.value > 0 ? 3 : 0
                              ) + '%'
                          }}
                        />
                      </div>
                      <span className="w-14 text-end text-xs font-black text-ocean-800" dir="ltr">
                        {fmt(s.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <h3 className="border-b border-emerald-50 px-5 py-4 font-display text-base font-black text-ocean-900">
                  {t('sources')}
                </h3>
                {data.sources.length === 0 ? (
                  <p className="p-6 text-center text-sm text-ocean-400">—</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs">
                      <thead className="bg-sand-50/70 text-[11px] font-bold text-ocean-400">
                        <tr>
                          <th className="px-5 py-2.5 text-start">{t('sourceMedium')}</th>
                          <th className="px-3 py-2.5 text-end">{t('sessions')}</th>
                          <th className="px-3 py-2.5 text-end">{t('conversionsCol')}</th>
                          <th className="px-5 py-2.5 text-end">{t('revenueCol')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-50">
                        {data.sources.map((s) => (
                          <tr key={`${s.source}|${s.medium}`}>
                            <td className="px-5 py-2.5 font-bold text-ocean-800" dir="ltr">
                              {s.source === 'direct' && !s.medium
                                ? t('direct')
                                : `${s.source} / ${s.medium}`}
                            </td>
                            <td className="px-3 py-2.5 text-end font-bold" dir="ltr">
                              {fmt(s.sessions)}
                            </td>
                            <td className="px-3 py-2.5 text-end" dir="ltr">
                              {fmt(s.conversions)}
                            </td>
                            <td className="px-5 py-2.5 text-end" dir="ltr">
                              {s.revenue ? `RM ${fmt(s.revenue)}` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* Top pages + referrers */}
            <div className="mb-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <h3 className="border-b border-emerald-50 px-5 py-4 font-display text-base font-black text-ocean-900">
                  {t('topPages')}
                </h3>
                {data.topPages.length === 0 ? (
                  <p className="p-6 text-center text-sm text-ocean-400">—</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-sand-50/70 text-[11px] font-bold text-ocean-400">
                        <tr>
                          <th className="px-5 py-2.5 text-start">{t('page')}</th>
                          <th className="px-3 py-2.5 text-end">{t('views')}</th>
                          <th className="px-5 py-2.5 text-end">{t('sessions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-50">
                        {data.topPages.slice(0, 10).map((p) => (
                          <tr key={p.path}>
                            <td
                              className="max-w-[320px] truncate px-5 py-2.5 font-bold text-ocean-800"
                              dir="ltr"
                            >
                              {p.path}
                            </td>
                            <td className="px-3 py-2.5 text-end font-bold" dir="ltr">
                              {fmt(p.pageviews)}
                            </td>
                            <td className="px-5 py-2.5 text-end" dir="ltr">
                              {fmt(p.sessions)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <h3 className="border-b border-emerald-50 px-5 py-4 font-display text-base font-black text-ocean-900">
                  {t('referrers')}
                </h3>
                {data.referrers.length === 0 ? (
                  <p className="p-6 text-center text-sm text-ocean-400">—</p>
                ) : (
                  <ul className="divide-y divide-emerald-50">
                    {data.referrers.slice(0, 8).map((r) => {
                      const max = data.referrers[0]?.sessions || 1;
                      return (
                        <li key={r.referrer} className="px-5 py-2.5">
                          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                            <span className="truncate font-bold text-ocean-800" dir="ltr">
                              {r.referrer === 'direct' ? t('direct') : r.referrer}
                            </span>
                            <span className="shrink-0 font-black text-ocean-600" dir="ltr">
                              {fmt(r.sessions)}
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-sand-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{
                                width: Math.max(3, Math.round((r.sessions / max) * 100)) + '%'
                              }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            {/* Devices, countries, hourly */}
            <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
              <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                  {t('devices')}
                </h3>
                {data.devices.length === 0 ? (
                  <p className="text-sm text-ocean-400">—</p>
                ) : (
                  <ul className="space-y-3">
                    {data.devices.map((d) => {
                      const Icon =
                        d.device === 'mobile'
                          ? Smartphone
                          : d.device === 'tablet'
                            ? Tablet
                            : Monitor;
                      const pct = totalDevices ? Math.round((d.sessions / totalDevices) * 100) : 0;
                      return (
                        <li key={d.device}>
                          <div className="mb-1 flex items-center justify-between text-xs font-bold text-ocean-700">
                            <span className="inline-flex items-center gap-1.5">
                              <Icon className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                              {d.device === 'desktop'
                                ? t('desktop')
                                : d.device === 'mobile'
                                  ? t('mobile')
                                  : d.device === 'tablet'
                                    ? t('tablet')
                                    : t('unknown')}
                            </span>
                            <span dir="ltr">
                              {fmt(d.sessions)} · {pct}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-sand-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: pct + '%' }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 flex items-center gap-2 font-display text-base font-black text-ocean-900">
                  <Globe className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {t('countries')}
                </h3>
                {data.countries.length === 0 ? (
                  <p className="text-sm text-ocean-400">—</p>
                ) : (
                  <ul className="space-y-2.5">
                    {data.countries.slice(0, 8).map((c) => (
                      <li
                        key={c.country}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="truncate font-bold text-ocean-700">
                          <span className="me-1.5">{flagEmoji(c.country)}</span>
                          <span dir="ltr">{c.country}</span>
                        </span>
                        <span className="shrink-0 font-black text-ocean-600" dir="ltr">
                          {fmt(c.sessions)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                  {t('hourly')}
                </h3>
                <div className="flex h-32 items-end gap-1" role="img" aria-label={t('hourly')}>
                  {data.hourly.map((h) => (
                    <div
                      key={h.hour}
                      title={`${String(h.hour).padStart(2, '0')}:00 · ${h.sessions}`}
                      className="flex-1 rounded-t bg-emerald-500/80 transition-colors hover:bg-emerald-600"
                      style={{
                        height: `${Math.max(3, Math.round((h.sessions / maxHour) * 100))}%`
                      }}
                    />
                  ))}
                </div>
                <div
                  className="mt-2 flex justify-between text-[10px] font-semibold text-ocean-400"
                  dir="ltr"
                >
                  <span>00</span>
                  <span>06</span>
                  <span>12</span>
                  <span>18</span>
                  <span>23</span>
                </div>
              </section>
            </div>

            {/* Products + events */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <h3 className="border-b border-emerald-50 px-5 py-4 font-display text-base font-black text-ocean-900">
                  {t('products')}
                </h3>
                {data.products.length === 0 ? (
                  <p className="p-6 text-center text-sm text-ocean-400">—</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-sand-50/70 text-[11px] font-bold text-ocean-400">
                        <tr>
                          <th className="px-5 py-2.5 text-start">{t('product')}</th>
                          <th className="px-3 py-2.5 text-end">{t('views')}</th>
                          <th className="px-3 py-2.5 text-end">{t('carts')}</th>
                          <th className="px-3 py-2.5 text-end">{t('purchases')}</th>
                          <th className="px-5 py-2.5 text-end">{t('revenueCol')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-50">
                        {data.products.slice(0, 10).map((p) => (
                          <tr key={p.item_id}>
                            <td className="max-w-[220px] px-5 py-2.5">
                              <p className="truncate font-bold text-ocean-800" dir="auto">
                                {p.item_name || p.item_id}
                              </p>
                              <p className="truncate text-[10px] text-ocean-400" dir="ltr">
                                {p.item_id}
                              </p>
                            </td>
                            <td className="px-3 py-2.5 text-end" dir="ltr">
                              {fmt(p.views)}
                            </td>
                            <td className="px-3 py-2.5 text-end" dir="ltr">
                              {fmt(p.add_to_carts)}
                            </td>
                            <td className="px-3 py-2.5 text-end" dir="ltr">
                              {fmt(p.purchases)}
                            </td>
                            <td className="px-5 py-2.5 text-end font-bold" dir="ltr">
                              {p.revenue ? `RM ${fmt(p.revenue)}` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <h3 className="flex items-center gap-2 border-b border-emerald-50 px-5 py-4 font-display text-base font-black text-ocean-900">
                  <MousePointerClick className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  {t('events')}
                </h3>
                {data.events.length === 0 ? (
                  <p className="p-6 text-center text-sm text-ocean-400">—</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-sand-50/70 text-[11px] font-bold text-ocean-400">
                        <tr>
                          <th className="px-5 py-2.5 text-start">{t('event')}</th>
                          <th className="px-3 py-2.5 text-end">{t('count')}</th>
                          <th className="px-5 py-2.5 text-end">{t('sessions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-50">
                        {data.events.map((ev) => (
                          <tr key={ev.event}>
                            <td className="px-5 py-2 text-start font-bold text-ocean-800" dir="ltr">
                              {ev.event}
                            </td>
                            <td className="px-3 py-2 text-end font-bold" dir="ltr">
                              {fmt(ev.count)}
                            </td>
                            <td className="px-5 py-2 text-end" dir="ltr">
                              {fmt(ev.sessions)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </>
        ) : null}
      </div>
    </AdminShell>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
  tone
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint?: string;
  tone: 'emerald' | 'gold' | 'ocean';
}) {
  const TONES = {
    emerald: 'bg-emerald-50 text-emerald-600',
    gold: 'bg-gold-50 text-gold-600',
    ocean: 'bg-ocean-50 text-ocean-600'
  } as const;
  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold text-ocean-400">{label}</p>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONES[tone]}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="font-display text-xl font-black tracking-tight text-ocean-900" dir="ltr">
        {value}
      </p>
      {hint && <p className="mt-1 truncate text-[10px] font-semibold text-ocean-400">{hint}</p>}
    </div>
  );
}
