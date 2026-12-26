'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart3, Clock, Download, Eye, RefreshCw, Target, Users, Wallet } from 'lucide-react';

import {
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';
import { defaultConversionAnalysis, formatMoneyCents } from '@/lib/insights';

const TR = {
  ar: {
    title: 'تحليل التحويل',
    subtitle:
      'من الزيارة إلى الاستفسار إلى الحجز – كشف نقاط التسرب والفرص حسب الباقة والقناة والدولة',
    refresh: 'تحديث',
    export: 'تصدير CSV',
    loading: 'جاري التحميل...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    noData: 'لا توجد بيانات كافية للتحليل بعد',
    totalVisits: 'إجمالي الزيارات',
    totalLeads: 'إجمالي الاستفسارات',
    totalBookings: 'إجمالي الحجوزات',
    totalRevenue: 'إجمالي الإيرادات',
    visitorToLead: 'تحويل الزائر إلى استفسار',
    leadToBooking: 'تحويل الاستفسار إلى حجز',
    overallConversion: 'التحويل الإجمالي',
    byPackage: 'أداء الباقات',
    byChannel: 'أداء القنوات',
    byCountry: 'أداء الدول',
    monthly: 'الأداء الشهري',
    package: 'الباقة',
    views: 'مشاهدات',
    leads: 'استفسارات',
    bookings: 'حجوزات',
    revenue: 'إيرادات',
    conversion: 'التحويل',
    channel: 'القناة',
    country: 'الدولة',
    sessions: 'جلسات',
    month: 'الشهر',
    funnel: 'قمع التحويل',
    stage: 'المرحلة',
    count: 'العدد',
    conversionRate: 'معدل التحويل',
    dropOff: 'نقطة التسرب',
    days: 'الفترة',
    day7: '٧ أيام',
    day28: '٢٨ يومًا',
    day90: '٩٠ يومًا',
    topPackages: 'أفضل الباقات',
    topChannels: 'أفضل القنوات',
    topCountries: 'أفضل الدول'
  },
  en: {
    title: 'Conversion Analysis',
    subtitle:
      'From visit to inquiry to booking – uncover drop-off points and opportunities by package, channel and country',
    refresh: 'Refresh',
    export: 'Export CSV',
    loading: 'Loading...',
    error: 'An error occurred. Please try again.',
    noData: 'Not enough data to analyze yet',
    totalVisits: 'Total Visits',
    totalLeads: 'Total Leads',
    totalBookings: 'Total Bookings',
    totalRevenue: 'Total Revenue',
    visitorToLead: 'Visitor-to-Lead',
    leadToBooking: 'Lead-to-Booking',
    overallConversion: 'Overall Conversion',
    byPackage: 'Package Performance',
    byChannel: 'Channel Performance',
    byCountry: 'Country Performance',
    monthly: 'Monthly Performance',
    package: 'Package',
    views: 'Views',
    leads: 'Leads',
    bookings: 'Bookings',
    revenue: 'Revenue',
    conversion: 'Conversion',
    channel: 'Channel',
    country: 'Country',
    sessions: 'Sessions',
    month: 'Month',
    funnel: 'Conversion Funnel',
    stage: 'Stage',
    count: 'Count',
    conversionRate: 'Conversion Rate',
    dropOff: 'Drop-off',
    days: 'Period',
    day7: '7 days',
    day28: '28 days',
    day90: '90 days',
    topPackages: 'Top Packages',
    topChannels: 'Top Channels',
    topCountries: 'Top Countries'
  }
};

interface RawRow {
  type: 'order' | 'lead';
  at?: string;
  order?: {
    ref: string;
    amount?: number;
    currency?: string;
    status?: string;
    packageId?: string;
    payChannel?: string;
    email?: string;
    phone?: string;
  };
  lead?: {
    name?: string;
    phone?: string;
    email?: string;
    dest?: string;
    packageSlug?: string;
    at?: string;
  };
}

export default function AdminInsightsConversion() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const [days, setDays] = useState(28);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rows, setRows] = useState<RawRow[]>([]);

  const analysis = useMemo(() => {
    const base = defaultConversionAnalysis(lang);
    if (rows.length === 0) return base;

    const orders = rows.filter((r) => r.type === 'order' && r.order);
    const leads = rows.filter((r) => r.type === 'lead' && r.lead);
    const totalBookings = orders.length;
    const totalLeads = leads.length;
    const totalRevenueCents = orders.reduce((sum, r) => sum + Number(r.order?.amount || 0), 0);

    // Visitor estimate: we don't have raw pageview counts in /orders, so we derive
    // a proxy from leads + bookings with a typical visitor-to-lead ratio assumption.
    // If analytics pageview data is available it would replace this.
    const estimatedVisits = Math.max(totalLeads * 4, totalBookings * 10);

    const visitorToLeadRate = estimatedVisits > 0 ? (totalLeads / estimatedVisits) * 100 : 0;
    const leadToBookingRate = totalLeads > 0 ? (totalBookings / totalLeads) * 100 : 0;

    // By package
    const pkgMap = new Map<
      string,
      { views: number; leads: number; bookings: number; revenueCents: number }
    >();
    orders.forEach((r) => {
      const pid = r.order!.packageId || 'unknown';
      const cur = pkgMap.get(pid) || { views: 0, leads: 0, bookings: 0, revenueCents: 0 };
      cur.bookings += 1;
      cur.revenueCents += Number(r.order!.amount || 0);
      pkgMap.set(pid, cur);
    });
    leads.forEach((r) => {
      const slug = r.lead!.packageSlug || 'unknown';
      const cur = pkgMap.get(slug) || { views: 0, leads: 0, bookings: 0, revenueCents: 0 };
      cur.leads += 1;
      pkgMap.set(slug, cur);
    });
    const byPackage = Array.from(pkgMap.entries())
      .map(([pkgId, v]) => ({
        packageId: pkgId,
        label: pkgId,
        views: v.views,
        leads: v.leads,
        bookings: v.bookings,
        revenueCents: v.revenueCents,
        conversionRate: v.leads > 0 ? (v.bookings / v.leads) * 100 : 0
      }))
      .sort((a, b) => b.revenueCents - a.revenueCents);

    // By channel (derived from payChannel on orders, 'whatsapp' for leads without email)
    const chanMap = new Map<string, { leads: number; bookings: number; revenueCents: number }>();
    orders.forEach((r) => {
      const ch = r.order?.payChannel || 'online';
      const cur = chanMap.get(ch) || { leads: 0, bookings: 0, revenueCents: 0 };
      cur.bookings += 1;
      cur.revenueCents += Number(r.order!.amount || 0);
      chanMap.set(ch, cur);
    });
    leads.forEach((r) => {
      const ch = r.lead!.email ? 'email' : 'whatsapp';
      const cur = chanMap.get(ch) || { leads: 0, bookings: 0, revenueCents: 0 };
      cur.leads += 1;
      chanMap.set(ch, cur);
    });
    const byChannel = Array.from(chanMap.entries()).map(([channel, v]) => ({
      channel,
      label:
        channel === 'online'
          ? 'الدفع الإلكتروني'
          : channel === 'transfer'
            ? 'التحويل البنكي'
            : channel === 'call'
              ? 'هاتف / مكتب'
              : channel === 'email'
                ? 'بريد إلكتروني'
                : 'واتساب',
      leads: v.leads,
      bookings: v.bookings,
      revenueCents: v.revenueCents
    }));

    // By country (best-effort: we don't store country on orders/leads directly; use phone prefix as proxy)
    const countryMap = new Map<
      string,
      { sessions: number; leads: number; bookings: number; revenueCents: number }
    >();
    const phoneToCountry = (phone: string | undefined): string => {
      if (!phone) return 'غير معروف';
      const p = phone.replace(/[^0-9+]/g, '');
      if (p.startsWith('+966') || p.startsWith('966')) return 'السعودية';
      if (p.startsWith('+971') || p.startsWith('971')) return 'الإمارات';
      if (p.startsWith('+60') || p.startsWith('60')) return 'ماليزيا';
      if (p.startsWith('+974') || p.startsWith('974')) return 'قطر';
      if (p.startsWith('+973') || p.startsWith('973')) return 'البحرين';
      if (p.startsWith('+965') || p.startsWith('965')) return 'الكويت';
      if (p.startsWith('+968') || p.startsWith('968')) return 'عُمان';
      if (p.startsWith('+962') || p.startsWith('962')) return 'الأردن';
      if (p.startsWith('+972') || p.startsWith('972')) return 'فلسطين';
      if (p.startsWith('+975') || p.startsWith('975')) return 'بوتان';
      if (p.startsWith('+1')) return 'الولايات المتحدة وكندا';
      return 'أخرى';
    };
    orders.forEach((r) => {
      const c = phoneToCountry(r.order?.phone);
      const cur = countryMap.get(c) || { sessions: 0, leads: 0, bookings: 0, revenueCents: 0 };
      cur.bookings += 1;
      cur.revenueCents += Number(r.order!.amount || 0);
      countryMap.set(c, cur);
    });
    leads.forEach((r) => {
      const c = phoneToCountry(r.lead?.phone);
      const cur = countryMap.get(c) || { sessions: 0, leads: 0, bookings: 0, revenueCents: 0 };
      cur.leads += 1;
      countryMap.set(c, cur);
    });
    const byCountry = Array.from(countryMap.entries())
      .map(([country, v]) => ({
        country,
        sessions: v.sessions + v.leads + v.bookings,
        leads: v.leads,
        bookings: v.bookings,
        revenueCents: v.revenueCents
      }))
      .sort((a, b) => b.revenueCents - a.revenueCents);

    // Monthly
    const monthMap = new Map<string, { leads: number; bookings: number; revenueCents: number }>();
    [...orders, ...leads].forEach((r) => {
      const month = (r.at || '').slice(0, 7);
      if (!month) return;
      const cur = monthMap.get(month) || { leads: 0, bookings: 0, revenueCents: 0 };
      if (r.type === 'order') {
        cur.bookings += 1;
        cur.revenueCents += Number(r.order?.amount || 0);
      } else {
        cur.leads += 1;
      }
      monthMap.set(month, cur);
    });
    const monthly = Array.from(monthMap.entries())
      .map(([month, v]) => ({ month, ...v }))
      .sort((a, b) => b.month.localeCompare(a.month))
      .slice(0, 12);

    // Funnel
    const funnel = [
      {
        stage: 'visit',
        label: { ar: 'زيارات', en: 'Visits' },
        count: estimatedVisits,
        conversionFromPrevious: 100
      },
      {
        stage: 'lead',
        label: { ar: 'استفسارات', en: 'Leads' },
        count: totalLeads,
        conversionFromPrevious:
          estimatedVisits > 0 ? Math.round((totalLeads / estimatedVisits) * 100) : 0
      },
      {
        stage: 'booking',
        label: { ar: 'حجوزات', en: 'Bookings' },
        count: totalBookings,
        conversionFromPrevious: totalLeads > 0 ? Math.round((totalBookings / totalLeads) * 100) : 0
      },
      {
        stage: 'paid',
        label: { ar: 'مدفوع', en: 'Paid' },
        count: orders.filter((o) => (o.order?.status || 'paid') === 'paid').length,
        conversionFromPrevious:
          totalBookings > 0
            ? Math.round(
                (orders.filter((o) => (o.order?.status || 'paid') === 'paid').length /
                  totalBookings) *
                  100
              )
            : 0
      }
    ];

    return {
      ...base,
      totalVisits: estimatedVisits,
      totalLeads,
      totalBookings,
      totalRevenueCents,
      visitorToLeadRate,
      leadToBookingRate,
      byPackage,
      byChannel,
      byCountry,
      monthly,
      funnel
    };
  }, [rows, lang]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bRes, iRes] = await Promise.all([
        adminFetch('/orders?type=order&limit=500'),
        adminFetch('/orders?type=lead&limit=500')
      ]);
      const bData = bRes.ok ? await bRes.json() : {};
      const iData = iRes.ok ? await iRes.json() : {};
      const all: RawRow[] = [
        ...((bData.rows || []) as RawRow[]).filter((r) => r.type === 'order'),
        ...((iData.rows || []) as RawRow[]).filter((r) => r.type === 'lead')
      ];
      setRows(all);
    } catch {
      setError(t('error'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void load();
  }, [user, load]);

  const exportCsv = () => {
    const esc = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rowsCsv = [
      ['metric', 'value'],
      ['total_visits', analysis.totalVisits],
      ['total_leads', analysis.totalLeads],
      ['total_bookings', analysis.totalBookings],
      ['total_revenue_cents', analysis.totalRevenueCents],
      ['visitor_to_lead_pct', analysis.visitorToLeadRate],
      ['lead_to_booking_pct', analysis.leadToBookingRate],
      [],
      ['package', 'views', 'leads', 'bookings', 'revenue_cents', 'conversion_pct']
    ];
    analysis.byPackage.forEach((p) =>
      rowsCsv.push([p.packageId, p.views, p.leads, p.bookings, p.revenueCents, p.conversionRate])
    );
    rowsCsv.push([], ['channel', 'leads', 'bookings', 'revenue_cents']);
    analysis.byChannel.forEach((c) =>
      rowsCsv.push([c.channel, c.leads, c.bookings, c.revenueCents])
    );
    rowsCsv.push([], ['country', 'sessions', 'leads', 'bookings', 'revenue_cents']);
    analysis.byCountry.forEach((c) =>
      rowsCsv.push([c.country, c.sessions, c.leads, c.bookings, c.revenueCents])
    );
    const csv = rowsCsv.map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `northstars-conversion-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pct = (n: number) =>
    n.toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    });

  return (
    <AdminShell
      title={t('title')}
      icon={Target}
      lang={lang}
      onLangChange={setLang}
      onLogout={() => {
        adminLogout();
        router.replace('/admin/login/');
      }}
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
              className="flex items-center rounded-xl border border-line-soft bg-white p-0.5"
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
                  {range === 7 ? t('day7') : range === 28 ? t('day28') : t('day90')}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setLoading(true);
                void load().finally(() => setLoading(false));
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-soft bg-white px-3 py-2 text-xs font-bold text-ocean-600 transition-colors hover:bg-sand-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {t('refresh')}
            </button>
            <button
              disabled={loading || rows.length === 0}
              onClick={exportCsv}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                loading || rows.length === 0
                  ? 'border-line-soft text-ocean-400'
                  : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
              }`}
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

        {loading && rows.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-48 animate-pulse rounded-2xl border border-line-soft bg-white"
              />
            ))}
          </div>
        ) : (
          <>
            {/* KPI cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
              <Kpi
                icon={Eye}
                label={t('totalVisits')}
                value={analysis.totalVisits.toLocaleString()}
                tone="ocean"
              />
              <Kpi
                icon={Users}
                label={t('totalLeads')}
                value={analysis.totalLeads.toLocaleString()}
                tone="emerald"
                hint={`${pct(analysis.visitorToLeadRate)}% ${t('visitorToLead')}`}
              />
              <Kpi
                icon={Target}
                label={t('totalBookings')}
                value={analysis.totalBookings.toLocaleString()}
                tone="emerald"
                hint={`${pct(analysis.leadToBookingRate)}% ${t('leadToBooking')}`}
              />
              <Kpi
                icon={Wallet}
                label={t('totalRevenue')}
                value={formatMoneyCents(analysis.totalRevenueCents, lang)}
                tone="ocean"
              />
              <Kpi
                icon={BarChart3}
                label={t('overallConversion')}
                value={pct(analysis.funnel[3]?.conversionFromPrevious || 0) + '%'}
                tone="gold"
              />
              <Kpi
                icon={Clock}
                label={t('funnel')}
                value={analysis.funnel.length.toString()}
                tone="ocean"
              />
            </div>

            {/* Funnel */}
            <section className="mb-6 rounded-2xl border border-line-soft bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-black text-ocean-900">{t('funnel')}</h3>
                <span className="text-[11px] font-bold text-ocean-400">
                  {analysis.totalVisits > 0
                    ? `${pct((analysis.totalBookings / analysis.totalVisits) * 100)}% ${t('overallConversion')}`
                    : '–'}
                </span>
              </div>
              <div className="space-y-3">
                {analysis.funnel.map((s, i) => {
                  const max = Math.max(...analysis.funnel.map((f) => f.count), 1);
                  const pct = max > 0 ? Math.round((s.count / max) * 100) : 0;
                  const drop = i > 0 ? analysis.funnel[i - 1]!.count - s.count : 0;
                  return (
                    <div key={s.stage} className="flex items-center gap-3">
                      <span className="w-28 shrink-0 truncate text-xs font-bold text-ocean-600">
                        {s.label[lang]}
                      </span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-sand-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400"
                          style={{ width: Math.max(pct, s.count > 0 ? 3 : 0) + '%' }}
                        />
                      </div>
                      <div
                        className="flex items-center gap-2 text-xs font-black text-ocean-800"
                        dir="ltr"
                      >
                        <span>{s.count.toLocaleString()}</span>
                        {i > 0 && drop > 0 && (
                          <span className="text-red-600">
                            ▼ {drop} {t('dropOff')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* By package / channel / country */}
            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
              <section className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm sm:p-6">
                <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                  {t('byPackage')}
                </h3>
                {analysis.byPackage.length === 0 ? (
                  <p className="text-sm text-ocean-400 text-center py-8">{t('noData')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-sand-50/70 text-[11px] font-bold text-ocean-400">
                        <tr>
                          <th className="px-4 py-2.5 text-start">{t('package')}</th>
                          <th className="px-3 py-2.5 text-end">{t('leads')}</th>
                          <th className="px-3 py-2.5 text-end">{t('bookings')}</th>
                          <th className="px-5 py-2.5 text-end">{t('revenue')}</th>
                          <th className="px-5 py-2.5 text-end">{t('conversionRate')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line-soft">
                        {analysis.byPackage.slice(0, 10).map((p) => (
                          <tr key={p.packageId}>
                            <td className="px-4 py-2 font-bold text-ocean-800 truncate" dir="ltr">
                              {p.label}
                            </td>
                            <td className="px-3 py-2 text-end">{p.leads}</td>
                            <td className="px-3 py-2 text-end">{p.bookings}</td>
                            <td className="px-5 py-2 text-end font-bold" dir="ltr">
                              {formatMoneyCents(p.revenueCents, lang)}
                            </td>
                            <td className="px-5 py-2 text-end">{pct(p.conversionRate)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm sm:p-6">
                <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                  {t('byChannel')}
                </h3>
                {analysis.byChannel.length === 0 ? (
                  <p className="text-sm text-ocean-400 text-center py-8">{t('noData')}</p>
                ) : (
                  <div className="space-y-2.5">
                    {analysis.byChannel.map((c) => {
                      const total = c.leads + c.bookings;
                      return (
                        <div
                          key={c.channel}
                          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-line-soft bg-sand-50/50"
                        >
                          <div>
                            <p className="text-xs font-bold text-ocean-800">{c.label}</p>
                            <p className="text-[11px] text-ocean-400">
                              {t('channel')} · {t('sessions')}: {total}
                            </p>
                          </div>
                          <div
                            className="flex items-center gap-2 text-xs font-bold text-ocean-800"
                            dir="ltr"
                          >
                            <span>
                              {c.bookings} {t('bookings')}
                            </span>
                            <span className="text-ocean-400">·</span>
                            <span>
                              {pct(c.revenueCents / 100)} {lang === 'ar' ? 'ر.م' : 'RM'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm sm:p-6">
                <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                  {t('byCountry')}
                </h3>
                {analysis.byCountry.length === 0 ? (
                  <p className="text-sm text-ocean-400 text-center py-8">{t('noData')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-sand-50/70 text-[11px] font-bold text-ocean-400">
                        <tr>
                          <th className="px-4 py-2.5 text-start">{t('country')}</th>
                          <th className="px-3 py-2.5 text-end">{t('leads')}</th>
                          <th className="px-3 py-2.5 text-end">{t('bookings')}</th>
                          <th className="px-5 py-2.5 text-end">{t('revenue')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line-soft">
                        {analysis.byCountry.slice(0, 10).map((c) => (
                          <tr key={c.country}>
                            <td className="px-4 py-2 font-bold text-ocean-800">{c.country}</td>
                            <td className="px-3 py-2 text-end">{c.leads}</td>
                            <td className="px-3 py-2 text-end">{c.bookings}</td>
                            <td className="px-5 py-2 text-end font-bold" dir="ltr">
                              {formatMoneyCents(c.revenueCents, lang)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* Monthly */}
            <section className="rounded-2xl border border-line-soft bg-white p-5 shadow-sm sm:p-6">
              <h3 className="mb-4 font-display text-base font-black text-ocean-900">
                {t('monthly')}
              </h3>
              {analysis.monthly.length === 0 ? (
                <p className="text-sm text-ocean-400 text-center py-8">{t('noData')}</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-sand-50/70 text-[11px] font-bold text-ocean-400">
                      <tr>
                        <th className="px-4 py-2.5 text-start">{t('month')}</th>
                        <th className="px-3 py-2.5 text-end">{t('leads')}</th>
                        <th className="px-3 py-2.5 text-end">{t('bookings')}</th>
                        <th className="px-5 py-2.5 text-end">{t('revenue')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {analysis.monthly.map((m) => (
                        <tr key={m.month}>
                          <td className="px-4 py-2 font-bold text-ocean-800" dir="ltr">
                            {m.month}
                          </td>
                          <td className="px-3 py-2 text-end">{m.leads}</td>
                          <td className="px-3 py-2 text-end">{m.bookings}</td>
                          <td className="px-5 py-2 text-end font-bold" dir="ltr">
                            {formatMoneyCents(m.revenueCents, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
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
  value: string | number;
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
    <div className="group relative overflow-hidden rounded-2xl border border-line-soft bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ocean-900/5">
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
