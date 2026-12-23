'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Package,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  Wallet
} from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';
import { QrCodeView } from '@/components/corporate/qr-code';
import { SocialQueue } from '@/components/admin/social-queue';
import { qrSvg } from '@/lib/qr';

const TR = {
  ar: {
    title: 'المتجر الإلكتروني',
    subtitle: 'مبيعات المتجر والمخزون والطلبات المعلقة',
    revenue: 'الإيرادات',
    orders: 'الطلبات المدفوعة',
    aov: 'متوسط قيمة الطلب',
    units: 'الوحدات المباعة',
    refunded: 'المسترد',
    topProducts: 'الأكثر مبيعًا',
    noSales: 'لا توجد مبيعات في هذه الفترة',
    topSearches: 'أكثر عمليات البحث',
    noSearches: 'لا توجد عمليات بحث بعد',
    series: 'الإيرادات اليومية',
    funnel: 'مسار التحويل',
    productViews: 'مشاهدات المنتجات',
    checkouts: 'بدأوا الدفع',
    paid: 'طلبات مدفوعة',
    stockValue: 'قيمة المخزون',
    stockUnits: 'وحدات في المخزون',
    refresh: 'تحديث',
    lowStock: 'مخزون منخفض',
    pending: 'المعلّق',
    pendingReturns: 'مرتجعات مفتوحة',
    pendingReviews: 'تقييمات بانتظار المراجعة',
    unfulfilled: 'طلبات بانتظار الشحن',
    subscribers: 'مشتركو النشرة',
    reconciliation: 'المطابقة مع Stripe',
    reconHint: 'يقارن آخر الطلبات المسجلة مع جلسات الدفع في Stripe.',
    reconRun: 'تحقق الآن',
    reconRunning: 'جاري التحقق...',
    reconOk: 'لا توجد فروقات',
    reconIssues: 'فروقات',
    reconNotConfigured: 'مفتاح Stripe غير مهيأ',
    reconChecked: 'تم فحص',
    payouts: 'مطابقة المدفوعات',
    payoutsHint:
      'مقارنة حركات Stripe اليومية مع الطلبات المسجلة — ذات معنى فقط إذا كان للمتجر حساب Stripe مستقل.',
    payoutsRun: 'مطابقة',
    date: 'التاريخ',
    stripePaid: 'Stripe',
    localPaid: 'المسجل',
    diff: 'الفرق',
    noPayouts: 'لا توجد حركات',
    qrTitle: 'رمز QR',
    qrHint: 'الصقوا أي رابط (صفحة، منتج، فيديو) لتوليد رمز QR للطباعة أو وسائل التواصل.',
    qrDownload: 'تنزيل SVG',
    mediaTitle: 'مساحة الصور (R2)',
    mediaObjects: 'الصور',
    mediaNotConfigured: 'لم تُفعّل مساحة R2 بعد.',
    mediaWarning: 'اقتربتم من الحد – احذفوا صورًا قديمة أو اضبطوا الحد من الإعدادات.',
    mediaLimit: 'الحد',
    settingsTitle: 'إعدادات الموقع',
    settingsHint:
      'الصقوا كود GA4 أو معرّفه، وكود بكسل ميتا أو معرّفه، ورابط Deploy Hook لإعادة نشر المتجر تلقائيًا بعد تعديل المنتجات. تُقبل الشيفرة الكاملة أو المعرّف فقط.',
    ga4Label: 'GA4 (كود أو معرّف)',
    metaLabel: 'Meta Pixel (كود أو معرّف)',
    deployHookLabel: 'رابط إعادة نشر المتجر (Deploy hook)',
    mediaBaseLabel: 'رابط قاعدة صور المنتجات (R2)',
    taxRateLabel: 'نسبة الضريبة SST % (٠ = بدون ضريبة)',
    venturesVideosLabel: 'فيديوهات صفحة الاستثمار (رابط في كل سطر)',
    localModelLabel: 'معرّف نموذج المساعد المحلي (Hugging Face)',
    fallbackHostLabel: 'مرآة النموذج عند تعذر Hugging Face',
    socialEndpointLabel: 'رابط خدمة النشر الموحدة',
    socialKeyLabel: 'مفتاح خدمة النشر (سرّي)',
    socialPlatformsLabel: 'المنصات المسموحة (مفصولة بفاصلة)',
    socialConfigured: 'مهيأة',
    saveSettings: 'حفظ',
    settingsSaved: 'تم حفظ الإعدادات',
    testHook: 'اختبار الرابط',
    hookOk: 'تم إرسال طلب إعادة النشر',
    hookFail: 'تعذّر الاتصال بالرابط',
    settingsEmpty: 'غير مهيأ',
    days: 'الفترة',
    day7: '٧ أيام',
    day30: '٣٠ يومًا',
    day90: '٩٠ يومًا',
    loading: 'جاري التحميل...',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    currency: 'ر.م',
    viewOrders: 'إدارة الطلبات',
    viewProducts: 'إدارة المنتجات',
    manageReturns: 'المرتجعات في صفحة الطلبات'
  },
  en: {
    title: 'eCommerce',
    subtitle: 'Store sales, inventory and pending work',
    revenue: 'Revenue',
    orders: 'Paid orders',
    aov: 'Average order value',
    units: 'Units sold',
    refunded: 'Refunded',
    topProducts: 'Best sellers',
    noSales: 'No sales in this period',
    topSearches: 'Top searches',
    noSearches: 'No searches yet',
    series: 'Daily revenue',
    funnel: 'Conversion funnel',
    productViews: 'Product views',
    checkouts: 'Checkouts started',
    paid: 'Paid orders',
    stockValue: 'Stock value',
    stockUnits: 'Units in stock',
    refresh: 'Refresh',
    lowStock: 'Low stock',
    pending: 'Pending',
    pendingReturns: 'Open returns',
    pendingReviews: 'Reviews awaiting moderation',
    unfulfilled: 'Orders awaiting shipment',
    subscribers: 'Newsletter subscribers',
    reconciliation: 'Stripe reconciliation',
    reconHint: 'Compares recent recorded orders with their Stripe Checkout Sessions.',
    reconRun: 'Check now',
    reconRunning: 'Checking...',
    reconOk: 'No discrepancies',
    reconIssues: 'Discrepancies',
    reconNotConfigured: 'Stripe key is not configured',
    reconChecked: 'Checked',
    payouts: 'Payment reconciliation',
    payoutsHint:
      'Compares daily Stripe balance transactions with recorded orders – only meaningful when the store has its own Stripe account.',
    payoutsRun: 'Reconcile',
    date: 'Date',
    stripePaid: 'Stripe',
    localPaid: 'Recorded',
    diff: 'Diff',
    noPayouts: 'No transactions',
    qrTitle: 'QR code',
    qrHint: 'Paste any URL (page, product, video) to get a printable QR code for social media.',
    qrDownload: 'Download SVG',
    mediaTitle: 'Image storage (R2)',
    mediaObjects: 'Images',
    mediaNotConfigured: 'R2 storage is not enabled yet.',
    mediaWarning:
      'You are close to the limit – delete old photos or adjust the limit in the settings.',
    mediaLimit: 'Limit',
    settingsTitle: 'Site settings',
    settingsHint:
      'Paste the GA4 snippet or id, the Meta pixel snippet or id, and the deploy hook that rebuilds the store after product edits. The full snippet or just the id is accepted.',
    ga4Label: 'GA4 (snippet or id)',
    metaLabel: 'Meta pixel (snippet or id)',
    deployHookLabel: 'Store deploy hook',
    mediaBaseLabel: 'Product image base URL (R2)',
    taxRateLabel: 'SST rate % (0 = no tax)',
    venturesVideosLabel: 'Ventures page videos (one URL per line)',
    localModelLabel: 'Local assistant model id (Hugging Face)',
    fallbackHostLabel: 'Model mirror when Hugging Face is unreachable',
    socialEndpointLabel: 'Unified publishing endpoint',
    socialKeyLabel: 'Publishing API key (secret)',
    socialPlatformsLabel: 'Allowed platforms (comma separated)',
    socialConfigured: 'Configured',
    saveSettings: 'Save',
    settingsSaved: 'Settings saved',
    testHook: 'Test hook',
    hookOk: 'Rebuild request sent',
    hookFail: 'The hook could not be reached',
    settingsEmpty: 'Not configured',
    days: 'Period',
    day7: '7 days',
    day30: '30 days',
    day90: '90 days',
    loading: 'Loading...',
    error: 'An error occurred. Please try again.',
    currency: 'MYR',
    viewOrders: 'Manage orders',
    viewProducts: 'Manage products',
    manageReturns: 'Returns are handled on the orders page'
  }
};

interface Analytics {
  days: number;
  orders: number;
  revenue: number;
  averageOrderValue: number;
  units: number;
  refunded: number;
  topProducts: Array<{ variant_id: string; name_snapshot: string; units: number; revenue: number }>;
  series: Array<{ date: string; orders: number; amount: number }>;
  stock: { value: number; units: number; low: number };
  pending: { returns: number; reviews: number; unfulfilled: number };
  funnel: { productViews: number; checkouts: number; paid: number };
  topSearches?: Array<{ query: string; count: number }>;
  subscribers?: number;
}

interface Reconciliation {
  configured: boolean;
  checked?: number;
  issues?: Array<{ ref: string; issue: string; stripe?: number; local?: number }>;
}

interface PayoutRow {
  date: string;
  stripePaid: number;
  stripeRefunds: number;
  localPaid: number;
  localRefunds: number;
  orders: number;
  diffPaid: number;
  diffRefunds: number;
}

interface Payouts {
  configured: boolean;
  days?: number;
  rows?: PayoutRow[];
}

interface MediaUsage {
  configured: boolean;
  usedBytes: number;
  objects: number;
  limitBytes: number;
  percent: number;
}

const ISSUE_LABELS: Record<string, { ar: string; en: string }> = {
  paid_in_stripe_not_locally: {
    ar: 'مدفوع في Stripe غير مسجل محليًا',
    en: 'Paid in Stripe, not recorded locally'
  },
  paid_locally_not_in_stripe: {
    ar: 'مسجل مدفوعًا محليًا وغير مدفوع في Stripe',
    en: 'Recorded paid locally, not paid in Stripe'
  },
  amount_mismatch: { ar: 'المبلغ مختلف', en: 'Amount mismatch' },
  stripe_lookup_failed: { ar: 'تعذّر الاستعلام من Stripe', en: 'Stripe lookup failed' }
};

export default function AdminEcommerce() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recon, setRecon] = useState<Reconciliation | null>(null);
  const [reconBusy, setReconBusy] = useState(false);
  const [payouts, setPayouts] = useState<Payouts | null>(null);
  const [payoutsBusy, setPayoutsBusy] = useState(false);
  const [mediaUsage, setMediaUsage] = useState<MediaUsage | null>(null);
  const [qrUrl, setQrUrl] = useState('https://northstars.my/ecommerce/');
  const [ga4Input, setGa4Input] = useState('');
  const [metaInput, setMetaInput] = useState('');
  const [hookInput, setHookInput] = useState('');
  const [mediaInput, setMediaInput] = useState('');
  const [taxInput, setTaxInput] = useState('');
  const [videosInput, setVideosInput] = useState('');
  const [modelInput, setModelInput] = useState('');
  const [fallbackHostInput, setFallbackHostInput] = useState('');
  const [socialEndpointInput, setSocialEndpointInput] = useState('');
  const [socialKeyInput, setSocialKeyInput] = useState('');
  const [socialPlatformsInput, setSocialPlatformsInput] = useState('');
  const [socialApiConfigured, setSocialApiConfigured] = useState(false);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsFlash, setSettingsFlash] = useState('');

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const load = (range: number) => {
    setLoading(true);
    setError('');
    adminFetch('/analytics/ecommerce?days=' + range)
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((result) => {
        if (result) setData(result);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user) return;
    load(days);
  }, [user, days]);

  // R2 storage usage (kept well under the 10 GB free tier).
  useEffect(() => {
    if (!user || !can(user, 'products.view')) return;
    adminFetch('/media/usage')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setMediaUsage(data);
      })
      .catch(() => {});
  }, [user]);

  // Site settings (analytics ids, deploy hook, media base) – only for holders.
  const canSettings = can(user, 'settings.manage');
  useEffect(() => {
    if (!user || !can(user, 'settings.manage')) return;
    adminFetch('/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setGa4Input(data.ga4 || '');
        setMetaInput(data.metaPixel || '');
        setHookInput(data.deployHook || '');
        setMediaInput(data.mediaBase || '');
        setTaxInput(data.taxRate || '');
        setVideosInput(data.venturesVideos || '');
        setModelInput(data.localLlmModel || '');
        setFallbackHostInput(data.localLlmFallbackHost || '');
        setSocialEndpointInput(data.socialApiEndpoint || '');
        setSocialPlatformsInput(data.socialPlatforms || '');
        setSocialApiConfigured(Boolean(data.socialApiConfigured));
      })
      .catch(() => {});
  }, [user]);

  const saveSettings = async () => {
    if (settingsBusy) return;
    setSettingsBusy(true);
    setSettingsFlash('');
    try {
      const res = await adminFetch('/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ga4: ga4Input,
          metaPixel: metaInput,
          deployHook: hookInput,
          mediaBase: mediaInput,
          taxRate: taxInput,
          venturesVideos: videosInput,
          localLlmModel: modelInput,
          localLlmFallbackHost: fallbackHostInput,
          socialApiEndpoint: socialEndpointInput,
          socialPlatforms: socialPlatformsInput,
          ...(socialKeyInput.trim() ? { socialApiKey: socialKeyInput } : {})
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setSettingsFlash(t('settingsSaved'));
    } catch {
      setError(t('error'));
    } finally {
      setSettingsBusy(false);
    }
  };

  const testHook = async () => {
    if (settingsBusy) return;
    setSettingsBusy(true);
    setSettingsFlash('');
    try {
      const res = await adminFetch('/settings/test-deploy', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      setSettingsFlash(data.ok ? t('hookOk') : t('hookFail'));
    } catch {
      setSettingsFlash(t('hookFail'));
    } finally {
      setSettingsBusy(false);
    }
  };

  const runReconciliation = async () => {
    if (reconBusy) return;
    setReconBusy(true);
    try {
      const res = await adminFetch('/analytics/reconciliation?days=' + days);
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      setRecon(result);
    } catch {
      setError(t('error'));
    } finally {
      setReconBusy(false);
    }
  };

  const runPayouts = async () => {
    if (payoutsBusy) return;
    setPayoutsBusy(true);
    try {
      const res = await adminFetch('/analytics/payouts?days=' + days);
      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      setPayouts(result);
    } catch {
      setError(t('error'));
    } finally {
      setPayoutsBusy(false);
    }
  };

  const downloadQr = () => {
    const svg = qrSvg(qrUrl);
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'northstar-qr.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const maxSeries = Math.max(...(data?.series || []).map((d) => d.amount), 1);
  const funnelStages = data
    ? [
        { key: 'views', label: t('productViews'), value: data.funnel.productViews },
        { key: 'checkouts', label: t('checkouts'), value: data.funnel.checkouts },
        { key: 'paid', label: t('paid'), value: data.funnel.paid }
      ]
    : [];
  const funnelMax = Math.max(...funnelStages.map((s) => s.value), 1);

  return (
    <AdminShell
      title={t('title')}
      icon={ShoppingBag}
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
            <label className="text-xs font-bold text-ocean-500" htmlFor="days">
              {t('days')}
            </label>
            <select
              id="days"
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value, 10))}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-bold text-ocean-700"
            >
              <option value={7}>{t('day7')}</option>
              <option value={30}>{t('day30')}</option>
              <option value={90}>{t('day90')}</option>
            </select>
            <button
              onClick={() => load(days)}
              aria-label={t('refresh')}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              href="/admin/orders/"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
            >
              {t('viewOrders')} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold"
          >
            {error}
          </div>
        )}

        {loading || !data ? (
          <div className="bg-white rounded-2xl border border-emerald-100 p-10 text-center text-ocean-400">
            {t('loading')}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5 mb-8">
              <Kpi
                icon={Wallet}
                label={t('revenue')}
                value={`${(data.revenue / 100).toLocaleString()} ${t('currency')}`}
              />
              <Kpi icon={ShoppingBag} label={t('orders')} value={data.orders} />
              <Kpi
                icon={BadgeCheck}
                label={t('aov')}
                value={`${(data.averageOrderValue / 100).toLocaleString()} ${t('currency')}`}
              />
              <Kpi icon={Package} label={t('units')} value={data.units} />
              <Kpi
                icon={RotateCcw}
                label={t('refunded')}
                value={`${(data.refunded / 100).toLocaleString()} ${t('currency')}`}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 mb-8">
              <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="mb-4 font-display text-lg font-bold text-ocean-700">
                  {t('series')}
                </h3>
                {data.series.length === 0 ? (
                  <p className="text-sm text-ocean-400">{t('noSales')}</p>
                ) : (
                  <div className="flex h-28 items-end gap-0.5" role="img" aria-label={t('series')}>
                    {data.series.map((day) => (
                      <div
                        key={day.date}
                        title={`${day.date} · ${(day.amount / 100).toLocaleString()} · ${day.orders}`}
                        className="flex-1 rounded-t bg-emerald-500/80 transition-colors hover:bg-emerald-600"
                        style={{
                          height: `${Math.max(2, Math.round((day.amount / maxSeries) * 100))}%`
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="mb-4 font-display text-lg font-bold text-ocean-700">
                  {t('funnel')}
                </h3>
                <div className="space-y-2.5">
                  {funnelStages.map((stage) => (
                    <div key={stage.key} className="flex items-center gap-3">
                      <span className="w-28 shrink-0 text-xs font-bold text-ocean-600">
                        {stage.label}
                      </span>
                      <div className="h-5 flex-1 overflow-hidden rounded-lg bg-sand-100">
                        <div
                          className="h-full rounded-lg bg-gold-500 transition-all"
                          style={{
                            width:
                              Math.max(
                                Math.round((stage.value / funnelMax) * 100),
                                stage.value > 0 ? 2 : 0
                              ) + '%'
                          }}
                        />
                      </div>
                      <span className="w-12 text-end text-xs font-bold text-ocean-800" dir="ltr">
                        {stage.value.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 mb-8">
              <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="mb-3 font-display text-lg font-bold text-ocean-700">
                  {t('topProducts')}
                </h3>
                {data.topProducts.length === 0 ? (
                  <p className="text-sm text-ocean-400">{t('noSales')}</p>
                ) : (
                  <ol className="space-y-2">
                    {data.topProducts.map((product, index) => (
                      <li
                        key={product.variant_id || index}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="truncate text-ocean-700">{product.name_snapshot}</span>
                        <span className="shrink-0 font-bold text-emerald-600" dir="ltr">
                          {product.units} · {(product.revenue / 100).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="mb-3 font-display text-lg font-bold text-ocean-700">
                  {t('topSearches')}
                </h3>
                {!data.topSearches || data.topSearches.length === 0 ? (
                  <p className="text-sm text-ocean-400">{t('noSearches')}</p>
                ) : (
                  <ul className="space-y-2">
                    {data.topSearches.map((search) => (
                      <li
                        key={search.query}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="truncate text-ocean-700">{search.query}</span>
                        <span className="shrink-0 font-bold text-ocean-400" dir="ltr">
                          {search.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="mb-3 font-display text-lg font-bold text-ocean-700">
                  {t('stockValue')}
                </h3>
                <p className="font-display text-2xl font-black text-ocean-800" dir="ltr">
                  {/* unit_cost is stored in ringgit, so this sum is already MYR. */}
                  {Number(data.stock.value || 0).toLocaleString()} {t('currency')}
                </p>
                <p className="mt-1 text-xs text-ocean-500">
                  {t('stockUnits')}: <span dir="ltr">{data.stock.units}</span>
                </p>
                <p className="mt-3 flex items-center gap-2 text-sm font-bold text-gold-600">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  {t('lowStock')}: <span dir="ltr">{data.stock.low}</span>
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="mb-3 font-display text-lg font-bold text-ocean-700">
                  {t('pending')}
                </h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center justify-between">
                    <span className="text-ocean-600">{t('unfulfilled')}</span>
                    <AdminBadge tone={data.pending.unfulfilled ? 'gold' : 'emerald'}>
                      {data.pending.unfulfilled}
                    </AdminBadge>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ocean-600">{t('pendingReturns')}</span>
                    <AdminBadge tone={data.pending.returns ? 'gold' : 'emerald'}>
                      {data.pending.returns}
                    </AdminBadge>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ocean-600">{t('pendingReviews')}</span>
                    <AdminBadge tone={data.pending.reviews ? 'gold' : 'emerald'}>
                      {data.pending.reviews}
                    </AdminBadge>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-ocean-600">{t('subscribers')}</span>
                    <AdminBadge tone="ocean">{data.subscribers || 0}</AdminBadge>
                  </li>
                </ul>
                <p className="mt-3 text-xs text-ocean-400">{t('manageReturns')}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-ocean-700">
                    {t('reconciliation')}
                  </h3>
                  <p className="text-xs text-ocean-400">{t('reconHint')}</p>
                </div>
                <button
                  onClick={runReconciliation}
                  disabled={reconBusy}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${reconBusy ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {reconBusy ? t('reconRunning') : t('reconRun')}
                </button>
              </div>
              {recon ? (
                !recon.configured ? (
                  <p className="text-sm text-ocean-400">{t('reconNotConfigured')}</p>
                ) : (recon.issues || []).length === 0 ? (
                  <p className="flex items-center gap-2 text-sm font-bold text-emerald-600">
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    {t('reconOk')} · {t('reconChecked')} <span dir="ltr">{recon.checked || 0}</span>
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {recon.issues?.map((issue, index) => (
                      <li key={index} className="flex flex-wrap items-center gap-2 text-sm">
                        <AdminBadge tone="red">{t('reconIssues')}</AdminBadge>
                        <span className="font-bold text-ocean-800" dir="ltr">
                          {issue.ref}
                        </span>
                        <span className="text-ocean-600">
                          {lang === 'ar'
                            ? ISSUE_LABELS[issue.issue]?.ar || issue.issue
                            : ISSUE_LABELS[issue.issue]?.en || issue.issue}
                        </span>
                        {issue.issue === 'amount_mismatch' ? (
                          <span className="text-xs text-ocean-400" dir="ltr">
                            Stripe {issue.stripe} · local {issue.local}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <p className="text-sm text-ocean-400">{t('reconHint')}</p>
              )}
            </div>

            <div className="mt-8 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-ocean-700">{t('payouts')}</h3>
                  <p className="text-xs text-ocean-400">{t('payoutsHint')}</p>
                </div>
                <button
                  onClick={runPayouts}
                  disabled={payoutsBusy}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${payoutsBusy ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {payoutsBusy ? t('reconRunning') : t('payoutsRun')}
                </button>
              </div>
              {payouts ? (
                !payouts.configured ? (
                  <p className="text-sm text-ocean-400">{t('reconNotConfigured')}</p>
                ) : !payouts.rows || payouts.rows.length === 0 ? (
                  <p className="text-sm text-ocean-400">{t('noPayouts')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-sand-100 text-ocean-600">
                        <tr>
                          <th scope="col" className="px-3 py-2 text-start font-bold">
                            {t('date')}
                          </th>
                          <th scope="col" className="px-3 py-2 font-bold">
                            {t('stripePaid')}
                          </th>
                          <th scope="col" className="px-3 py-2 font-bold">
                            {t('localPaid')}
                          </th>
                          <th scope="col" className="px-3 py-2 font-bold">
                            {t('diff')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-50">
                        {payouts.rows.map((row) => (
                          <tr key={row.date}>
                            <td className="px-3 py-2 text-ocean-600" dir="ltr">
                              {row.date}
                            </td>
                            <td className="px-3 py-2" dir="ltr">
                              {(row.stripePaid / 100).toLocaleString()}
                            </td>
                            <td className="px-3 py-2" dir="ltr">
                              {(row.localPaid / 100).toLocaleString()}
                            </td>
                            <td
                              className={`px-3 py-2 font-bold ${row.diffPaid === 0 ? 'text-emerald-600' : 'text-gold-600'}`}
                              dir="ltr"
                            >
                              {(row.diffPaid / 100).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                <p className="text-sm text-ocean-400">{t('payoutsHint')}</p>
              )}
            </div>

            <div className="mt-8 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <h3 className="mb-1 font-display text-lg font-bold text-ocean-700">{t('qrTitle')}</h3>
              <p className="mb-4 text-xs text-ocean-400">{t('qrHint')}</p>
              <div className="flex flex-wrap items-start gap-4">
                <div className="min-w-60 flex-1">
                  <input
                    value={qrUrl}
                    onChange={(e) => setQrUrl(e.target.value)}
                    dir="ltr"
                    aria-label={t('qrTitle')}
                    className="w-full rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    onClick={downloadQr}
                    className="mt-2 rounded-full border border-emerald-200 px-5 py-2 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
                  >
                    {t('qrDownload')}
                  </button>
                </div>
                <QrCodeView text={qrUrl} size={140} label={qrUrl} />
              </div>
            </div>

            {canSettings && (
              <div className="mt-8 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="mb-1 font-display text-lg font-bold text-ocean-700">
                  {t('settingsTitle')}
                </h3>
                <p className="mb-4 text-xs text-ocean-400">{t('settingsHint')}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    value={ga4Input}
                    onChange={(e) => setGa4Input(e.target.value)}
                    placeholder={t('ga4Label')}
                    aria-label={t('ga4Label')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    value={metaInput}
                    onChange={(e) => setMetaInput(e.target.value)}
                    placeholder={t('metaLabel')}
                    aria-label={t('metaLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    value={hookInput}
                    onChange={(e) => setHookInput(e.target.value)}
                    placeholder={t('deployHookLabel')}
                    aria-label={t('deployHookLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    value={mediaInput}
                    onChange={(e) => setMediaInput(e.target.value)}
                    placeholder={t('mediaBaseLabel')}
                    aria-label={t('mediaBaseLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={taxInput}
                    onChange={(e) => setTaxInput(e.target.value)}
                    placeholder={t('taxRateLabel')}
                    aria-label={t('taxRateLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <textarea
                    value={videosInput}
                    onChange={(e) => setVideosInput(e.target.value)}
                    placeholder={t('venturesVideosLabel')}
                    aria-label={t('venturesVideosLabel')}
                    rows={3}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none sm:col-span-2"
                  />
                  <input
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    placeholder={t('localModelLabel')}
                    aria-label={t('localModelLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none sm:col-span-2"
                  />
                  <input
                    value={fallbackHostInput}
                    onChange={(e) => setFallbackHostInput(e.target.value)}
                    placeholder={t('fallbackHostLabel')}
                    aria-label={t('fallbackHostLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none sm:col-span-2"
                  />
                  <input
                    value={socialEndpointInput}
                    onChange={(e) => setSocialEndpointInput(e.target.value)}
                    placeholder={t('socialEndpointLabel')}
                    aria-label={t('socialEndpointLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    type="password"
                    value={socialKeyInput}
                    onChange={(e) => setSocialKeyInput(e.target.value)}
                    placeholder={
                      t('socialKeyLabel') +
                      (socialApiConfigured ? ' · ' + t('socialConfigured') : '')
                    }
                    aria-label={t('socialKeyLabel')}
                    dir="ltr"
                    autoComplete="new-password"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    value={socialPlatformsInput}
                    onChange={(e) => setSocialPlatformsInput(e.target.value)}
                    placeholder={t('socialPlatformsLabel')}
                    aria-label={t('socialPlatformsLabel')}
                    dir="ltr"
                    className="rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none sm:col-span-2"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    onClick={saveSettings}
                    disabled={settingsBusy}
                    className="rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {settingsBusy ? t('reconRunning') : t('saveSettings')}
                  </button>
                  <button
                    onClick={testHook}
                    disabled={settingsBusy || !hookInput}
                    className="rounded-full border border-emerald-200 px-5 py-2 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-60"
                  >
                    {t('testHook')}
                  </button>
                  {settingsFlash && (
                    <span className="text-xs font-bold text-ocean-600">{settingsFlash}</span>
                  )}
                </div>
              </div>
            )}

            <div className="mt-8 rounded-2xl border border-emerald-100 bg-white p-6 shadow-sm">
              <h3 className="mb-3 font-display text-lg font-bold text-ocean-700">
                {t('mediaTitle')}
              </h3>
              {mediaUsage && mediaUsage.configured ? (
                <>
                  <div className="mb-2 h-3 overflow-hidden rounded-full bg-sand-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        mediaUsage.percent >= 90
                          ? 'bg-red-500'
                          : mediaUsage.percent >= 70
                            ? 'bg-gold-500'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: Math.min(mediaUsage.percent, 100) + '%' }}
                    />
                  </div>
                  <p className="text-sm font-bold text-ocean-700" dir="ltr">
                    {(mediaUsage.usedBytes / (1024 * 1024 * 1024)).toFixed(2)} GB /{' '}
                    {(mediaUsage.limitBytes / (1024 * 1024 * 1024)).toFixed(0)} GB ·{' '}
                    {mediaUsage.percent}%
                  </p>
                  <p className="mt-1 text-xs text-ocean-400">
                    {t('mediaObjects')}: <span dir="ltr">{mediaUsage.objects}</span> ·{' '}
                    {t('mediaLimit')}: <span dir="ltr">10 GB</span>
                  </p>
                  {mediaUsage.percent >= 80 && (
                    <p className="mt-2 text-xs font-bold text-gold-600">{t('mediaWarning')}</p>
                  )}
                </>
              ) : (
                <p className="text-sm text-ocean-400">{t('mediaNotConfigured')}</p>
              )}
            </div>

            <SocialQueue lang={lang} />
          </>
        )}
      </div>
    </AdminShell>
  );
}

function Kpi({
  icon: Icon,
  label,
  value
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mb-1 text-xs font-bold text-ocean-400">{label}</p>
      <p className="font-display font-black text-xl text-ocean-800" dir="ltr">
        {value}
      </p>
    </div>
  );
}
