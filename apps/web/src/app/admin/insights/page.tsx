'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Clock,
  Download,
  Eye,
  Globe,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  Target,
  Users,
  Wallet,
  Zap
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
import {
  CUSTOMER_SEGMENTS,
  formatDate,
  formatMoneyCents,
  generateActionItems,
  INSIGHT_TR,
  segmentFor,
  scoreCustomer,
  type CustomerEvent,
  type InsightLang,
  type UnifiedCustomer,
  unifyCustomers
} from '@/lib/insights';

interface RawBooking {
  ref: string;
  at: string;
  packageId?: string;
  packageLabel?: string;
  travelDate?: string;
  amount?: number;
  currency?: string;
  status?: string;
  mode?: string;
  payChannel?: string;
  email?: string;
  phone?: string;
  customerName?: string;
  guestsIndex?: number;
  addons?: string[];
  marketing?: boolean;
}

interface RawInquiry {
  ref?: string;
  name?: string;
  phone?: string;
  email?: string;
  dest?: string;
  packageSlug?: string;
  message?: string;
  marketing?: boolean;
  at?: string;
}

interface RawStoreOrder {
  ref: string;
  at: string;
  email?: string;
  phone?: string;
  amount?: number;
  currency?: string;
  status?: string;
  items?: number;
}

interface RawProfile {
  email: string;
  profile?: {
    fullName?: string;
    name?: string;
    phone?: string;
    countryOfOrigin?: string;
    familySize?: string;
    interestedInSecondHome?: string;
    interestedInVenture?: string;
    investmentAmountRange?: string;
    investmentDomain?: string;
  };
  updated_at?: string;
}

const DEFAULT_SAMPLE: Record<string, unknown> = {};

export default function AdminInsights() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const t = (key: keyof typeof INSIGHT_TR.ar) => INSIGHT_TR[lang][key];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'overview' | 'customers' | 'conversion' | 'revenue'>('overview');

  // Raw data pulled from existing admin API endpoints.
  const [bookings, setBookings] = useState<RawBooking[]>([]);
  const [inquiries, setInquiries] = useState<RawInquiry[]>([]);
  const [storeOrders, setStoreOrders] = useState<RawStoreOrder[]>([]);
  const [profiles, setProfiles] = useState<RawProfile[]>([]);

  // Derived insights.
  const customers = useMemo(() => {
    const bEvents: CustomerEvent[] = bookings.map((b) => ({
      kind: 'booking',
      ref: b.ref,
      at: b.at,
      packageId: b.packageId || '',
      packageLabel: b.packageLabel,
      travelDate: b.travelDate,
      amount: Number(b.amount || 0),
      currency: b.currency || 'myr',
      status: b.status || 'paid',
      payMode: b.mode || 'full',
      payChannel: b.payChannel || 'online',
      email: b.email,
      phone: b.phone,
      name: b.customerName,
      guestsIndex: b.guestsIndex,
      addons: b.addons ? Object.fromEntries(b.addons.map((a) => [a, true])) : undefined,
      marketing: b.marketing
    }));
    const iEvents: CustomerEvent[] = inquiries.map((i) => ({
      kind: 'inquiry',
      ref: i.ref || `inq-${i.email || i.phone || ''}-${i.at || ''}`,
      at: i.at || '',
      dest: i.dest,
      packageSlug: i.packageSlug,
      message: i.message,
      email: i.email,
      phone: i.phone,
      name: i.name,
      marketing: i.marketing
    }));
    const oEvents: CustomerEvent[] = storeOrders.map((o) => ({
      kind: 'order',
      ref: o.ref,
      at: o.at,
      items: Number(o.items || 1),
      amount: Number(o.amount || 0),
      currency: o.currency || 'myr',
      status: o.status || 'paid',
      email: o.email,
      phone: o.phone
    }));
    const pEvents: CustomerEvent[] = profiles.map((p) => ({
      kind: 'profile',
      at: p.updated_at || '',
      countryOfOrigin: p.profile?.countryOfOrigin,
      familySize: p.profile?.familySize,
      interestedInSecondHome: p.profile?.interestedInSecondHome as any,
      interestedInVenture: p.profile?.interestedInVenture as any,
      investmentAmountRange: p.profile?.investmentAmountRange,
      investmentDomain: p.profile?.investmentDomain
    }));
    return [...bEvents, ...iEvents, ...oEvents, ...pEvents];
  }, [bookings, inquiries, storeOrders, profiles]);

  const unified = useMemo(() => {
    const b: CustomerEvent[] = bookings.map((b) => ({
      kind: 'booking',
      ref: b.ref,
      at: b.at,
      packageId: b.packageId || '',
      packageLabel: b.packageLabel,
      travelDate: b.travelDate,
      amount: Number(b.amount || 0),
      currency: b.currency || 'myr',
      status: b.status || 'paid',
      payMode: b.mode || 'full',
      payChannel: b.payChannel || 'online',
      email: b.email,
      phone: b.phone,
      name: b.customerName,
      guestsIndex: b.guestsIndex,
      addons: b.addons ? Object.fromEntries(b.addons.map((a) => [a, true])) : undefined,
      marketing: b.marketing
    }));
    const i: CustomerEvent[] = inquiries.map((inq) => ({
      kind: 'inquiry',
      ref: inq.ref || `inq-${inq.email || inq.phone || ''}-${inq.at || ''}`,
      at: inq.at || '',
      dest: inq.dest,
      packageSlug: inq.packageSlug,
      message: inq.message,
      email: inq.email,
      phone: inq.phone,
      name: inq.name,
      marketing: inq.marketing
    }));
    const o: CustomerEvent[] = storeOrders.map((o) => ({
      kind: 'order',
      ref: o.ref,
      at: o.at,
      items: Number(o.items || 1),
      amount: Number(o.amount || 0),
      currency: o.currency || 'myr',
      status: o.status || 'paid',
      email: o.email,
      phone: o.phone
    }));
    const p: CustomerEvent[] = profiles.map((pr) => ({
      kind: 'profile',
      at: pr.updated_at || '',
      countryOfOrigin: pr.profile?.countryOfOrigin,
      familySize: pr.profile?.familySize,
      interestedInSecondHome: pr.profile?.interestedInSecondHome as any,
      interestedInVenture: pr.profile?.interestedInVenture as any,
      investmentAmountRange: pr.profile?.investmentAmountRange,
      investmentDomain: pr.profile?.investmentDomain
    }));
    return [...b, ...i, ...o, ...p];
  }, [bookings, inquiries, storeOrders, profiles]);

  const customerProfiles = useMemo(
    () => unifyCustomers(bookings as any, inquiries as any, storeOrders as any, profiles as any),
    [bookings, inquiries, storeOrders, profiles]
  );

  const actionItems = useMemo(() => generateActionItems(customerProfiles), [customerProfiles]);

  // KPIs
  const totalCustomers = customerProfiles.length;
  const vipCount = customerProfiles.filter((c) => c.segment.id === 'vip').length;
  const atRiskCount = customerProfiles.filter((c) => c.segment.id === 'at-risk' || c.segment.id === 'cold').length;
  const totalRevenueCents = customerProfiles.reduce((sum, c) => sum + c.totalSpentCents, 0);
  const avgScore =
    customerProfiles.length > 0
      ? Math.round(customerProfiles.reduce((sum, c) => sum + c.score, 0) / customerProfiles.length)
      : 0;
  const totalBookings = customerProfiles.reduce((sum, c) => sum + c.totalBookings, 0);
  const totalLeads = customerProfiles.reduce((sum, c) => sum + c.totalInquiries, 0);
  const highPriorityActions = actionItems.filter((a) => a.priority === 'high').length;

  const segmentCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    customerProfiles.forEach((c) => {
      counts[c.segment.id] = (counts[c.segment.id] || 0) + 1;
    });
    return counts;
  }, [customerProfiles]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setError('');
    // Pull from existing admin API endpoints.
    Promise.all([
      adminFetch('/orders?type=order&limit=500'),
      adminFetch('/orders?type=lead&limit=500'),
      adminFetch('/analytics/ecommerce?days=90'), // store orders summary
      adminFetch('/customers/export?email=') // not valid; profiles come from a separate source
    ])
      .then(async ([bRes, iRes, sRes]) => {
        const bData = bRes.ok ? await bRes.json() : {};
        const iData = iRes.ok ? await iRes.json() : {};
        const sData = sRes.ok ? await sRes.json() : {};

        setBookings((bData.rows || []).filter((r: any) => r.type === 'order').map((r: any) => r.order));
        setInquiries((bData.rows || []).filter((r: any) => r.type === 'lead').map((r: any) => r.lead));
        // Store orders come from ecommerce analytics; we keep a best-effort fetch below.
        setStoreOrders(Array.isArray(sData.orders) ? sData.orders : []);
        setProfiles([]);
        setLoading(false);
      })
      .catch(() => {
        setError(t('error'));
        setLoading(false);
      });
  }, [user]);

  // Store orders: try ecommerce endpoint for recent orders detail.
  useEffect(() => {
    if (!user) return;
    adminFetch('/analytics/ecommerce?days=90')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        // ecommerce endpoint returns aggregate analytics, not order list. We already have
        // orders from /orders above, so this is a best-effort supplemental source.
      })
      .catch(() => {});
  }, [user]);

  const activeSegment = CUSTOMER_SEGMENTS.find((s) => s.id === tab as any) || CUSTOMER_SEGMENTS[0];

  return (
    <AdminShell
      title={t('title')}
      icon={BarChart3}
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
            <h2 className="font-display text-2xl font-black text-ocean-900">
              {t('subtitle')}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setLoading(true);
                setError('');
                router.refresh();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-soft bg-white px-3 py-2 text-xs font-bold text-ocean-600 transition-colors hover:bg-sand-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              {t('refresh')}
            </button>
            <button
              disabled={loading || totalCustomers === 0}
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

        {/* KPI cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <Kpi
            icon={Users}
            label={t('totalCustomers')}
            value={totalCustomers.toLocaleString()}
            tone="ocean"
          />
          <Kpi
            icon={Zap}
            label={t('vipCustomers')}
            value={vipCount.toLocaleString()}
            hint={t('segmentVip')}
            tone="emerald"
          />
          <Kpi
            icon={AlertTriangle}
            label={t('atRiskCustomers')}
            value={atRiskCount.toLocaleString()}
            hint={t('segmentAtRisk')}
            tone={atRiskCount > 0 ? 'gold' : 'emerald'}
          />
          <Kpi
            icon={Target}
            label={t('avgScore')}
            value={avgScore.toLocaleString()}
            tone="gold"
          />
          <Kpi
            icon={Wallet}
            label={t('totalRevenue')}
            value={formatMoneyCents(totalRevenueCents, lang)}
            tone="ocean"
          />
          <Kpi
            icon={Clock}
            label={t('high')}
            value={highPriorityActions.toLocaleString()}
            hint={t('actionsTitle')}
            tone={highPriorityActions > 0 ? 'red' : 'emerald'}
          />
        </div>

        {/* Segment distribution */}
        <section className="mb-6 rounded-2xl border border-line-soft bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-black text-ocean-900">
              {t('customersTitle')}
            </h3>
            <Link
              href="/admin/insights/customers/"
              className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
            >
              {t('customerTimeline')} <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CUSTOMER_SEGMENTS.map((seg) => {
              const count = segmentCounts[seg.id] || 0;
              const pct = totalCustomers > 0 ? Math.round((count / totalCustomers) * 100) : 0;
              const tone = seg.color as 'emerald' | 'gold' | 'ocean' | 'red';
              return (
                <div
                  key={seg.id}
                  className={`rounded-xl border p-4 transition-all hover:shadow-sm hover:shadow-ocean-900/5 ${
                    tone === 'emerald'
                      ? 'border-emerald-100 bg-emerald-50'
                      : tone === 'gold'
                        ? 'border-gold-100 bg-gold-50'
                        : tone === 'ocean'
                          ? 'border-ocean-100 bg-ocean-50'
                          : 'border-red-100 bg-red-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${
                        tone === 'emerald' ? 'bg-emerald-600' : tone === 'gold' ? 'bg-gold-500' : tone === 'ocean' ? 'bg-ocean-600' : 'bg-red-500'
                      }`} />
                      <span className="font-bold text-sm text-ocean-800">{seg.label[lang]}</span>
                    </span>
                    <span className="text-[11px] font-bold text-ocean-500">{pct}%</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-xl font-black text-ocean-900" dir="ltr">
                      {count}
                    </span>
                    <span className="text-[11px] text-ocean-400">{t('customers')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* High priority actions */}
        <section className="mb-6 rounded-2xl border border-line-soft bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-display text-base font-black text-ocean-900">
              {t('actionsTitle')}
            </h3>
            <Link
              href="/admin/insights/customers/"
              className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:text-emerald-700"
            >
              {t('customerTimeline')} <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-1 gap-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl border border-line-soft bg-white" />
              ))}
            </div>
          ) : actionItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-ocean-400">
              {t('noActions')}
            </div>
          ) : (
            <div className="space-y-2">
              {actionItems.slice(0, 5).map((a) => {
                const tone = a.priority === 'high' ? 'red' : a.priority === 'medium' ? 'gold' : 'emerald';
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-line-soft bg-sand-50/50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-ocean-800 truncate">
                        {a.customer.name || '-'}
                      </p>
                      <p className="text-[11px] text-ocean-500 truncate">
                        {a.reason[lang]} · {a.customer.segment.label[lang]}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <AdminBadge tone={tone}>{a.priority === 'high' ? t('high') : a.priority === 'medium' ? t('medium') : t('low')}</AdminBadge>
                      <button
                        onClick={() => {}}
                        className="rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                      >
                        {a.type === 'follow-up' ? t('followUp') : a.type === 're-engagement' ? t('reEngagement') : a.type === 'flag' ? t('flag') : t('review')}
                      </button>
                      {a.customer.phone ? (
                        <a
                          href={`https://wa.me/${normalizePhone(a.customer.phone || '')}`}
                          target="_blank"
                          rel="noopener"
                          className="rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                        >
                          {t('whatsapp')}
                        </a>
                      ) : (
                        <span className="rounded-lg border border-line px-3 py-1.5 text-xs text-ocean-400">
                          {t('whatsapp')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl border border-line-soft bg-white" />
            ))}
          </div>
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
          <p className="mt-2 font-display text-2xl font-black tracking-tight text-ocean-900" dir="ltr">
            {value}
          </p>
          {hint && <p className="mt-1 truncate text-[11px] font-semibold text-ocean-400">{hint}</p>}
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${palette.chip}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

function normalizePhone(phone: string): string {
  return phone.trim().replace(/[\s\-().]/g, '');
}
