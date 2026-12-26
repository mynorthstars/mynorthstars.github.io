'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Users2, Mail, MessageCircle, Download, Clock } from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';
import {
  CUSTOMER_SEGMENTS,
  formatDate,
  formatMoneyCents,
  generateActionItems,
  INSIGHT_TR,
  type BookingEvent,
  type CustomerEvent,
  type InquiryEvent,
  type ProfileEvent,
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

export default function AdminInsightsCustomers() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const t = (key: keyof typeof INSIGHT_TR.ar) => INSIGHT_TR[lang][key];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<'all' | string>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [bookings, setBookings] = useState<RawBooking[]>([]);
  const [inquiries, setInquiries] = useState<RawInquiry[]>([]);
  const [profiles, setProfiles] = useState<RawProfile[]>([]);

  const unified = useMemo(() => {
    const b: BookingEvent[] = bookings.map((b) => ({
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
    const i: InquiryEvent[] = inquiries.map((inq) => ({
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
    const p: ProfileEvent[] = profiles.map((pr) => ({
      kind: 'profile',
      at: pr.updated_at || '',
      countryOfOrigin: pr.profile?.countryOfOrigin,
      familySize: pr.profile?.familySize,
      interestedInSecondHome: pr.profile?.interestedInSecondHome as 'yes' | 'no' | undefined,
      interestedInVenture: pr.profile?.interestedInVenture as 'yes' | 'no' | undefined,
      investmentAmountRange: pr.profile?.investmentAmountRange,
      investmentDomain: pr.profile?.investmentDomain
    }));
    return unifyCustomers(b, i, [], p);
  }, [bookings, inquiries, profiles]);

  const actionItems = useMemo(() => generateActionItems(unified), [unified]);
  const actionByCustomer = useMemo(() => {
    const map = new Map<string, (typeof actionItems)[number][]>();
    actionItems.forEach((a) => {
      const arr = map.get(a.customer.key) || [];
      arr.push(a);
      map.set(a.customer.key, arr);
    });
    return map;
  }, [actionItems]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return unified.filter((c) => {
      const matchSearch = !q || [c.name, c.email, c.phone].join(' ').toLowerCase().includes(q);
      const matchSegment = segmentFilter === 'all' || c.segment.id === segmentFilter;
      return matchSearch && matchSegment;
    });
  }, [unified, search, segmentFilter]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    setError('');
    Promise.all([
      adminFetch('/orders?type=order&limit=500'),
      adminFetch('/orders?type=lead&limit=500')
    ])
      .then(async ([bRes, iRes]) => {
        const bData = bRes.ok ? await bRes.json() : {};
        const iData = iRes.ok ? await iRes.json() : {};
        const bRows = (Array.isArray(bData.rows) ? bData.rows : []) as Array<{
          type?: string;
          order?: RawBooking;
        }>;
        const iRows = (Array.isArray(iData.rows) ? iData.rows : []) as Array<{
          type?: string;
          lead?: RawInquiry;
        }>;
        setBookings(
          bRows.filter((r) => r.type === 'order' && r.order).map((r) => r.order as RawBooking)
        );
        setInquiries(
          iRows.filter((r) => r.type === 'lead' && r.lead).map((r) => r.lead as RawInquiry)
        );
        // Profiles: best-effort from a customer profile endpoint if available.
        try {
          const pRes = await adminFetch('/customers/profiles?limit=500');
          if (pRes.ok) {
            const pData = await pRes.json();
            setProfiles(Array.isArray(pData.profiles) ? pData.profiles : []);
          }
        } catch {
          /* profiles optional */
        }
        setLoading(false);
      })
      .catch(() => {
        setError(t('error'));
        setLoading(false);
      });
  }, [user]);

  const saveCustomerNote = async (email: string) => {
    if (!email || savingNote) return;
    setSavingNote(true);
    try {
      const res = await adminFetch('/customer-flags/' + encodeURIComponent(email), {
        method: 'PUT',
        body: JSON.stringify({ notes: noteDraft })
      });
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      setExpanded(null);
      setNoteDraft('');
    } catch {
      setError(t('error'));
    } finally {
      setSavingNote(false);
    }
  };

  const waLink = (phone?: string) => {
    if (!phone) return '';
    const normalized = phone.trim().replace(/[\s\-().]/g, '');
    return 'https://wa.me/' + normalized;
  };

  const eventLabel = (e: CustomerEvent): string => {
    switch (e.kind) {
      case 'booking':
        return t('eventBooking');
      case 'inquiry':
        return t('eventInquiry');
      case 'order':
        return t('eventOrder');
      case 'profile':
        return t('eventProfile');
    }
  };

  const eventTone = (e: CustomerEvent): 'emerald' | 'gold' | 'ocean' | 'red' => {
    switch (e.kind) {
      case 'booking':
        return 'emerald';
      case 'inquiry':
        return 'gold';
      case 'order':
        return 'ocean';
      case 'profile':
        return 'ocean';
    }
  };

  return (
    <AdminShell
      title={t('customersTitle')}
      icon={Users2}
      lang={lang}
      onLangChange={setLang}
      onLogout={() => {
        adminLogout();
        router.replace('/admin/login/');
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-ocean-900 mb-1">
              {t('customersTitle')}
            </h2>
            <p className="text-sm text-ocean-500">{t('customersSub')}</p>
          </div>
          <button
            disabled={loading || filtered.length === 0}
            onClick={() => {}}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-50 ${
              loading || filtered.length === 0
                ? 'border-line-soft text-ocean-400'
                : 'border-emerald-600 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {t('export')}
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ocean-400"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder={t('search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-line bg-white ps-10 pe-4 py-3 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="flex gap-1">
            <button
              onClick={() => setSegmentFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                segmentFilter === 'all'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-ocean-600 border-line hover:bg-emerald-50'
              }`}
            >
              {t('allOrders')}
            </button>
            {CUSTOMER_SEGMENTS.map((seg) => (
              <button
                key={seg.id}
                onClick={() => setSegmentFilter(seg.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  segmentFilter === seg.id
                    ? `bg-${seg.color}-600 text-white border-${seg.color}-600`
                    : 'bg-white text-ocean-600 border-line hover:bg-emerald-50'
                }`}
              >
                {seg.label[lang]}
              </button>
            ))}
          </div>
          {(search || segmentFilter !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setSegmentFilter('all');
              }}
              className="text-xs font-bold text-red-600 hover:underline whitespace-nowrap"
            >
              {t('clearFilters')}
            </button>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl shadow-sm border border-line-soft p-10 text-center text-ocean-400">
            {t('loading')}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-line-soft p-12 text-center text-ocean-400">
            {t('noCustomers')}
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-line-soft overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sand-100 text-ocean-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('customer')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('email')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('phone')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      {t('segmentBadge')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      {t('score')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      {t('frequency')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      {t('monetary')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('recency')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {filtered.map((c) => {
                    const seg = c.segment;
                    const pending = actionByCustomer.get(c.key) || [];
                    const highPending = pending.some((a) => a.priority === 'high');
                    return (
                      <>
                        <tr
                          key={c.key}
                          onClick={() => setExpanded(expanded === c.key ? null : c.key)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setExpanded(expanded === c.key ? null : c.key);
                            }
                          }}
                          tabIndex={0}
                          aria-expanded={expanded === c.key}
                          className={`hover:bg-emerald-50 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 ${highPending ? 'bg-red-10/50' : ''}`}
                        >
                          <td className="px-4 py-3 font-bold text-ocean-800">
                            {c.name}
                            {c.name === '-' ? (
                              <span className="text-xs text-ocean-400"> –</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-ocean-700" dir="ltr">
                            {c.email ? (
                              <a
                                href={`mailto:${c.email}`}
                                className="text-emerald-700 hover:underline"
                              >
                                {c.email}
                              </a>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="px-4 py-3 text-ocean-600" dir="ltr">
                            {c.phone || '-'}
                          </td>
                          <td className="px-4 py-3">
                            <AdminBadge tone={seg.color as 'emerald' | 'gold' | 'ocean' | 'red'}>
                              {seg.label[lang]}
                            </AdminBadge>
                          </td>
                          <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                            {c.score}
                          </td>
                          <td className="px-4 py-3" dir="ltr">
                            {c.frequency}
                          </td>
                          <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                            {formatMoneyCents(c.monetaryCents, lang)}
                          </td>
                          <td className="px-4 py-3 text-ocean-500" dir="ltr">
                            {c.recencyDays === 0
                              ? t('recency')
                              : c.recencyDays + ' ' + (lang === 'ar' ? 'يوم' : 'days')}
                            <br />
                            <span className="text-[10px] text-ocean-400">
                              {formatDate(c.lastSeen, lang)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              {c.phone ? (
                                <a
                                  href={waLink(c.phone)}
                                  target="_blank"
                                  rel="noopener"
                                  className="rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  {t('whatsapp')}
                                </a>
                              ) : (
                                <span className="rounded-lg border border-line px-3 py-1.5 text-xs text-ocean-400">
                                  {t('whatsapp')}
                                </span>
                              )}
                              {c.email ? (
                                <a
                                  href={`mailto:${c.email}`}
                                  className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50"
                                >
                                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                                  {t('email')}
                                </a>
                              ) : null}
                              <button
                                onClick={() => setExpanded(expanded === c.key ? null : c.key)}
                                className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50"
                              >
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                {t('customerTimeline')}
                              </button>
                              {pending.length > 0 && (
                                <span className="h-5 w-5 shrink-0 rounded-full bg-red-100 flex items-center justify-center">
                                  <span className="text-[10px] font-bold text-red-700">
                                    {pending.length}
                                  </span>
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                        {expanded === c.key && (
                          <tr className="bg-sand-50">
                            <td colSpan={9} className="px-6 py-4">
                              <div className="mb-4 border-b border-line-soft pb-2 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-xs font-bold text-ocean-400">
                                    {t('customerTimeline')}
                                  </p>
                                  <span className="text-sm font-bold text-ocean-800">{c.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  {c.email && (
                                    <button
                                      onClick={() => {}}
                                      className="text-xs font-bold text-emerald-700 underline-offset-2 hover:underline"
                                    >
                                      {t('exportData')}
                                    </button>
                                  )}
                                  <button
                                    onClick={() => {}}
                                    className="text-xs font-bold text-red-600 underline-offset-2 hover:underline"
                                  >
                                    {t('anonymize')}
                                  </button>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
                                <StatMini
                                  label={t('totalBookings')}
                                  value={c.totalBookings}
                                  icon="booking"
                                />
                                <StatMini
                                  label={t('totalLeads')}
                                  value={c.totalInquiries}
                                  icon="inquiry"
                                />
                                <StatMini label={t('frequency')} value={c.frequency} icon="clock" />
                                <StatMini
                                  label={t('monetary')}
                                  value={formatMoneyCents(c.totalSpentCents, lang)}
                                  icon="wallet"
                                />
                              </div>
                              <div className="space-y-2">
                                {c.events.length === 0 ? (
                                  <p className="text-xs text-ocean-400 text-center py-4">
                                    {t('noData')}
                                  </p>
                                ) : (
                                  <ul className="space-y-1.5">
                                    {c.events.slice(0, 10).map((e, i) => (
                                      <li
                                        key={i}
                                        className="flex items-start gap-2 text-xs text-ocean-600"
                                      >
                                        <span className="shrink-0 mt-0.5">
                                          <AdminBadge tone={eventTone(e)}>
                                            {eventLabel(e)}
                                          </AdminBadge>
                                        </span>
                                        <div className="min-w-0 flex-1">
                                          <p className="text-sm font-bold text-ocean-800 truncate">
                                            {e.kind === 'booking'
                                              ? e.packageLabel || e.ref
                                              : e.kind === 'inquiry'
                                                ? e.dest || e.ref || '-'
                                                : e.kind === 'order'
                                                  ? e.ref || '-'
                                                  : '-'}
                                          </p>
                                          <p
                                            className="text-[11px] text-ocean-400 truncate"
                                            dir="ltr"
                                          >
                                            {formatDate(e.at, lang)}
                                            {e.kind === 'booking' && e.travelDate
                                              ? ` · ${t('travelDate')}: ${e.travelDate}`
                                              : ''}
                                            {e.kind === 'booking' && e.amount
                                              ? ` · ${formatMoneyCents(e.amount, lang)}`
                                              : ''}
                                          </p>
                                        </div>
                                      </li>
                                    ))}
                                    {c.events.length > 10 && (
                                      <p className="text-xs text-ocean-400 text-center py-2">
                                        +{c.events.length - 10}{' '}
                                        {lang === 'ar' ? 'أحداث إضافية' : 'more events'}
                                      </p>
                                    )}
                                  </ul>
                                )}
                              </div>
                              {c.email && (
                                <div className="mt-4 rounded-xl border border-line-soft bg-white p-3">
                                  <label className="mb-1 block text-xs font-bold text-ocean-400">
                                    {t('addNote')}
                                  </label>
                                  <textarea
                                    value={noteDraft}
                                    onChange={(e) => setNoteDraft(e.target.value)}
                                    rows={2}
                                    className="w-full rounded-lg border border-line px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                                  />
                                  <button
                                    onClick={() => saveCustomerNote(c.email)}
                                    disabled={savingNote}
                                    className="mt-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                                  >
                                    {savingNote ? 'جاري الحفظ...' : t('save')}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Suggested actions panel */}
        <div className="mt-8 rounded-2xl border border-line-soft bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-ocean-700">{t('actionsTitle')}</h3>
            <span className="text-xs font-bold text-ocean-400">
              {actionItems.length} {lang === 'ar' ? 'إجراء مقترح' : 'suggested actions'}
            </span>
          </div>
          {actionItems.length === 0 ? (
            <p className="text-sm text-ocean-400 text-center py-8">{t('noActions')}</p>
          ) : (
            <div className="space-y-2">
              {actionItems.slice(0, 10).map((a) => {
                const tone =
                  a.priority === 'high' ? 'red' : a.priority === 'medium' ? 'gold' : 'emerald';
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-line-soft bg-sand-50/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className={`text-xs font-bold ${tone === 'red' ? 'text-red-700' : tone === 'gold' ? 'text-gold-700' : 'text-emerald-700'}`}
                        >
                          {a.type === 'follow-up'
                            ? t('followUp')
                            : a.type === 're-engagement'
                              ? t('reEngagement')
                              : a.type === 'flag'
                                ? t('flag')
                                : t('review')}
                        </span>
                        <AdminBadge tone={tone}>
                          {a.priority === 'high'
                            ? t('high')
                            : a.priority === 'medium'
                              ? t('medium')
                              : t('low')}
                        </AdminBadge>
                      </div>
                      <p className="text-sm font-bold text-ocean-800 truncate">
                        {a.customer.name || '-'}
                      </p>
                      <p className="text-[11px] text-ocean-500 truncate">{a.reason[lang]}</p>
                      <p className="text-[11px] text-ocean-400 truncate">
                        {a.suggestedAction[lang]}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {a.customer.phone ? (
                        <a
                          href={waLink(a.customer.phone)}
                          target="_blank"
                          rel="noopener"
                          className="rounded-lg border border-emerald-600 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                        >
                          {t('whatsapp')}
                        </a>
                      ) : null}
                      {a.customer.email ? (
                        <a
                          href={`mailto:${a.customer.email}`}
                          className="rounded-lg border border-line px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50"
                        >
                          {t('email')}
                        </a>
                      ) : null}
                    </div>
                  </div>
                );
              })}
              {actionItems.length > 10 && (
                <p className="text-xs text-ocean-400 text-center py-2">
                  +{actionItems.length - 10} {lang === 'ar' ? 'إجراء إضافي' : 'more actions'}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

function StatMini({ label, value }: { label: string; value: string | number; icon: string }) {
  return (
    <div className="rounded-xl border border-line-soft bg-white p-3">
      <p className="text-[10px] font-bold text-ocean-400 uppercase">{label}</p>
      <p className="mt-1 font-display font-black text-sm text-ocean-900" dir="ltr">
        {value}
      </p>
    </div>
  );
}
