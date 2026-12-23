'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users2, Search, MessageCircle, Mail, Download, Inbox } from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'العملاء',
    subtitle: 'كل عميل ومن تواصل معنا: طلباته وطلبات عروضه وإجمالي ما دفعه',
    search: 'بحث بالاسم أو البريد أو الجوال...',
    customer: 'العميل',
    email: 'البريد',
    phone: 'الجوال',
    orders: 'الطلبات',
    leads: 'طلبات العروض',
    spent: 'إجمالي المدفوع',
    lastSeen: 'آخر نشاط',
    contact: 'تواصل',
    export: 'تصدير CSV',
    loading: 'جاري التحميل...',
    noCustomers: 'لا يوجد عملاء بعد',
    history: 'السجل',
    exportData: 'تصدير البيانات (PDPA)',
    anonymize: 'إخفاء البيانات (PDPA)',
    anonymizeConfirm:
      'سيتم حذف البيانات الشخصية لهذا العميل نهائيًا مع الاحتفاظ بالسجلات المالية. متابعة؟',
    anonymizePrompt: 'اكتبوا البريد الإلكتروني للتأكيد',
    anonymizeDone: 'تم إخفاء البيانات',
    customerNote: 'ملاحظة العميل',
    blockCustomer: 'حظر العميل (يمنع الشراء)',
    blocked: 'محظور',
    save: 'حفظ',
    order: 'طلب',
    lead: 'عرض سعر',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    currency: 'ر.م'
  },
  en: {
    title: 'Customers',
    subtitle: 'Every customer who contacted us: orders, quote requests and total spend',
    search: 'Search by name, email or phone...',
    customer: 'Customer',
    email: 'Email',
    phone: 'Phone',
    orders: 'Orders',
    leads: 'Quote requests',
    spent: 'Total spent',
    lastSeen: 'Last activity',
    contact: 'Contact',
    export: 'Export CSV',
    loading: 'Loading...',
    noCustomers: 'No customers yet',
    history: 'History',
    exportData: 'Export data (PDPA)',
    anonymize: 'Anonymise (PDPA)',
    anonymizeConfirm:
      'The personal data of this customer will be permanently removed while the financial records stay. Continue?',
    anonymizePrompt: 'Type the email to confirm',
    anonymizeDone: 'Data anonymised',
    customerNote: 'Customer note',
    blockCustomer: 'Block customer (cannot buy)',
    blocked: 'Blocked',
    save: 'Save',
    order: 'Order',
    lead: 'Quote',
    error: 'An error occurred. Please try again.',
    currency: 'MYR'
  }
};

interface OrderRecord {
  ref: string;
  email?: string;
  phone?: string;
  amount?: number;
  currency?: string;
  at?: string;
  status?: string;
}

interface LeadRecord {
  name?: string;
  phone?: string;
  email?: string;
  dest?: string;
  at?: string;
}

interface CustomerEvent {
  kind: 'order' | 'lead';
  at: string;
  label: string;
}

interface CustomerFlag {
  email: string;
  notes?: string | null;
  blocked: number;
  updated_at?: string;
}

interface Customer {
  key: string;
  name: string;
  email: string;
  phone: string;
  orders: number;
  leads: number;
  spent: number;
  lastSeen: string;
  events: CustomerEvent[];
}

import { normalizePhone } from '@/lib/phone';

export default function AdminCustomers() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [flags, setFlags] = useState<Record<string, CustomerFlag>>({});
  const [noteDraft, setNoteDraft] = useState('');
  const [blockedDraft, setBlockedDraft] = useState(false);
  const [flagBusy, setFlagBusy] = useState(false);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  useEffect(() => {
    if (!user) return;
    adminFetch('/customer-flags')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const map: Record<string, CustomerFlag> = {};
        for (const flag of data.flags || []) {
          map[String(flag.email).toLowerCase()] = flag;
        }
        setFlags(map);
      })
      .catch(() => {});
  }, [user]);

  const toggleExpanded = (customer: Customer) => {
    const next = expanded === customer.key ? null : customer.key;
    setExpanded(next);
    if (next) {
      const flag = flags[(customer.email || '').toLowerCase()];
      setNoteDraft(flag?.notes || '');
      setBlockedDraft(Boolean(flag?.blocked));
    }
  };

  const saveFlag = async (email: string) => {
    if (!email || flagBusy) return;
    setFlagBusy(true);
    try {
      const res = await adminFetch('/customer-flags/' + encodeURIComponent(email), {
        method: 'PUT',
        body: JSON.stringify({ notes: noteDraft, blocked: blockedDraft })
      });
      if (!res.ok) {
        setError(t('error'));
        return;
      }
      setFlags((prev) => ({
        ...prev,
        [email.toLowerCase()]: {
          email,
          notes: noteDraft,
          blocked: blockedDraft ? 1 : 0,
          updated_at: new Date().toISOString()
        }
      }));
    } catch {
      setError(t('error'));
    } finally {
      setFlagBusy(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    adminFetch('/orders')
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;

        // One entry per order or lead, then merge entries that share an
        // email or a phone number (union-find), so the same person is
        // recognised whether they used their email or their phone.
        interface Entry extends Customer {
          entryEmail: string;
          entryPhone: string;
        }
        const entries: Entry[] = [];
        const push = (base: Entry) => {
          base.key = 'c' + entries.length;
          entries.push(base);
        };
        (data.orders || []).forEach((o: OrderRecord) => {
          push({
            key: '',
            name: '',
            email: o.email || '',
            phone: o.phone || '',
            orders: 1,
            leads: 0,
            spent: Number(o.amount) || 0,
            lastSeen: o.at || '',
            events: [
              {
                kind: 'order',
                at: o.at || '',
                label: `${o.ref} – ${((o.amount || 0) / 100).toLocaleString()} ${(o.currency || 'myr').toUpperCase()} (${o.status || 'paid'})`
              }
            ],
            entryEmail: (o.email || '').toLowerCase(),
            entryPhone: normalizePhone(o.phone || '')
          });
        });
        (data.leads || []).forEach((l: LeadRecord) => {
          push({
            key: '',
            name: l.name || '',
            email: l.email || '',
            phone: l.phone || '',
            orders: 0,
            leads: 1,
            spent: 0,
            lastSeen: l.at || '',
            events: [{ kind: 'lead', at: l.at || '', label: l.dest || '-' }],
            entryEmail: (l.email || '').toLowerCase(),
            entryPhone: normalizePhone(l.phone || '')
          });
        });

        const parent = entries.map((_, i) => i);
        const find = (i: number): number => {
          let idx = i;
          while (parent[idx] !== idx) {
            const parentIdx = parent[idx] as number;
            parent[idx] = parent[parentIdx] as number;
            idx = parentIdx;
          }
          return idx;
        };
        const union = (a: number, b: number) => {
          const ra = find(a);
          const rb = find(b);
          if (ra !== rb) parent[rb] = ra;
        };
        const idMap = new Map<string, number>();
        entries.forEach((e, idx) => {
          [e.entryEmail ? 'e:' + e.entryEmail : '', e.entryPhone ? 'p:' + e.entryPhone : '']
            .filter(Boolean)
            .forEach((id) => {
              if (idMap.has(id)) union(idMap.get(id) as number, idx);
              else idMap.set(id, idx);
            });
        });

        const groups = new Map<number, Customer>();
        entries.forEach((e, idx) => {
          const root = find(idx);
          const g = groups.get(root) || {
            key: String(root),
            name: '',
            email: '',
            phone: '',
            orders: 0,
            leads: 0,
            spent: 0,
            lastSeen: '',
            events: []
          };
          g.name = g.name || e.name;
          g.email = g.email || e.email;
          g.phone = g.phone || e.phone;
          g.orders += e.orders;
          g.leads += e.leads;
          g.spent += e.spent;
          if (e.lastSeen > g.lastSeen) g.lastSeen = e.lastSeen;
          g.events.push(...e.events);
          groups.set(root, g);
        });

        const list = Array.from(groups.values()).map((g) => ({
          ...g,
          events: g.events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
        }));
        list.sort(
          (a, b) =>
            b.spent - a.spent || new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
        );
        setCustomers(list);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => [c.name, c.email, c.phone].join(' ').toLowerCase().includes(q));
  }, [customers, search]);

  const exportCsv = () => {
    const esc = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [
      [
        'customer',
        'email',
        'phone',
        'orders',
        'lead_requests',
        'total_spent_cents',
        'last_activity'
      ]
    ];
    filtered.forEach((c) =>
      rows.push([
        c.name,
        c.email,
        c.phone,
        String(c.orders),
        String(c.leads),
        String(c.spent),
        c.lastSeen
      ])
    );
    const BOM = String.fromCharCode(0xfeff);
    const NEWLINE = String.fromCharCode(13, 10);
    const csv = BOM + rows.map((r) => r.map(esc).join(',')).join(NEWLINE);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'northstar-customers-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  const exportCustomer = async (email: string) => {
    if (!email) return;
    setError('');
    try {
      const res = await adminFetch('/customers/export?email=' + encodeURIComponent(email));
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      const blob = new Blob([JSON.stringify(data.export, null, 2)], {
        type: 'application/json'
      });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'customer-' + email.replace(/[^a-z0-9]/gi, '-') + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    } catch {
      setError(t('error'));
    }
  };

  const anonymizeCustomer = async (email: string) => {
    if (!email) return;
    if (!confirm(t('anonymizeConfirm'))) return;
    const typed = window.prompt(t('anonymizePrompt'));
    if (typed == null) return;
    setError('');
    try {
      const res = await adminFetch('/customers/anonymize', {
        method: 'POST',
        body: JSON.stringify({ email, confirmEmail: typed.trim().toLowerCase() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      window.alert(t('anonymizeDone') + ': ' + data.scrubbed);
      window.location.reload();
    } catch {
      setError(t('error'));
    }
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  return (
    <AdminShell
      title={t('title')}
      icon={Users2}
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
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> {t('export')}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold"
          >
            {error}
          </div>
        )}

        <div className="mb-6 relative">
          <Search
            className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ocean-400"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder={t('search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-emerald-200 bg-white ps-10 pe-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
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
                    {t('orders')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('leads')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('spent')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('lastSeen')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('contact')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={'skeleton-' + i}>
                      <td colSpan={8} className="px-4 py-3">
                        <div className="h-4 w-full animate-pulse rounded bg-sand-200" />
                      </td>
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-ocean-400">
                      <Inbox className="mx-auto mb-2 h-8 w-8" aria-hidden="true" />
                      {t('noCustomers')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                    <Fragment key={c.key}>
                      <tr
                        onClick={() => toggleExpanded(c)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleExpanded(c);
                          }
                        }}
                        tabIndex={0}
                        aria-expanded={expanded === c.key}
                        className="hover:bg-emerald-50 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
                      >
                        <td className="px-4 py-3 font-bold text-ocean-800">{c.name || '-'}</td>
                        <td className="px-4 py-3 text-ocean-700" dir="ltr">
                          {c.email ? (
                            <a
                              href={'mailto:' + c.email}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline"
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              {c.email}
                            </a>
                          ) : (
                            '-'
                          )}
                          {flags[(c.email || '').toLowerCase()]?.blocked ? (
                            <span className="ms-2">
                              <AdminBadge tone="red">{t('blocked')}</AdminBadge>
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-ocean-600" dir="ltr">
                          {c.phone || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <AdminBadge tone="emerald">{c.orders}</AdminBadge>
                        </td>
                        <td className="px-4 py-3">
                          <AdminBadge tone="gold">{c.leads}</AdminBadge>
                        </td>
                        <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                          {(c.spent / 100).toLocaleString()} {t('currency')}
                        </td>
                        <td className="px-4 py-3 text-ocean-500" dir="ltr">
                          {c.lastSeen
                            ? new Date(c.lastSeen).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')
                            : '-'}
                        </td>
                        <td className="px-4 py-3">
                          {c.phone ? (
                            <a
                              href={'https://wa.me/' + normalizePhone(c.phone)}
                              target="_blank"
                              rel="noopener"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> WhatsApp
                            </a>
                          ) : (
                            <span className="text-xs text-ocean-400">-</span>
                          )}
                        </td>
                      </tr>
                      {expanded === c.key && (
                        <tr className="bg-sand-50">
                          <td colSpan={8} className="px-6 py-4">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold text-ocean-400">{t('history')}</p>
                              {user?.role === 'super_admin' && c.email && (
                                <div className="flex items-center gap-3">
                                  <button
                                    onClick={() => exportCustomer(c.email)}
                                    className="text-xs font-bold text-emerald-700 underline-offset-2 hover:underline"
                                  >
                                    {t('exportData')}
                                  </button>
                                  <button
                                    onClick={() => anonymizeCustomer(c.email)}
                                    className="text-xs font-bold text-red-600 underline-offset-2 hover:underline"
                                  >
                                    {t('anonymize')}
                                  </button>
                                </div>
                              )}
                            </div>
                            <ul className="space-y-1.5">
                              {c.events.map((ev, i) => (
                                <li
                                  key={i}
                                  className="flex flex-wrap items-center gap-2 text-xs text-ocean-600"
                                >
                                  <AdminBadge tone={ev.kind === 'order' ? 'emerald' : 'gold'}>
                                    {ev.kind === 'order' ? t('order') : t('lead')}
                                  </AdminBadge>
                                  <span dir="ltr">{ev.label}</span>
                                  <span className="text-ocean-400" dir="ltr">
                                    {ev.at
                                      ? new Date(ev.at).toLocaleString(
                                          lang === 'ar' ? 'ar-SA' : 'en-US'
                                        )
                                      : ''}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            {c.email && (
                              <div className="mt-4 rounded-xl border border-emerald-100 bg-white p-3">
                                <label
                                  className="mb-1 block text-xs font-bold text-ocean-400"
                                  htmlFor={'note-' + c.key}
                                >
                                  {t('customerNote')}
                                </label>
                                <textarea
                                  id={'note-' + c.key}
                                  value={noteDraft}
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  rows={2}
                                  className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
                                />
                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                  <label className="flex items-center gap-2 text-xs font-bold text-red-600">
                                    <input
                                      type="checkbox"
                                      checked={blockedDraft}
                                      onChange={(e) => setBlockedDraft(e.target.checked)}
                                      className="h-4 w-4 accent-red-600"
                                    />
                                    {t('blockCustomer')}
                                  </label>
                                  <button
                                    onClick={() => saveFlag(c.email)}
                                    disabled={flagBusy}
                                    className="rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                                  >
                                    {t('save')}
                                  </button>
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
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
