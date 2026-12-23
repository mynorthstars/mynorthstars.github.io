'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Clock, Download, MessageCircle, Trash2, RefreshCw, Printer } from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

// Same number the public site uses for WhatsApp.
const WHATSAPP_NUMBER = '601157829925';

const TR = {
  ar: {
    title: 'التقارير اليومية',
    subtitle: 'قمع التحويل اليومي: الزيارات، نقرات الباقات، بدء الحجز، الدفع، وطلبات واتساب',
    generateReport: 'إنشاء تقرير الآن',
    shareReport: 'مشاركة عبر واتساب',
    export: 'تصدير CSV',
    refresh: 'تحديث',
    print: 'طباعة',
    autoReport: 'التقرير اليومي التلقائي',
    from: 'من',
    to: 'إلى',
    date: 'التاريخ',
    visits: 'الزيارات',
    countries: 'الدول',
    pkgClicks: 'نقرات الباقات',
    started: 'بدأوا الحجز',
    reachedReview: 'وصلوا للمراجعة',
    payClicks: 'نقرات الدفع',
    waOrders: 'طلبات واتساب',
    dropAfterStart: 'توقفوا بعد البدء',
    dropAtPayment: 'توقفوا عند الدفع',
    sent: 'تم الإرسال',
    notSent: 'غير مرسل',
    live: 'مباشر (اليوم)',
    noReports: 'لا توجد تقارير بعد',
    loading: 'جاري التحميل...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    delete: 'حذف',
    deleteConfirm: 'هل تريد حذف تقرير هذا اليوم؟',
    deleted: 'تم الحذف',
    latest: 'أحدث تقرير',
    funnelTitle: 'قمع التحويل (النطاق المحدد)',
    last7: 'آخر 7 أيام',
    last30: 'آخر 30 يومًا',
    last90: 'آخر 90 يومًا',
    clearRange: 'مسح'
  },
  en: {
    title: 'Daily Reports',
    subtitle: 'Daily funnel: visits, package clicks, booking started, payment and WhatsApp orders',
    generateReport: 'Generate Report Now',
    shareReport: 'Share via WhatsApp',
    export: 'Export CSV',
    refresh: 'Refresh',
    print: 'Print',
    autoReport: 'Automatic daily report',
    from: 'From',
    to: 'To',
    date: 'Date',
    visits: 'Visits',
    countries: 'Countries',
    pkgClicks: 'Package Clicks',
    started: 'Started Booking',
    reachedReview: 'Reached Review',
    payClicks: 'Payment Clicks',
    waOrders: 'WhatsApp Orders',
    dropAfterStart: 'Drop After Start',
    dropAtPayment: 'Drop At Payment',
    sent: 'Sent',
    notSent: 'Not Sent',
    live: 'Live (today)',
    noReports: 'No reports yet',
    loading: 'Loading...',
    error: 'An error occurred. Please try again.',
    delete: 'Delete',
    deleteConfirm: 'Delete this day\u2019s report?',
    deleted: 'Deleted',
    latest: 'Latest report',
    funnelTitle: 'Conversion funnel (selected range)',
    last7: 'Last 7 days',
    last30: 'Last 30 days',
    last90: 'Last 90 days',
    clearRange: 'Clear'
  }
};

interface Report {
  date: string;
  visits: number;
  countries: Record<string, number>;
  funnel: {
    visits: number;
    packageClicks: number;
    started: number;
    reachedReview: number;
    payClicks: number;
    whatsappOrders: number;
    dropAfterStart: number;
    dropAtPayment: number;
  };
  sent?: boolean;
  live?: boolean;
}

function flagEmoji(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return '🌍';
  return String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)));
}

export default function AdminReports() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [scheduleEnabled, setScheduleEnabled] = useState<boolean | null>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const canDelete = can(user, 'reports.delete');
  const canManage = Boolean(user) && user?.role !== 'staff';

  const fetchReports = () => {
    setLoading(true);
    setError('');
    adminFetch('/reports')
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setReports(data.reports || []);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user) return;
    fetchReports();
    adminFetch('/reports/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setScheduleEnabled(Boolean(data.enabled));
      })
      .catch(() => {
        /* settings optional */
      });
  }, [user]);

  const toggleSchedule = async () => {
    if (scheduleEnabled === null) return;
    const next = !scheduleEnabled;
    setScheduleEnabled(next);
    try {
      const res = await adminFetch('/reports/settings', {
        method: 'PUT',
        body: JSON.stringify({ enabled: next })
      });
      if (!res.ok) setScheduleEnabled(!next);
    } catch {
      setScheduleEnabled(!next);
    }
  };

  const generateReport = async () => {
    setGenerating(true);
    setError('');
    try {
      const res = await adminFetch('/reports/run', { method: 'POST' });
      if (!res.ok) throw new Error(t('error'));
      fetchReports();
    } catch {
      setError(t('error'));
    } finally {
      setGenerating(false);
    }
  };

  const deleteReport = async (date: string) => {
    if (!confirm(t('deleteConfirm'))) return;
    try {
      const res = await adminFetch('/reports/' + date, { method: 'DELETE' });
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      setReports(reports.filter((r) => r.date !== date));
    } catch {
      setError(t('error'));
    }
  };

  const shareLatest = () => {
    const latest = reports[0];
    if (!latest) return;
    const f = latest.funnel || {};
    const top = Object.entries(latest.countries || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([c, n]) => flagEmoji(c) + ' ' + c + ': ' + n)
      .join(' · ');
    const ar = lang === 'ar';
    const text = (
      ar
        ? [
            '🌙 تقرير نورث ستار اليومي – ' + latest.date,
            '👣 الزيارات: ' + (latest.visits || 0) + (top ? ' (' + top + ')' : ''),
            '📦 نقرات الباقات: ' + (f.packageClicks || 0),
            '🧭 بدأوا الحجز: ' + (f.started || 0) + ' · وصلوا للمراجعة: ' + (f.reachedReview || 0),
            '💳 نقرات الدفع: ' + (f.payClicks || 0) + ' · طلبات واتساب: ' + (f.whatsappOrders || 0),
            '📉 توقفوا بعد البدء: ' +
              (f.dropAfterStart || 0) +
              ' · توقفوا عند الدفع: ' +
              (f.dropAtPayment || 0)
          ]
        : [
            '🌙 Northstar daily report – ' + latest.date,
            '👣 Visits: ' + (latest.visits || 0) + (top ? ' (' + top + ')' : ''),
            '📦 Package clicks: ' + (f.packageClicks || 0),
            '🧭 Booking started: ' +
              (f.started || 0) +
              ' · Reached review: ' +
              (f.reachedReview || 0),
            '💳 Payment clicks: ' +
              (f.payClicks || 0) +
              ' · WhatsApp orders: ' +
              (f.whatsappOrders || 0),
            '📉 Dropped after start: ' +
              (f.dropAfterStart || 0) +
              ' · Dropped at payment: ' +
              (f.dropAtPayment || 0)
          ]
    ).join(String.fromCharCode(10));
    window.open(
      'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text),
      '_blank',
      'noopener'
    );
  };

  const filtered = useMemo(
    () =>
      reports.filter((r) => {
        if (fromDate && r.date < fromDate) return false;
        if (toDate && r.date > toDate) return false;
        return true;
      }),
    [reports, fromDate, toDate]
  );

  const funnelAgg = useMemo(() => {
    const agg = {
      visits: 0,
      packageClicks: 0,
      started: 0,
      reachedReview: 0,
      payClicks: 0,
      whatsappOrders: 0
    };
    filtered.forEach((r) => {
      agg.visits += r.funnel?.visits ?? r.visits ?? 0;
      agg.packageClicks += r.funnel?.packageClicks ?? 0;
      agg.started += r.funnel?.started ?? 0;
      agg.reachedReview += r.funnel?.reachedReview ?? 0;
      agg.payClicks += r.funnel?.payClicks ?? 0;
      agg.whatsappOrders += r.funnel?.whatsappOrders ?? 0;
    });
    return agg;
  }, [filtered]);

  const funnelStages = [
    { key: 'visits', label: t('visits'), value: funnelAgg.visits },
    { key: 'packageClicks', label: t('pkgClicks'), value: funnelAgg.packageClicks },
    { key: 'started', label: t('started'), value: funnelAgg.started },
    { key: 'reachedReview', label: t('reachedReview'), value: funnelAgg.reachedReview },
    { key: 'payClicks', label: t('payClicks'), value: funnelAgg.payClicks },
    { key: 'whatsappOrders', label: t('waOrders'), value: funnelAgg.whatsappOrders }
  ];
  const funnelMax = Math.max(...funnelStages.map((s) => s.value), 1);

  const setPreset = (days: number) => {
    const isoLocal = (d: Date) => {
      const off = d.getTimezoneOffset();
      return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
    };
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - (days - 1));
    setFromDate(isoLocal(from));
    setToDate(isoLocal(to));
  };

  const handleExport = () => {
    const esc = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [
      [
        'date',
        'visits',
        'countries',
        'pkg_clicks',
        'started',
        'reached_review',
        'pay_clicks',
        'whatsapp_orders',
        'drop_after_start',
        'drop_at_payment',
        'sent'
      ]
    ];
    filtered.forEach((r) => {
      rows.push([
        r.date,
        String(r.visits),
        String(Object.keys(r.countries || {}).length),
        String(r.funnel?.packageClicks ?? 0),
        String(r.funnel?.started ?? 0),
        String(r.funnel?.reachedReview ?? 0),
        String(r.funnel?.payClicks ?? 0),
        String(r.funnel?.whatsappOrders ?? 0),
        String(r.funnel?.dropAfterStart ?? 0),
        String(r.funnel?.dropAtPayment ?? 0),
        r.sent ? 'yes' : 'no'
      ]);
    });
    const BOM = String.fromCharCode(0xfeff);
    const NEWLINE = String.fromCharCode(13, 10);
    const csv = BOM + rows.map((r) => r.map(esc).join(',')).join(NEWLINE);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'northstar-reports-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  return (
    <AdminShell
      title={t('title')}
      icon={FileText}
      lang={lang}
      onLangChange={setLang}
      onLogout={handleLogout}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">{t('title')}</h2>
            <p className="text-sm text-ocean-500">{t('subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              onClick={generateReport}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors disabled:opacity-60"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              {generating ? t('loading') : t('generateReport')}
            </button>
            <button
              onClick={shareLatest}
              disabled={!reports.length}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-display font-bold text-sm px-5 py-2.5 transition-colors disabled:opacity-50"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t('shareReport')}
            </button>
            <button
              onClick={fetchReports}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white text-emerald-700 font-display font-bold text-sm px-5 py-2.5 transition-colors hover:bg-emerald-50"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t('refresh')}
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white text-emerald-700 font-display font-bold text-sm px-5 py-2.5 transition-colors hover:bg-emerald-50"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              {t('print')}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
          <div className="flex items-center gap-2">
            {[
              { days: 7, label: t('last7') },
              { days: 30, label: t('last30') },
              { days: 90, label: t('last90') }
            ].map((p) => (
              <button
                key={p.days}
                onClick={() => setPreset(p.days)}
                className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
              >
                {p.label}
              </button>
            ))}
            {(fromDate || toDate) && (
              <button
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
                className="rounded-full border border-emerald-100 bg-white px-3 py-1.5 text-xs font-bold text-ocean-500 hover:bg-sand-100 transition-colors"
              >
                {t('clearRange')}
              </button>
            )}
          </div>
          <label className="text-sm font-bold text-ocean-600">
            {t('from')}
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="ms-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm font-bold text-ocean-600">
            {t('to')}
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="ms-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm"
            />
          </label>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> {t('export')}
          </button>
          {canManage && (
            <label className="inline-flex items-center gap-2 text-sm font-bold text-ocean-600">
              <input
                type="checkbox"
                checked={scheduleEnabled === true}
                onChange={toggleSchedule}
                disabled={scheduleEnabled === null}
                className="h-4 w-4 accent-emerald-600"
              />
              {t('autoReport')}
            </label>
          )}
        </div>

        <div className="mb-6 bg-white rounded-2xl shadow-sm border border-emerald-100 p-6">
          <h3 className="font-display font-bold text-ocean-900 mb-4">{t('funnelTitle')}</h3>
          <div className="space-y-3">
            {funnelStages.map((s) => {
              const pct = Math.round((s.value / funnelMax) * 100);
              return (
                <div key={s.key} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 text-xs font-bold text-ocean-600">{s.label}</span>
                  <div className="h-6 flex-1 overflow-hidden rounded-lg bg-sand-100">
                    <div
                      className="h-full rounded-lg bg-emerald-500 transition-all"
                      style={{ width: Math.max(pct, s.value > 0 ? 2 : 0) + '%' }}
                    />
                  </div>
                  <span className="w-14 text-end text-xs font-bold text-ocean-800" dir="ltr">
                    {s.value.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('date')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('visits')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('countries')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('pkgClicks')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('started')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('reachedReview')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('payClicks')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('waOrders')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('dropAfterStart')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('dropAtPayment')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('sent')}
                  </th>
                  {canDelete && (
                    <th scope="col" className="px-4 py-3 font-bold">
                      {t('delete')}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {loading ? (
                  <tr>
                    <td
                      colSpan={canDelete ? 12 : 11}
                      className="px-4 py-8 text-center text-ocean-400"
                    >
                      {t('loading')}
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canDelete ? 12 : 11}
                      className="px-4 py-8 text-center text-ocean-400"
                    >
                      {t('noReports')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((r, index) => (
                    <tr
                      key={r.date}
                      className={`hover:bg-emerald-50 ${r.live ? 'bg-gold-50' : ''}`}
                    >
                      <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                        {r.date}
                        {r.live ? (
                          <span className="ms-2">
                            <AdminBadge tone="gold">{t('live')}</AdminBadge>
                          </span>
                        ) : null}
                        {index === 0 && !r.live ? (
                          <span className="ms-2">
                            <AdminBadge tone="ocean">{t('latest')}</AdminBadge>
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.visits}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {Object.keys(r.countries || {}).length}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.funnel?.packageClicks ?? 0}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.funnel?.started ?? 0}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.funnel?.reachedReview ?? 0}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.funnel?.payClicks ?? 0}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.funnel?.whatsappOrders ?? 0}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.funnel?.dropAfterStart ?? 0}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.funnel?.dropAtPayment ?? 0}
                      </td>
                      <td className="px-4 py-3">
                        <AdminBadge tone={r.sent ? 'emerald' : 'red'}>
                          {r.sent ? t('sent') : t('notSent')}
                        </AdminBadge>
                      </td>
                      {canDelete && (
                        <td className="px-4 py-3">
                          <button
                            onClick={() => deleteReport(r.date)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {t('delete')}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
