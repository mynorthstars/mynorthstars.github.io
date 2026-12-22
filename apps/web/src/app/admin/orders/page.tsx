'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Inbox,
  Mail,
  MessageCircle,
  RotateCcw,
  Save,
  Search,
  ShoppingCart,
  X
} from 'lucide-react';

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
    title: 'إدارة الطلبات',
    subtitle: 'عرض وتتبع جميع الحجوزات المدفوعة وطلبات العروض',
    paidOrders: 'الحجوزات المدفوعة',
    quoteRequests: 'طلبات العروض المجانية',
    allOrders: 'الجميع',
    ref: 'رقم المرجع',
    name: 'الاسم',
    amount: 'المبلغ',
    email: 'البريد الإلكتروني',
    phone: 'الجوال',
    date: 'التاريخ',
    type: 'النوع',
    order: 'طلب',
    lead: 'عرض سعر',
    paid: 'مدفوع',
    fulfilled: 'مكتمل',
    cancelled: 'ملغي',
    refunded: 'مسترجع',
    status: 'الحالة',
    search: 'البحث حسب المرجع أو البريد...',
    from: 'من تاريخ',
    to: 'إلى تاريخ',
    clearFilters: 'مسح الفلاتر',
    export: 'تصدير CSV',
    loading: 'جاري التحميل...',
    noData: 'لا توجد بيانات',
    currency: 'ر.م',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    details: 'تفاصيل الطلب',
    customer: 'العميل',
    packageId: 'الباقة',
    travelDate: 'تاريخ السفر',
    paymentMode: 'نوع الدفع',
    sessionId: 'معرّف جلسة الدفع',
    notes: 'ملاحظات داخلية',
    notesPlaceholder: 'ملاحظة تظهر لفريق الإدارة فقط...',
    save: 'حفظ',
    saving: 'جاري الحفظ...',
    saved: 'تم الحفظ',
    updatedAt: 'آخر تحديث',
    updatedBy: 'بواسطة',
    close: 'إغلاق',
    page: 'صفحة',
    of: 'من',
    prev: 'السابق',
    next: 'التالي',
    view: 'عرض',
    total: 'الإجمالي',
    select: 'تحديد',
    selectAll: 'تحديد الكل',
    selected: 'محدد',
    apply: 'تطبيق',
    clearSelection: 'مسح التحديد',
    bulkStatus: 'تغيير حالة المحدد',
    whatsapp: 'واتساب',
    addons: 'الإضافات',
    resendReceipt: 'إرسال الإيصال',
    sendingReceipt: 'جاري الإرسال...',
    receiptSent: 'تم إرسال الإيصال إلى العميل',
    receiptFailed: 'تعذّر إرسال الإيصال',
    receiptNoEmail: 'لا يوجد بريد إلكتروني لهذا الطلب',
    exportSelected: 'تصدير المحدد',
    waMessage: 'رسالة تأكيد الحجز',
    refundStripe: 'استرداد عبر Stripe',
    refunding: 'جاري الاسترداد...',
    refundConfirm: 'سيتم استرداد المبلغ المدفوع لهذا الطلب عبر Stripe. لا يمكن التراجع. متابعة؟',
    refundDone: 'تم الاسترداد',
    refundFailed: 'تعذّر الاسترداد',
    refundId: 'معرّف الاسترداد'
  },
  en: {
    title: 'Order Management',
    subtitle: 'View and track all paid bookings and quote requests',
    paidOrders: 'Paid Orders',
    quoteRequests: 'Quote Requests',
    allOrders: 'All',
    ref: 'Reference',
    name: 'Name',
    amount: 'Amount',
    email: 'Email',
    phone: 'Phone',
    date: 'Date',
    type: 'Type',
    order: 'Order',
    lead: 'Quote',
    paid: 'Paid',
    fulfilled: 'Fulfilled',
    cancelled: 'Cancelled',
    refunded: 'Refunded',
    status: 'Status',
    search: 'Search by reference or email...',
    from: 'From date',
    to: 'To date',
    clearFilters: 'Clear filters',
    export: 'Export CSV',
    loading: 'Loading...',
    noData: 'No data',
    currency: 'MYR',
    error: 'An error occurred. Please try again.',
    details: 'Order Details',
    customer: 'Customer',
    packageId: 'Package',
    travelDate: 'Travel date',
    paymentMode: 'Payment mode',
    sessionId: 'Stripe Session ID',
    notes: 'Internal notes',
    notesPlaceholder: 'A note only the admin team can see...',
    save: 'Save',
    saving: 'Saving...',
    saved: 'Saved',
    updatedAt: 'Last update',
    updatedBy: 'By',
    close: 'Close',
    page: 'Page',
    of: 'of',
    prev: 'Previous',
    next: 'Next',
    view: 'View',
    total: 'Total',
    select: 'Select',
    selectAll: 'Select all',
    selected: 'selected',
    apply: 'Apply',
    clearSelection: 'Clear selection',
    bulkStatus: 'Set status for selected',
    whatsapp: 'WhatsApp',
    addons: 'Add-ons',
    resendReceipt: 'Send receipt',
    sendingReceipt: 'Sending...',
    receiptSent: 'Receipt sent to the customer',
    receiptFailed: 'Could not send the receipt',
    receiptNoEmail: 'This order has no email address',
    exportSelected: 'Export selected',
    waMessage: 'Booking confirmation message',
    refundStripe: 'Refund via Stripe',
    refunding: 'Refunding...',
    refundConfirm:
      'The paid amount for this order will be refunded via Stripe. This cannot be undone. Continue?',
    refundDone: 'Refund issued',
    refundFailed: 'Refund failed',
    refundId: 'Refund ID'
  }
};

const PAGE_SIZE = 20;

interface OrderRecord {
  ref: string;
  email?: string;
  amount?: number;
  total?: number;
  currency?: string;
  at?: string;
  status?: string;
  notes?: string;
  sessionId?: string;
  updated_at?: string;
  updated_by?: string;
  customerName?: string;
  phone?: string;
  packageId?: string;
  mode?: string;
  travelDate?: string;
  addons?: string[];
  refund_id?: string;
  refund_amount?: number;
  refunded_at?: string;
}

interface LeadRecord {
  name?: string;
  phone?: string;
  email?: string;
  dest?: string;
  notes?: string;
  marketing?: boolean;
  at?: string;
}

interface Row {
  key: string;
  type: 'order' | 'lead';
  ref: string;
  at: string;
  order?: OrderRecord;
  lead?: LeadRecord;
}

const STATUS_TONES: Record<string, 'emerald' | 'gold' | 'ocean' | 'red'> = {
  paid: 'emerald',
  fulfilled: 'ocean',
  cancelled: 'red',
  refunded: 'gold'
};

export default function AdminOrders() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'order' | 'lead'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [draftStatus, setDraftStatus] = useState('paid');
  const [draftNotes, setDraftNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [sortKey, setSortKey] = useState<'date' | 'amount' | 'status' | 'type'>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedRefs, setSelectedRefs] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState('fulfilled');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [receiptFlash, setReceiptFlash] = useState('');
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundFlash, setRefundFlash] = useState('');
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const canEdit = user?.role === 'super_admin' || user?.role === 'admin';
  const canRefund = user?.role === 'super_admin';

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
        const combined: Row[] = [
          ...(data.orders || []).map((o: OrderRecord) => ({
            key: 'o:' + o.ref + ':' + o.at,
            type: 'order' as const,
            ref: o.ref,
            at: o.at || '',
            order: o
          })),
          ...(data.leads || []).map((l: LeadRecord, i: number) => ({
            key: 'l:' + i + ':' + l.at,
            type: 'lead' as const,
            ref: l.name || l.email || 'lead',
            at: l.at || '',
            lead: l
          }))
        ];
        combined.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
        setRows(combined);
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const from = fromDate ? new Date(fromDate).getTime() : null;
    const to = toDate ? new Date(toDate + 'T23:59:59').getTime() : null;
    return rows.filter((r) => {
      const at = r.at ? new Date(r.at).getTime() : 0;
      if (from !== null && at < from) return false;
      if (to !== null && at > to) return false;
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (!q) return true;
      const haystack = [
        r.ref,
        r.order?.email,
        r.order?.phone,
        r.lead?.email,
        r.lead?.phone,
        r.lead?.name
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, typeFilter, fromDate, toDate]);

  const sorted = useMemo(() => {
    const value = (r: Row) => {
      if (sortKey === 'amount') return r.order?.amount ?? 0;
      if (sortKey === 'status') return r.order?.status || (r.type === 'lead' ? 'new' : 'paid');
      if (sortKey === 'type') return r.type;
      return r.at ? new Date(r.at).getTime() : 0;
    };
    return [...filtered].sort((a, b) => {
      const av = value(a);
      const bv = value(b);
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const toggleSort = (key: 'date' | 'amount' | 'status' | 'type') => {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const pageOrderRefs = pageRows
    .filter((r) => r.type === 'order' && r.order)
    .map((r) => (r.order as OrderRecord).ref);
  const allPageSelected =
    pageOrderRefs.length > 0 && pageOrderRefs.every((ref) => selectedRefs.has(ref));

  const toggleSelect = (ref: string) => {
    const next = new Set(selectedRefs);
    if (next.has(ref)) next.delete(ref);
    else next.add(ref);
    setSelectedRefs(next);
  };

  const toggleSelectAll = () => {
    const next = new Set(selectedRefs);
    if (allPageSelected) pageOrderRefs.forEach((ref) => next.delete(ref));
    else pageOrderRefs.forEach((ref) => next.add(ref));
    setSelectedRefs(next);
  };

  const applyBulkStatus = async () => {
    if (!selectedRefs.size) return;
    setBulkBusy(true);
    setError('');
    const refs = Array.from(selectedRefs);
    const results = await Promise.all(
      refs.map((ref) =>
        adminFetch('/orders/' + encodeURIComponent(ref) + '/status', {
          method: 'PUT',
          body: JSON.stringify({ status: bulkStatus })
        }).then((res) => res.ok)
      )
    );
    if (results.some((ok) => !ok)) setError(t('error'));
    setRows((prev) =>
      prev.map((r) =>
        r.type === 'order' && r.order && selectedRefs.has(r.order.ref)
          ? { ...r, order: { ...r.order, status: bulkStatus } }
          : r
      )
    );
    setSelectedRefs(new Set());
    setBulkBusy(false);
  };

  const sortProps = (key: 'date' | 'amount' | 'status' | 'type') => ({
    active: sortKey === key,
    dir: sortDir,
    onClick: () => toggleSort(key)
  });

  const openOrder = (o: OrderRecord) => {
    setSelected(o);
    setDraftStatus(o.status || 'paid');
    setDraftNotes(o.notes || '');
    setSavedFlash(false);
    setReceiptFlash('');
    setRefundFlash('');
  };

  // Focus trap for the order dialog: focus moves into the dialog on open,
  // Tab cycles inside it, Escape closes it and focus returns to the trigger.
  useEffect(() => {
    if (!selected) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelected(null);
        return;
      }
      if (e.key !== 'Tab' || !dialog) return;
      const focusables = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [selected]);

  const saveOrder = async () => {
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/orders/' + encodeURIComponent(selected.ref) + '/status', {
        method: 'PUT',
        body: JSON.stringify({ status: draftStatus, notes: draftNotes })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setSelected(data.order);
      setRows((prev) =>
        prev.map((r) =>
          r.type === 'order' && r.order?.ref === data.order.ref ? { ...r, order: data.order } : r
        )
      );
      setSavedFlash(true);
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const resendReceipt = async () => {
    if (!selected) return;
    if (!selected.email) {
      setReceiptFlash(t('receiptNoEmail'));
      return;
    }
    setReceiptBusy(true);
    setReceiptFlash('');
    try {
      const res = await adminFetch('/orders/' + encodeURIComponent(selected.ref) + '/receipt', {
        method: 'POST'
      });
      const data = await res.json().catch(() => ({}));
      setReceiptFlash(res.ok ? t('receiptSent') : data.error || t('receiptFailed'));
    } catch {
      setReceiptFlash(t('receiptFailed'));
    } finally {
      setReceiptBusy(false);
    }
  };

  const issueRefund = async () => {
    if (!selected) return;
    if (!confirm(t('refundConfirm'))) return;
    setRefundBusy(true);
    setRefundFlash('');
    try {
      const res = await adminFetch('/orders/' + encodeURIComponent(selected.ref) + '/refund', {
        method: 'POST'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRefundFlash(data.error === 'already_refunded' ? t('refundDone') : t('refundFailed'));
        return;
      }
      setSelected(data.order);
      setDraftStatus('refunded');
      setRows((prev) =>
        prev.map((r) =>
          r.type === 'order' && r.order?.ref === data.order.ref ? { ...r, order: data.order } : r
        )
      );
      setRefundFlash(t('refundDone') + ' · ' + (data.refund?.id || ''));
    } catch {
      setRefundFlash(t('refundFailed'));
    } finally {
      setRefundBusy(false);
    }
  };

  const waLink = (o: OrderRecord) => {
    const phone = (o.phone || '').replace(/[^0-9]/g, '');
    const ar = lang === 'ar';
    const lines = [
      (ar ? 'مرحبًا ' : 'Hello ') + (o.customerName || '') + (ar ? '،' : ','),
      ar ? 'تم تأكيد حجزك:' : 'Your booking is confirmed:',
      (ar ? 'رقم الحجز: ' : 'Booking ref: ') + o.ref,
      o.packageId ? (ar ? 'الباقة: ' : 'Package: ') + o.packageId : '',
      o.travelDate ? (ar ? 'تاريخ السفر: ' : 'Travel date: ') + o.travelDate : '',
      o.amount
        ? (ar ? 'المبلغ: ' : 'Amount: ') +
          (o.amount / 100).toLocaleString() +
          ' ' +
          (o.currency || 'MYR').toUpperCase()
        : '',
      ar ? 'شكرًا لثقتك بنا.' : 'Thank you for choosing us.',
      'NorthStars Group'
    ].filter(Boolean);
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\n'));
  };

  const handleExport = (onlySelected = false) => {
    const source = onlySelected
      ? sorted.filter((r) => r.type === 'order' && r.order && selectedRefs.has(r.order.ref))
      : filtered;
    const esc = (v: unknown) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rowsCsv = [
      ['type', 'ref_or_name', 'amount_or_phone', 'email', 'detail', 'status', 'date']
    ];
    source.forEach((r) => {
      if (r.type === 'order') {
        rowsCsv.push([
          'order',
          r.order?.ref || '',
          String(r.order?.amount ?? 0),
          r.order?.email || '',
          r.order?.currency || '',
          r.order?.status || 'paid',
          r.at
        ]);
      } else {
        rowsCsv.push([
          'lead',
          r.lead?.name || '',
          r.lead?.phone || '',
          r.lead?.email || '',
          r.lead?.dest || '',
          'new',
          r.at
        ]);
      }
    });
    const BOM = String.fromCharCode(0xfeff);
    const NEWLINE = String.fromCharCode(13, 10);
    const csv = BOM + rowsCsv.map((r) => r.map(esc).join(',')).join(NEWLINE);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download =
      'northstar-orders-' +
      (onlySelected ? 'selected-' : '') +
      new Date().toISOString().slice(0, 10) +
      '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const statusLabel = (status: string) =>
    status === 'fulfilled'
      ? t('fulfilled')
      : status === 'cancelled'
        ? t('cancelled')
        : status === 'refunded'
          ? t('refunded')
          : t('paid');

  const orderCount = rows.filter((r) => r.type === 'order').length;
  const leadCount = rows.filter((r) => r.type === 'lead').length;

  return (
    <AdminShell
      title={t('title')}
      icon={ShoppingCart}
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
            onClick={() => handleExport()}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-5 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
            <p className="text-xs font-bold text-ocean-400 mb-1">{t('paidOrders')}</p>
            <p className="font-display font-black text-2xl text-emerald-600">{orderCount}</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
            <p className="text-xs font-bold text-ocean-400 mb-1">{t('quoteRequests')}</p>
            <p className="font-display font-black text-2xl text-gold-600">{leadCount}</p>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100">
            <p className="text-xs font-bold text-ocean-400 mb-1">{t('allOrders')}</p>
            <p className="font-display font-black text-2xl text-ocean-700">{rows.length}</p>
          </div>
        </div>

        <div className="mb-6 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ocean-400"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder={t('search')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-emerald-200 bg-white ps-10 pe-4 py-3 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            {(['all', 'order', 'lead'] as const).map((f) => (
              <button
                key={f}
                onClick={() => {
                  setTypeFilter(f);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-lg text-sm font-bold border transition-colors ${
                  typeFilter === f
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-ocean-600 border-emerald-200 hover:bg-emerald-50'
                }`}
              >
                {f === 'all' ? t('allOrders') : f === 'order' ? t('order') : t('lead')}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label={t('from')}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-ocean-700"
            />
            <span className="text-ocean-400 text-sm">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label={t('to')}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm text-ocean-700"
            />
            {(fromDate || toDate || search || typeFilter !== 'all') && (
              <button
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                  setSearch('');
                  setTypeFilter('all');
                  setPage(1);
                }}
                className="text-xs font-bold text-red-600 hover:underline whitespace-nowrap"
              >
                {t('clearFilters')}
              </button>
            )}
          </div>
        </div>

        {canEdit && selectedRefs.size > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3">
            <span className="text-sm font-bold text-gold-700">
              {selectedRefs.size} {t('selected')}
            </span>
            <label className="text-sm font-bold text-ocean-600" htmlFor="bulkStatus">
              {t('bulkStatus')}
            </label>
            <select
              id="bulkStatus"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="rounded-lg border border-gold-200 bg-white px-3 py-1.5 text-sm font-bold text-ocean-700"
            >
              <option value="paid">{t('paid')}</option>
              <option value="fulfilled">{t('fulfilled')}</option>
              <option value="cancelled">{t('cancelled')}</option>
              <option value="refunded">{t('refunded')}</option>
            </select>
            <button
              onClick={applyBulkStatus}
              disabled={bulkBusy}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {bulkBusy ? t('saving') : t('apply')}
            </button>
            <button
              onClick={() => handleExport(true)}
              className="rounded-lg border border-gold-200 bg-white px-4 py-1.5 text-sm font-bold text-gold-700 transition-colors hover:bg-gold-100"
            >
              {t('exportSelected')}
            </button>
            <button
              onClick={() => setSelectedRefs(new Set())}
              className="text-sm font-bold text-ocean-500 hover:underline"
            >
              {t('clearSelection')}
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectAll}
                      aria-label={t('selectAll')}
                      className="h-4 w-4 accent-emerald-600"
                    />
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('ref')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('name')}
                  </th>
                  <SortHeader label={t('amount')} {...sortProps('amount')} />
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('email')}
                  </th>
                  <SortHeader label={t('date')} {...sortProps('date')} />
                  <SortHeader label={t('type')} {...sortProps('type')} />
                  <SortHeader label={t('status')} {...sortProps('status')} />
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
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-ocean-400">
                      <Inbox className="mx-auto mb-2 h-8 w-8" aria-hidden="true" />
                      {t('noData')}
                    </td>
                  </tr>
                ) : (
                  pageRows.map((r) => (
                    <tr
                      key={r.key}
                      onClick={() => r.type === 'order' && r.order && openOrder(r.order)}
                      className={`hover:bg-emerald-50 ${r.type === 'order' ? 'cursor-pointer' : ''}`}
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        {r.type === 'order' && r.order ? (
                          <input
                            type="checkbox"
                            checked={selectedRefs.has(r.order.ref)}
                            onChange={() => toggleSelect((r.order as OrderRecord).ref)}
                            aria-label={t('select')}
                            className="h-4 w-4 accent-emerald-600"
                          />
                        ) : null}
                      </td>
                      <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                        {r.ref}
                      </td>
                      <td className="px-4 py-3 text-ocean-700">
                        <div className="font-bold">{r.lead?.name || r.order?.ref || '-'}</div>
                        {r.lead?.phone ? (
                          <span className="text-xs text-ocean-400" dir="ltr">
                            {r.lead.phone}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {r.type === 'order' ? (
                          <>
                            {((r.order?.amount ?? 0) / 100).toLocaleString()} {t('currency')}
                            <br />
                            <span className="text-xs text-ocean-400">
                              {(r.order?.currency || 'myr').toUpperCase()}
                            </span>
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-3 text-ocean-700" dir="ltr">
                        {r.order?.email || r.lead?.email || '-'}
                      </td>
                      <td className="px-4 py-3 text-ocean-700" dir="ltr">
                        {r.at
                          ? new Date(r.at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')
                          : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <AdminBadge tone={r.type === 'order' ? 'emerald' : 'gold'}>
                          {r.type === 'order' ? t('order') : t('lead')}
                        </AdminBadge>
                      </td>
                      <td className="px-4 py-3">
                        {r.type === 'order' ? (
                          <AdminBadge tone={STATUS_TONES[r.order?.status || 'paid'] || 'emerald'}>
                            {statusLabel(r.order?.status || 'paid')}
                          </AdminBadge>
                        ) : (
                          <span className="text-xs text-ocean-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-emerald-50 text-sm">
            <span className="text-ocean-500 font-bold">
              {t('page')} {currentPage} {t('of')} {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-bold text-emerald-700 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                {t('prev')}
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-bold text-emerald-700 disabled:opacity-40"
              >
                {t('next')}
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-[80] bg-ocean-900/50 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="orderDetailTitle"
            tabIndex={-1}
            className="bg-white rounded-2xl shadow-xl border border-emerald-100 w-full max-w-lg max-h-[90vh] overflow-y-auto focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-emerald-50">
              <h3 id="orderDetailTitle" className="font-display font-bold text-lg text-ocean-700">
                {t('details')}
              </h3>
              <button
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg hover:bg-emerald-50 text-ocean-400"
                aria-label={t('close')}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs font-bold text-ocean-400">{t('ref')}</p>
                  <p className="font-bold text-ocean-800" dir="ltr">
                    {selected.ref}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-ocean-400">{t('amount')}</p>
                  <p className="font-bold text-ocean-800" dir="ltr">
                    {((selected.amount ?? 0) / 100).toLocaleString()}{' '}
                    {(selected.currency || 'myr').toUpperCase()}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-ocean-400">{t('email')}</p>
                  <p className="text-ocean-700 truncate" dir="ltr">
                    {selected.email || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-ocean-400">{t('phone')}</p>
                  <p className="text-ocean-700" dir="ltr">
                    {selected.phone || '-'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-ocean-400">{t('date')}</p>
                  <p className="text-ocean-700" dir="ltr">
                    {selected.at
                      ? new Date(selected.at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')
                      : '-'}
                  </p>
                </div>
                {selected.customerName && (
                  <div>
                    <p className="text-xs font-bold text-ocean-400">{t('customer')}</p>
                    <p className="text-ocean-700">{selected.customerName}</p>
                  </div>
                )}
                {selected.packageId && (
                  <div>
                    <p className="text-xs font-bold text-ocean-400">{t('packageId')}</p>
                    <p className="text-ocean-700" dir="ltr">
                      {selected.packageId}
                    </p>
                  </div>
                )}
                {selected.travelDate && (
                  <div>
                    <p className="text-xs font-bold text-ocean-400">{t('travelDate')}</p>
                    <p className="text-ocean-700" dir="ltr">
                      {selected.travelDate}
                    </p>
                  </div>
                )}
                {selected.addons && selected.addons.length > 0 && (
                  <div className="col-span-2">
                    <p className="text-xs font-bold text-ocean-400">{t('addons')}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {selected.addons.map((addon) => (
                        <span
                          key={addon}
                          className="rounded-full bg-gold-50 px-2.5 py-0.5 text-xs font-bold text-gold-600"
                          dir="ltr"
                        >
                          {addon}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {selected.mode && (
                  <div>
                    <p className="text-xs font-bold text-ocean-400">{t('paymentMode')}</p>
                    <p className="text-ocean-700" dir="ltr">
                      {selected.mode}
                    </p>
                  </div>
                )}
                {selected.sessionId && (
                  <div className="col-span-2">
                    <p className="text-xs font-bold text-ocean-400">{t('sessionId')}</p>
                    <p className="text-ocean-700 text-xs truncate" dir="ltr">
                      {selected.sessionId}
                    </p>
                  </div>
                )}
                {selected.updated_at && (
                  <div className="col-span-2">
                    <p className="text-xs font-bold text-ocean-400">
                      {t('updatedAt')} – {t('updatedBy')} {selected.updated_by || '-'}
                    </p>
                    <p className="text-ocean-700 text-xs" dir="ltr">
                      {new Date(selected.updated_at).toLocaleString(
                        lang === 'ar' ? 'ar-SA' : 'en-US'
                      )}
                    </p>
                  </div>
                )}
                {selected.refund_id && (
                  <div className="col-span-2 rounded-xl border border-gold-200 bg-gold-50 p-3">
                    <p className="text-xs font-bold text-gold-700">
                      {t('refundId')}: <span dir="ltr">{selected.refund_id}</span>
                    </p>
                    {selected.refund_amount ? (
                      <p className="text-xs text-gold-700" dir="ltr">
                        {(selected.refund_amount / 100).toLocaleString()}{' '}
                        {(selected.currency || 'myr').toUpperCase()}
                        {selected.refunded_at
                          ? ' · ' + new Date(selected.refunded_at).toLocaleString()
                          : ''}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>

              <div>
                <label
                  className="mb-2 block text-xs font-bold text-ocean-400"
                  htmlFor="orderStatus"
                >
                  {t('status')}
                </label>
                <select
                  id="orderStatus"
                  value={draftStatus}
                  disabled={!canEdit}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm font-bold text-ocean-700 disabled:opacity-60"
                >
                  <option value="paid">{t('paid')}</option>
                  <option value="fulfilled">{t('fulfilled')}</option>
                  <option value="cancelled">{t('cancelled')}</option>
                  <option value="refunded">{t('refunded')}</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-ocean-400" htmlFor="orderNotes">
                  {t('notes')}
                </label>
                <textarea
                  id="orderNotes"
                  value={draftNotes}
                  disabled={!canEdit}
                  onChange={(e) => setDraftNotes(e.target.value)}
                  placeholder={t('notesPlaceholder')}
                  rows={3}
                  className="w-full rounded-xl border border-emerald-200 px-3 py-2.5 text-sm focus:border-emerald-400 focus:outline-none disabled:opacity-60"
                />
              </div>

              {canEdit && (
                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={saveOrder}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold px-6 py-2.5 text-sm transition-colors disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {saving ? t('saving') : t('save')}
                  </button>
                  {savedFlash && (
                    <span className="text-sm font-bold text-emerald-600">{t('saved')}</span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {selected.phone && (
                  <a
                    href={waLink(selected)}
                    target="_blank"
                    rel="noopener"
                    title={t('waMessage')}
                    className="inline-flex items-center gap-2 rounded-full border border-emerald-200 px-5 py-2.5 text-sm font-bold text-emerald-700 transition-colors hover:bg-emerald-50"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    {t('whatsapp')}: <span dir="ltr">{selected.phone}</span>
                  </a>
                )}
                {canEdit && (
                  <button
                    onClick={resendReceipt}
                    disabled={receiptBusy}
                    className="inline-flex items-center gap-2 rounded-full border border-ocean-100 px-5 py-2.5 text-sm font-bold text-ocean-600 transition-colors hover:bg-ocean-50 disabled:opacity-60"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {receiptBusy ? t('sendingReceipt') : t('resendReceipt')}
                  </button>
                )}
                {receiptFlash && (
                  <span className="text-sm font-bold text-ocean-600">{receiptFlash}</span>
                )}
                {canRefund &&
                  selected.sessionId &&
                  !selected.refund_id &&
                  selected.status !== 'refunded' && (
                    <button
                      onClick={issueRefund}
                      disabled={refundBusy}
                      className="inline-flex items-center gap-2 rounded-full border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      {refundBusy ? t('refunding') : t('refundStripe')}
                    </button>
                  )}
                {refundFlash && (
                  <span className="text-sm font-bold text-red-600">{refundFlash}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

/** Sortable table header with aria-sort for screen readers. */
function SortHeader({
  label,
  active,
  dir,
  onClick
}: {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  onClick: () => void;
}) {
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className="px-4 py-3 font-bold text-start"
    >
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 rounded hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500"
      >
        {label}
        {active ? (
          dir === 'asc' ? (
            <ArrowUp className="h-3 w-3" aria-hidden="true" />
          ) : (
            <ArrowDown className="h-3 w-3" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" aria-hidden="true" />
        )}
      </button>
    </th>
  );
}
