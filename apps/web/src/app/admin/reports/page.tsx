'use client';

import { useEffect, useState } from 'react';
import { FileText, Clock, RefreshCw, Calendar, Download } from 'lucide-react';

const API_BASE = 'https://northstars.my/api/admin';

const TR = {
  ar: {
    title: 'التقارير اليومية',
    subtitle: 'عروض الأداء اليومية ونماذج direct من التتبع',
    generateReport: 'إنشاء تقرير الآن',
    shareReport: 'مشاركة عبر واتساب',
    export: 'تصدير CSV',
    refresh: 'تحديث',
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
    backToDashboard: 'العودة إلى لوحة التحكم',
    logout: 'تسجيل الخروج',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.'
  },
  en: {
    title: 'Daily Reports',
    subtitle: 'Daily performance views and funnel data',
    generateReport: 'Generate Report Now',
    shareReport: 'Share via WhatsApp',
    export: 'Export CSV',
    refresh: 'Refresh',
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
    backToDashboard: 'Back to dashboard',
    logout: 'Logout',
    error: 'An error occurred. Please try again.'
  }
};

interface Report {
  date: string;
  visits: number;
  countries: Record<string, number>;
  events: Record<string, number>;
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
  channels?: Array<{ channel: string; sent: boolean; reason?: string }>;
  sent?: boolean;
  sendNote?: string;
  live?: boolean;
  generatedAt?: string;
}

export default function AdminReports() {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    const token = localStorage.getItem('ns_admin_token');
    if (!token) {
      window.location.href = '/admin/login/';
      return;
    }
    fetchReports();
  }, []);

  const fetchReports = () => {
    const token = localStorage.getItem('ns_admin_token');
    fetch(`${API_BASE}/reports`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem('ns_admin_token');
          localStorage.removeItem('ns_admin_user');
          window.location.href = '/admin/login/';
          return;
        }
        return res.json();
      })
      .then((data) => setReports(data.reports || []))
      .catch((err) => setError(err instanceof Error ? err.message : t('error')))
      .finally(() => setLoading(false));
  };

  const generateReport = async () => {
    setGenerating(true);
    const token = localStorage.getItem('ns_admin_token');
    try {
      const res = await fetch(`${API_BASE}/reports/run`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error(t('error'));
      fetchReports();
    } catch {
      setError(t('error'));
    } finally {
      setGenerating(false);
    }
  };

  const handleExport = () => {
    const esc = (v: any) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [
      ['date', 'visits', 'countries', 'pkg_clicks', 'started', 'reached_review', 'pay_clicks', 'whatsapp_orders', 'drop_after_start', 'drop_at_payment', 'sent']
    ];
    reports.forEach((r) => {
      rows.push([
        r.date,
        String(r.visits),
        String(Object.keys(r.countries || {}).length),
        String(r.funnel.packageClicks),
        String(r.funnel.started),
        String(r.funnel.reachedReview),
        String(r.funnel.payClicks),
        String(r.funnel.whatsappOrders),
        String(r.funnel.dropAfterStart),
        String(r.funnel.dropAtPayment),
        r.sent ? 'yes' : 'no'
      ]);
    });
    const BOM = String.fromCharCode(0xFEFF);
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

  const handleLogout = () => {
    localStorage.removeItem('ns_admin_token');
    localStorage.removeItem('ns_admin_user');
    window.location.href = '/admin/login/';
  };

  const flagEmoji = (code: string) => {
    if (!/^[A-Z]{2}$/.test(code)) return '🌍';
    return String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)));
  };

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
              <FileText className="h-5 w-5" aria-hidden="true" />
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
          <div className="flex items-center gap-3">
            <button
              onClick={generateReport}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors disabled:opacity-60"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              {generating ? t('loading') : t('generateReport')}
            </button>
            <a
              href="/admin/dashboard/"
              className="inline-flex items-center gap-2 rounded-full bg-white border border-emerald-200 text-emerald-600 font-display font-bold text-sm px-5 py-2.5 transition-colors"
            >
              {t('backToDashboard')}
            </a>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Reports table */}
        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th className="px-4 py-3 font-bold">{t('date')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('visits')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('countries')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('pkgClicks')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('started')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('reachedReview')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('payClicks')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('waOrders')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('dropAfterStart')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('dropAtPayment')}</th>
                  <th className="px-4 py-3 font-bold">{t('sent')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-4 py-8 text-center text-ocean-400">
                      {t('noReports')}
                    </td>
                  </tr>
                ) : (
                  reports.map((r) => {
                    const countriesCount = Object.keys(r.countries || {}).length;
                    const isLive = r.live;
                    return (
                      <tr
                        key={r.date}
                        className={`hover:bg-emerald-50 ${isLive ? 'bg-gold-50' : ''}`}
                      >
                        <td className="px-4 py-3 font-bold text-ocean-800 dir-ltr">
                          {r.date}
                          {isLive ? (
                            <span className="ml-2 text-xs bg-gold-100 text-gold-700 rounded-full px-2 py-0.5">
                              {t('live')}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 dir-ltr">{r.visits}</td>
                        <td className="px-4 py-3 dir-ltr">{countriesCount}</td>
                        <td className="px-4 py-3 dir-ltr">{r.funnel.packageClicks}</td>
                        <td className="px-4 py-3 dir-ltr">{r.funnel.started}</td>
                        <td className="px-4 py-3 dir-ltr">{r.funnel.reachedReview}</td>
                        <td className="px-4 py-3 dir-ltr">{r.funnel.payClicks}</td>
                        <td className="px-4 py-3 dir-ltr">{r.funnel.whatsappOrders}</td>
                        <td className="px-4 py-3 dir-ltr">{r.funnel.dropAfterStart}</td>
                        <td className="px-4 py-3 dir-ltr">{r.funnel.dropAtPayment}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                              r.sent ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {r.sent ? t('sent') : t('notSent')}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <button
            onClick={handleExport}
            className="flex-1 sm:flex-auto items-center gap-2 rounded-xl border border-emerald-100 bg-white px-5 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> {t('export')}
          </button>
          <button
            onClick={generateReport}
            disabled={generating}
            className="flex-1 sm:flex-auto items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-3 transition-colors disabled:opacity-60"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            {generating ? t('loading') : t('generateReport')}
          </button>
        </div>
      </div>
    </main>
  );
}
