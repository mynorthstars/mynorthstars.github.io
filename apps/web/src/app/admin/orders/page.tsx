'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Inbox,
  Mail,
  MessageCircle,
  Printer,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShoppingCart,
  X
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
import { useFocusTrap } from '@/lib/use-focus-trap';
import { normalizePhone } from '@/lib/phone';
import { qrSvg } from '@/lib/qr';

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
    mismatch: 'دفعة غير مطابقة',
    status: 'الحالة',
    search: 'البحث حسب المرجع أو البريد...',
    from: 'من تاريخ',
    to: 'إلى تاريخ',
    clearFilters: 'مسح الفلاتر',
    allStatuses: 'كل الحالات',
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
    bulkStatusConfirm: 'هل تريد تغيير حالة الطلبات المحددة؟',
    cancelSelectedConfirm: 'سيتم إلغاء الطلبات المحددة. متابعة؟',
    refundDone: 'تم الاسترداد',
    refundFailed: 'تعذّر الاسترداد',
    refundId: 'معرّف الاسترداد',
    shipping: 'عنوان الشحن',
    shippingCost: 'تكلفة الشحن',
    items: 'العناصر',
    shipment: 'الشحنة',
    shipOrder: 'شحن الطلب',
    carrier: 'شركة الشحن',
    trackingNumber: 'رقم التتبع',
    trackingUrl: 'رابط التتبع',
    markDelivered: 'تعليم كمُسلَّم',
    shippedOk: 'تم تسجيل الشحنة وإشعار العميل',
    deliveredOk: 'تم تعليم الطلب كمُسلَّم',
    noShipment: 'لا توجد شحنات',
    sourceStore: 'متجر',
    sourceLegacy: 'قديم',
    backfill: 'استيراد الطلبات القديمة',
    backfillConfirm:
      'استيراد كل الطلبات القديمة من KV إلى قاعدة البيانات؟ العملية آمنة وقابلة للتكرار.',
    backfillDone: 'تم الاستيراد',
    fulfillment: 'حالة الشحن',
    paymentStatus: 'حالة الدفع',
    packingSlip: 'طباعة البوليصة',
    partialAmount: 'مبلغ جزئي (اختياري)',
    cost: 'التكلفة',
    margin: 'الهامش',
    riskCheck: 'فحص المخاطر',
    returnsTitle: 'المرتجعات',
    returnOrder: 'الطلب',
    returnItem: 'المنتج',
    returnQty: 'الكمية',
    returnReason: 'السبب',
    returnApprove: 'موافقة',
    returnReject: 'رفض',
    returnReceive: 'استلام وإعادة للمخزون',
    returnRefund: 'استرداد المبلغ',
    returnStatusRequested: 'مطلوب',
    returnStatusApproved: 'موافق عليه',
    returnStatusRejected: 'مرفوض',
    returnStatusReceived: 'مستلم',
    returnStatusRefunded: 'مسترجع',
    noReturns: 'لا توجد مرتجعات',
    returnUpdated: 'تم التحديث',
    reasonDamaged: 'تالف',
    reasonWrongItem: 'منتج خاطئ',
    reasonNotReceived: 'لم يصل',
    reasonChangedMind: 'غيّر رأيه',
    reasonOther: 'سبب آخر'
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
    mismatch: 'Payment mismatch',
    status: 'Status',
    search: 'Search by reference or email...',
    from: 'From date',
    to: 'To date',
    clearFilters: 'Clear filters',
    allStatuses: 'All statuses',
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
    bulkStatusConfirm: 'Change the status of the selected orders?',
    cancelSelectedConfirm: 'The selected orders will be cancelled. Continue?',
    refundDone: 'Refund issued',
    refundFailed: 'Refund failed',
    refundId: 'Refund ID',
    shipping: 'Shipping address',
    shippingCost: 'Shipping cost',
    items: 'Items',
    shipment: 'Shipment',
    shipOrder: 'Ship order',
    carrier: 'Carrier',
    trackingNumber: 'Tracking number',
    trackingUrl: 'Tracking URL',
    markDelivered: 'Mark delivered',
    shippedOk: 'Shipment saved and customer notified',
    deliveredOk: 'Order marked delivered',
    noShipment: 'No shipments',
    sourceStore: 'Store',
    sourceLegacy: 'Legacy',
    backfill: 'Import legacy orders',
    backfillConfirm: 'Import all legacy KV orders into the database? Safe to repeat.',
    backfillDone: 'Imported',
    fulfillment: 'Fulfillment',
    paymentStatus: 'Payment',
    packingSlip: 'Print packing slip',
    partialAmount: 'Partial amount (optional)',
    cost: 'Cost',
    margin: 'Margin',
    riskCheck: 'Check risk',
    returnsTitle: 'Returns',
    returnOrder: 'Order',
    returnItem: 'Item',
    returnQty: 'Qty',
    returnReason: 'Reason',
    returnApprove: 'Approve',
    returnReject: 'Reject',
    returnReceive: 'Receive & restock',
    returnRefund: 'Refund',
    returnStatusRequested: 'Requested',
    returnStatusApproved: 'Approved',
    returnStatusRejected: 'Rejected',
    returnStatusReceived: 'Received',
    returnStatusRefunded: 'Refunded',
    noReturns: 'No returns',
    returnUpdated: 'Updated',
    reasonDamaged: 'Damaged',
    reasonWrongItem: 'Wrong item',
    reasonNotReceived: 'Not received',
    reasonChangedMind: 'Changed mind',
    reasonOther: 'Other'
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
  shipping?: {
    name?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  } | null;
  shippingCost?: number | null;
  costCents?: number | null;
  items?: OrderItem[];
  shipments?: Shipment[];
  fulfillmentStatus?: string;
  paymentStatus?: string;
  source?: string;
  business?: string;
}

interface OrderItem {
  id: string;
  name: string;
  sku?: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  costCents?: number | null;
}

interface Shipment {
  id: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  status: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
}

/**
 * D1 returns 'YYYY-MM-DD HH:MM:SS' in UTC with no zone marker; JS would read
 * that as local time. Anything that already has a T/zone is left alone.
 */
function parseAdminDate(value?: string | null): Date | null {
  if (!value) return null;
  const text = String(value);
  const iso = text.includes('T') ? text : text.replace(' ', 'T') + 'Z';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatAdminDate(value?: string | null, locale = 'en-US'): string {
  const date = parseAdminDate(value);
  return date ? date.toLocaleString(locale) : '-';
}

interface ReturnRecord {
  id: string;
  order_ref?: string;
  name_snapshot?: string;
  customer_email?: string;
  quantity: number;
  reason_code: string;
  reason?: string;
  status: string;
  unit_price_cents?: number | null;
  created_at: string;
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
  refunded: 'gold',
  mismatch: 'red'
};

export default function AdminOrders() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ orders: 0, leads: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'order' | 'lead'>('all');
  const [statusFilter, setStatusFilter] = useState('');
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
  const [refundAmount, setRefundAmount] = useState('');
  const [risk, setRisk] = useState<{
    riskLevel: string;
    riskScore: number | null;
    networkStatus: string;
    sellerMessage: string;
  } | null>(null);
  const [riskBusy, setRiskBusy] = useState(false);
  const [carrier, setCarrier] = useState('PosLaju');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [fulfillBusy, setFulfillBusy] = useState(false);
  const [fulfillFlash, setFulfillFlash] = useState('');
  const [backfillBusy, setBackfillBusy] = useState(false);
  const [returnsList, setReturnsList] = useState<ReturnRecord[]>([]);
  const [returnBusy, setReturnBusy] = useState<string | null>(null);
  const [returnFlash, setReturnFlash] = useState('');
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  const canEdit = can(user, 'orders.update_status');
  const canRefund = can(user, 'orders.refund');
  const canFulfill = can(user, 'fulfillment.manage');

  // Search is debounced; every other filter refetches immediately.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const buildParams = (offset: number, limit: number) => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('q', debouncedSearch);
    if (typeFilter !== 'all') params.set('type', typeFilter);
    if (statusFilter) params.set('status', statusFilter);
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    params.set('sort', sortKey);
    params.set('dir', sortDir);
    params.set('limit', String(limit));
    params.set('offset', String(offset));
    return params.toString();
  };

  const mapRows = (
    incoming: Array<{ type: 'order' | 'lead'; at?: string; order?: OrderRecord; lead?: LeadRecord }>
  ) =>
    incoming.map((row, index) => ({
      key:
        row.type === 'order' && row.order
          ? 'o:' + row.order.ref + ':' + (row.at || '')
          : 'l:' + index + ':' + (row.at || ''),
      type: row.type,
      ref: row.order?.ref || row.lead?.name || row.lead?.email || 'lead',
      at: row.at || '',
      order: row.order,
      lead: row.lead
    }));

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    adminFetch('/orders?' + buildParams((page - 1) * PAGE_SIZE, PAGE_SIZE))
      .then((res) => {
        if (res.status === 401) {
          router.replace('/admin/login/');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data || !active) return;
        setRows(mapRows(data.rows || []));
        setTotal(Number(data.total) || 0);
        setCounts({
          orders: Number(data.counts?.orders) || 0,
          leads: Number(data.counts?.leads) || 0
        });
      })
      .catch(() => setError(t('error')))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, debouncedSearch, typeFilter, statusFilter, fromDate, toDate, sortKey, sortDir, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const toggleSort = (key: 'date' | 'amount' | 'status' | 'type') => {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const pageOrderRefs = rows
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
    const refs = Array.from(selectedRefs);
    const statusLabel =
      bulkStatus === 'cancelled'
        ? t('cancelled')
        : bulkStatus === 'fulfilled'
          ? t('fulfilled')
          : t('paid');
    const confirmed = window.confirm(
      (bulkStatus === 'cancelled' ? t('cancelSelectedConfirm') : t('bulkStatusConfirm')) +
        ' (' +
        refs.length +
        ' · ' +
        statusLabel +
        ')'
    );
    if (!confirmed) return;
    setBulkBusy(true);
    setError('');
    const results = await Promise.all(
      refs.map((ref) =>
        adminFetch('/orders/' + encodeURIComponent(ref) + '/status', {
          method: 'PUT',
          body: JSON.stringify({ status: bulkStatus })
        }).then((res) => res.ok)
      )
    );
    if (results.some((ok) => !ok)) setError(t('error'));
    // Only the rows whose request succeeded may show the new status.
    const updated = new Set(refs.filter((_, index) => results[index]));
    setRows((prev) =>
      prev.map((r) =>
        r.type === 'order' && r.order && updated.has(r.order.ref)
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
    setRefundAmount('');
    setRisk(null);
    setFulfillFlash('');
    setTrackingNumber('');
    setTrackingUrl('');
  };

  // Focus trap for the order dialog: focus moves into the dialog on open,
  // Tab cycles inside it, Escape closes it and focus returns to the trigger.
  useFocusTrap(Boolean(selected), dialogRef, () => setSelected(null));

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
      // The status endpoint returns only the summary record: merge it so the
      // dialog keeps its items, shipments and store-source panel.
      setSelected((current) => (current ? { ...current, ...data.order } : current));
      setRows((prev) =>
        prev.map((r) =>
          r.type === 'order' && r.order?.ref === data.order.ref
            ? { ...r, order: { ...r.order, ...data.order } }
            : r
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
      const amountCents = refundAmount.trim() ? Math.round(parseFloat(refundAmount) * 100) : 0;
      const res = await adminFetch('/orders/' + encodeURIComponent(selected.ref) + '/refund', {
        method: 'POST',
        ...(amountCents > 0 ? { body: JSON.stringify({ amount: amountCents }) } : {})
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRefundFlash(data.error === 'already_refunded' ? t('refundDone') : t('refundFailed'));
        return;
      }
      // Re-read the full order (items/shipments/source) instead of replacing the
      // dialog state with the refund summary.
      await refreshOrder(selected.ref);
      setDraftStatus('refunded');
      setRefundFlash(t('refundDone') + ' · ' + (data.refund?.id || ''));
    } catch {
      setRefundFlash(t('refundFailed'));
    } finally {
      setRefundBusy(false);
    }
  };

  /** Re-read one D1 order and merge it into the list + dialog. */
  const refreshOrder = async (ref: string) => {
    const res = await adminFetch('/orders/' + encodeURIComponent(ref));
    if (!res.ok) return;
    const data = await res.json();
    if (!data.order) return;
    setSelected((prev) => (prev ? { ...prev, ...data.order } : prev));
    setRows((prev) =>
      prev.map((r) =>
        r.type === 'order' && r.order?.ref === ref
          ? { ...r, order: { ...r.order, ...data.order } }
          : r
      )
    );
  };

  const fulfillOrder = async () => {
    if (!selected || fulfillBusy) return;
    setFulfillBusy(true);
    setFulfillFlash('');
    try {
      const res = await adminFetch('/orders/' + encodeURIComponent(selected.ref) + '/fulfill', {
        method: 'POST',
        body: JSON.stringify({ carrier, trackingNumber, trackingUrl })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFulfillFlash(data.error || t('error'));
        return;
      }
      setFulfillFlash(t('shippedOk'));
      setTrackingNumber('');
      setTrackingUrl('');
      await refreshOrder(selected.ref);
    } catch {
      setFulfillFlash(t('error'));
    } finally {
      setFulfillBusy(false);
    }
  };

  const checkRisk = async () => {
    if (!selected || riskBusy) return;
    setRiskBusy(true);
    setFulfillFlash('');
    try {
      const res = await adminFetch('/orders/' + encodeURIComponent(selected.ref) + '/risk');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFulfillFlash(data.error || t('error'));
        return;
      }
      setRisk(data);
    } catch {
      setFulfillFlash(t('error'));
    } finally {
      setRiskBusy(false);
    }
  };

  const markDelivered = async () => {
    if (!selected || fulfillBusy) return;
    setFulfillBusy(true);
    setFulfillFlash('');
    try {
      const res = await adminFetch('/orders/' + encodeURIComponent(selected.ref) + '/deliver', {
        method: 'POST'
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFulfillFlash(data.error || t('error'));
        return;
      }
      setFulfillFlash(t('deliveredOk'));
      await refreshOrder(selected.ref);
    } catch {
      setFulfillFlash(t('error'));
    } finally {
      setFulfillBusy(false);
    }
  };

  const runBackfill = async () => {
    if (backfillBusy) return;
    if (!confirm(t('backfillConfirm'))) return;
    setBackfillBusy(true);
    try {
      const res = await adminFetch('/orders/backfill', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t('error'));
        return;
      }
      setError('');
      window.alert(t('backfillDone') + ': ' + data.imported + ' / ' + data.skipped);
      window.location.reload();
    } finally {
      setBackfillBusy(false);
    }
  };

  const loadReturns = () => {
    if (!user || !can(user, 'returns.view')) return;
    adminFetch('/returns')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setReturnsList(data.returns || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadReturns();
  }, [user]);

  const handleReturn = async (id: string, action: 'approve' | 'reject' | 'receive') => {
    if (returnBusy) return;
    setReturnBusy(id);
    setReturnFlash('');
    try {
      const res = await adminFetch('/returns/' + encodeURIComponent(id), {
        method: 'PUT',
        body: JSON.stringify({ action })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReturnFlash(data.error || t('error'));
        return;
      }
      setReturnFlash(t('returnUpdated'));
      loadReturns();
    } catch {
      setReturnFlash(t('error'));
    } finally {
      setReturnBusy(null);
    }
  };

  const refundReturn = async (ret: ReturnRecord) => {
    if (!ret.order_ref || !ret.unit_price_cents) {
      setReturnFlash(t('error'));
      return;
    }
    if (!confirm(t('refundConfirm'))) return;
    setReturnBusy(ret.id);
    setReturnFlash('');
    try {
      const res = await adminFetch('/orders/' + encodeURIComponent(ret.order_ref) + '/refund', {
        method: 'POST',
        body: JSON.stringify({ amount: ret.unit_price_cents * ret.quantity, returnId: ret.id })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReturnFlash(data.error || t('error'));
        return;
      }
      setReturnFlash(t('returnUpdated'));
      loadReturns();
    } catch {
      setReturnFlash(t('error'));
    } finally {
      setReturnBusy(null);
    }
  };

  const returnStatusLabel = (status: string) =>
    status === 'approved'
      ? t('returnStatusApproved')
      : status === 'rejected'
        ? t('returnStatusRejected')
        : status === 'received'
          ? t('returnStatusReceived')
          : status === 'refunded'
            ? t('returnStatusRefunded')
            : t('returnStatusRequested');

  const returnReasonLabel = (code: string) =>
    code === 'damaged'
      ? t('reasonDamaged')
      : code === 'wrong_item'
        ? t('reasonWrongItem')
        : code === 'not_received'
          ? t('reasonNotReceived')
          : code === 'changed_mind'
            ? t('reasonChangedMind')
            : t('reasonOther');

  const waLink = (o: OrderRecord) => {
    const phone = normalizePhone(o.phone || '');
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
      'NorthStars by Alyafie Group'
    ].filter(Boolean);
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\n'));
  };

  const handleExport = async (onlySelected = false) => {
    let source: Row[];
    if (onlySelected) {
      source = rows.filter((r) => r.type === 'order' && r.order && selectedRefs.has(r.order.ref));
    } else {
      // Export every matching row, not just the visible page (max 1000).
      source = [];
      for (let offset = 0; offset < 1000; offset += 100) {
        const res = await adminFetch('/orders?' + buildParams(offset, 100));
        if (!res.ok) break;
        const data = await res.json();
        source.push(...mapRows(data.rows || []));
        if (source.length >= (Number(data.total) || 0)) break;
      }
    }
    // Spreadsheet formula injection: a lead/user value starting with = + - @
    // (or a control char) is prefixed with an apostrophe so Excel/Sheets keep
    // it as text instead of executing it.
    const esc = (v: unknown) => {
      const text = String(v == null ? '' : v);
      const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const rowsCsv = [
      ['type', 'ref_or_name', 'amount_myr', 'phone', 'email', 'detail', 'status', 'date']
    ];
    source.forEach((r) => {
      if (r.type === 'order') {
        rowsCsv.push([
          'order',
          r.order?.ref || '',
          ((Number(r.order?.amount) || 0) / 100).toFixed(2),
          '',
          r.order?.email || '',
          r.order?.currency || '',
          r.order?.status || 'paid',
          r.at
        ]);
      } else {
        rowsCsv.push([
          'lead',
          r.lead?.name || '',
          '',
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
          : status === 'mismatch'
            ? t('mismatch')
            : t('paid');

  const orderCount = counts.orders;
  const leadCount = counts.leads;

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
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleExport()}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-5 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> {t('export')}
            </button>
            {user?.role === 'super_admin' && (
              <button
                onClick={runBackfill}
                disabled={backfillBusy}
                className="inline-flex items-center gap-2 rounded-xl border border-ocean-100 bg-white px-5 py-3 text-sm font-bold text-ocean-600 hover:bg-ocean-50 transition-colors disabled:opacity-60"
              >
                <Database className="h-4 w-4" aria-hidden="true" /> {t('backfill')}
              </button>
            )}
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
            <p className="font-display font-black text-2xl text-ocean-700">{total}</p>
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
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label={t('status')}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2.5 text-sm font-bold text-ocean-700"
            >
              <option value="">{t('allStatuses')}</option>
              <option value="paid">{t('paid')}</option>
              <option value="fulfilled">{t('fulfilled')}</option>
              <option value="cancelled">{t('cancelled')}</option>
              <option value="refunded">{t('refunded')}</option>
              <option value="mismatch">{t('mismatch')}</option>
            </select>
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
            {(fromDate || toDate || search || typeFilter !== 'all' || statusFilter) && (
              <button
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                  setSearch('');
                  setTypeFilter('all');
                  setStatusFilter('');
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
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-ocean-400">
                      <Inbox className="mx-auto mb-2 h-8 w-8" aria-hidden="true" />
                      {t('noData')}
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.key}
                      onClick={() => r.type === 'order' && r.order && openOrder(r.order)}
                      onKeyDown={(e) => {
                        if (r.type !== 'order' || !r.order) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openOrder(r.order);
                        }
                      }}
                      tabIndex={r.type === 'order' ? 0 : -1}
                      className={`hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 ${r.type === 'order' ? 'cursor-pointer' : ''}`}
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
                        {r.at ? formatAdminDate(r.at, lang === 'ar' ? 'ar-SA' : 'en-US') : '-'}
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

        {can(user, 'returns.view') && (
          <div className="mt-8 bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
            <div className="p-6 border-b border-emerald-50 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-ocean-700">{t('returnsTitle')}</h3>
              {returnFlash && (
                <span className="text-xs font-bold text-ocean-500">{returnFlash}</span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sand-100 text-ocean-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('returnOrder')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('returnItem')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      {t('returnQty')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('returnReason')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('status')}
                    </th>
                    <th scope="col" className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-50">
                  {returnsList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-ocean-400">
                        {t('noReturns')}
                      </td>
                    </tr>
                  ) : (
                    returnsList.map((r) => (
                      <tr key={r.id} className="hover:bg-emerald-50">
                        <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                          {r.order_ref || '-'}
                        </td>
                        <td className="px-4 py-3 text-ocean-700">{r.name_snapshot || '-'}</td>
                        <td className="px-4 py-3" dir="ltr">
                          {r.quantity}
                        </td>
                        <td className="px-4 py-3 text-ocean-600">
                          {returnReasonLabel(r.reason_code)}
                        </td>
                        <td className="px-4 py-3">
                          <AdminBadge
                            tone={
                              r.status === 'rejected'
                                ? 'red'
                                : r.status === 'requested'
                                  ? 'gold'
                                  : r.status === 'approved'
                                    ? 'ocean'
                                    : 'emerald'
                            }
                          >
                            {returnStatusLabel(r.status)}
                          </AdminBadge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {r.status === 'requested' && can(user, 'returns.manage') && (
                              <>
                                <button
                                  onClick={() => handleReturn(r.id, 'approve')}
                                  disabled={returnBusy === r.id}
                                  className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
                                >
                                  {t('returnApprove')}
                                </button>
                                <button
                                  onClick={() => handleReturn(r.id, 'reject')}
                                  disabled={returnBusy === r.id}
                                  className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-60"
                                >
                                  {t('returnReject')}
                                </button>
                              </>
                            )}
                            {(r.status === 'requested' || r.status === 'approved') &&
                              can(user, 'returns.manage') && (
                                <button
                                  onClick={() => handleReturn(r.id, 'receive')}
                                  disabled={returnBusy === r.id}
                                  className="rounded-lg border border-ocean-100 bg-white px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50 disabled:opacity-60"
                                >
                                  {t('returnReceive')}
                                </button>
                              )}
                            {r.status === 'received' && canRefund && (
                              <button
                                onClick={() => refundReturn(r)}
                                disabled={returnBusy === r.id}
                                className="rounded-lg border border-gold-200 bg-white px-3 py-1.5 text-xs font-bold text-gold-700 hover:bg-gold-50 disabled:opacity-60"
                              >
                                {t('returnRefund')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
                      ? formatAdminDate(selected.at, lang === 'ar' ? 'ar-SA' : 'en-US')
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
                {selected.shipping && (
                  <div className="col-span-2">
                    <p className="text-xs font-bold text-ocean-400">{t('shipping')}</p>
                    <p className="text-ocean-700 text-xs" dir="ltr">
                      {[
                        selected.shipping.name,
                        selected.shipping.line1,
                        selected.shipping.line2,
                        selected.shipping.city,
                        selected.shipping.state,
                        selected.shipping.postalCode,
                        selected.shipping.country
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    {selected.shippingCost ? (
                      <p className="text-xs text-ocean-400" dir="ltr">
                        {(selected.shippingCost / 100).toLocaleString()}{' '}
                        {(selected.currency || 'myr').toUpperCase()} · {t('shippingCost')}
                      </p>
                    ) : null}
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
                      {formatAdminDate(selected.updated_at, lang === 'ar' ? 'ar-SA' : 'en-US')}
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
                        {selected.refunded_at ? ' · ' + formatAdminDate(selected.refunded_at) : ''}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>

              {selected.items && selected.items.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold text-ocean-400">{t('items')}</p>
                  <ul className="divide-y divide-emerald-50 rounded-xl border border-emerald-100">
                    {selected.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                      >
                        <span className="text-ocean-700">
                          {item.name} <span className="text-ocean-400">×{item.quantity}</span>
                        </span>
                        <span className="text-end" dir="ltr">
                          <span className="block font-bold text-ocean-800">
                            {(item.lineTotalCents / 100).toLocaleString()} {t('currency')}
                          </span>
                          {item.costCents != null && (
                            <span className="block text-xs text-red-500">
                              {t('cost')}: {(item.costCents / 100).toLocaleString()}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {selected.costCents != null && selected.costCents > 0 && (
                    <p className="mt-2 text-xs font-bold text-ocean-500">
                      {t('cost')}:{' '}
                      <span dir="ltr">{(selected.costCents / 100).toLocaleString()}</span> ·{' '}
                      {t('margin')}:{' '}
                      <span dir="ltr" className="text-emerald-600">
                        {(((selected.amount ?? 0) - selected.costCents) / 100).toLocaleString()}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {selected.source === 'store' && (
                <div>
                  <p className="mb-2 text-xs font-bold text-ocean-400">{t('shipment')}</p>
                  {selected.shipments && selected.shipments.length > 0 ? (
                    <ul className="space-y-1.5">
                      {selected.shipments.map((shipment) => (
                        <li key={shipment.id} className="flex flex-wrap items-center gap-2 text-sm">
                          <AdminBadge
                            tone={
                              shipment.status === 'delivered'
                                ? 'emerald'
                                : shipment.status === 'shipped'
                                  ? 'ocean'
                                  : 'gold'
                            }
                          >
                            {shipment.status}
                          </AdminBadge>
                          <span className="font-bold text-ocean-700">{shipment.carrier}</span>
                          {shipment.trackingNumber && (
                            <span className="text-ocean-500" dir="ltr">
                              {shipment.trackingNumber}
                            </span>
                          )}
                          {shipment.trackingUrl && (
                            <a
                              href={shipment.trackingUrl}
                              target="_blank"
                              rel="noopener"
                              className="text-emerald-700 underline-offset-2 hover:underline"
                            >
                              {t('trackingUrl')}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-ocean-400">{t('noShipment')}</p>
                  )}
                  <button
                    onClick={() => printPackingSlip(selected, lang)}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-ocean-100 bg-white px-3 py-2 text-xs font-bold text-ocean-600 transition-colors hover:bg-ocean-50"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" /> {t('packingSlip')}
                  </button>
                </div>
              )}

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
                  <option value="mismatch" disabled>
                    {t('mismatch')}
                  </option>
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
                    <>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(e.target.value)}
                        placeholder={t('partialAmount')}
                        aria-label={t('partialAmount')}
                        dir="ltr"
                        className="w-36 rounded-xl border border-red-200 px-3 py-2.5 text-sm"
                      />
                      <button
                        onClick={issueRefund}
                        disabled={refundBusy}
                        className="inline-flex items-center gap-2 rounded-full border border-red-200 px-5 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {refundBusy ? t('refunding') : t('refundStripe')}
                      </button>
                    </>
                  )}
                {refundFlash && (
                  <span className="text-sm font-bold text-red-600">{refundFlash}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={checkRisk}
                  disabled={riskBusy}
                  className="inline-flex items-center gap-2 rounded-full border border-ocean-100 px-5 py-2.5 text-sm font-bold text-ocean-600 transition-colors hover:bg-ocean-50 disabled:opacity-60"
                >
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  {riskBusy ? t('saving') : t('riskCheck')}
                </button>
                {risk && (
                  <AdminBadge
                    tone={
                      risk.riskLevel === 'high' || risk.riskLevel === 'highest'
                        ? 'red'
                        : risk.riskLevel === 'elevated'
                          ? 'gold'
                          : 'emerald'
                    }
                  >
                    {risk.riskLevel || '-'}
                    {risk.riskScore != null ? ' · ' + risk.riskScore : ''}
                  </AdminBadge>
                )}
                {risk?.sellerMessage && (
                  <span className="text-xs text-ocean-400">{risk.sellerMessage}</span>
                )}
              </div>

              {canFulfill && selected.source === 'store' && selected.paymentStatus === 'paid' && (
                <div className="rounded-xl border border-emerald-100 bg-sand-50 p-4">
                  <p className="mb-3 text-xs font-bold text-ocean-500">{t('shipOrder')}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <select
                      value={carrier}
                      onChange={(e) => setCarrier(e.target.value)}
                      aria-label={t('carrier')}
                      className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
                    >
                      {['PosLaju', 'DHL', 'FedEx', 'UPS', 'EMS', 'other'].map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <input
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder={t('trackingNumber')}
                      dir="ltr"
                      className="rounded-lg border border-emerald-200 px-3 py-2 text-sm"
                    />
                    <input
                      value={trackingUrl}
                      onChange={(e) => setTrackingUrl(e.target.value)}
                      placeholder={t('trackingUrl')}
                      dir="ltr"
                      className="rounded-lg border border-emerald-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      onClick={fulfillOrder}
                      disabled={fulfillBusy}
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {fulfillBusy ? t('saving') : t('shipOrder')}
                    </button>
                    {selected.fulfillmentStatus === 'shipped' && (
                      <button
                        onClick={markDelivered}
                        disabled={fulfillBusy}
                        className="rounded-full border border-ocean-100 px-5 py-2 text-sm font-bold text-ocean-600 transition-colors hover:bg-ocean-50 disabled:opacity-60"
                      >
                        {t('markDelivered')}
                      </button>
                    )}
                  </div>
                  {fulfillFlash && (
                    <p className="mt-2 text-xs font-bold text-ocean-600">{fulfillFlash}</p>
                  )}
                </div>
              )}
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

/**
 * Opens a printable packing slip in a new window. A standalone document keeps
 * the print layout independent from the admin shell's styles.
 */
function printPackingSlip(order: OrderRecord, lang: 'ar' | 'en') {
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) return;
  const esc = (value: unknown) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c
    );
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const rows = (order.items || [])
    .map((item) => `<tr><td>${esc(item.name)}</td><td class="qty">${item.quantity}</td></tr>`)
    .join('');
  const address = [
    order.shipping?.name,
    order.shipping?.line1,
    order.shipping?.line2,
    order.shipping?.city,
    order.shipping?.state,
    order.shipping?.postalCode,
    order.shipping?.country
  ]
    .filter(Boolean)
    .join(', ');
  // The QR opens the buyer's order page (ref + email lookup) on a phone.
  const orderUrl =
    'https://northstars.my/ecommerce/order/?ref=' +
    encodeURIComponent(order.ref) +
    (order.email ? '&email=' + encodeURIComponent(order.email) : '');
  const qrMarkup = qrSvg(orderUrl, { margin: 2 }) || '';
  win.document.write(`<!doctype html><html dir="${dir}" lang="${lang}"><head><meta charset="utf-8">
<title>${esc(order.ref)}</title>
<style>
  body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;margin:32px;color:#123}
  h1{font-size:20px;margin:0 0 4px}
  .muted{color:#678;font-size:12px}
  .box{border:1px solid #dbe7e2;border-radius:10px;padding:14px;margin:16px 0}
  table{width:100%;border-collapse:collapse;margin-top:8px}
  th,td{text-align:start;padding:8px 6px;border-bottom:1px solid #eef4f1;font-size:14px}
  .qty{text-align:center;font-weight:700}
  .sign{margin-top:40px;display:flex;justify-content:space-between;font-size:12px;color:#678}
  .qr svg{width:90px;height:90px}
  @media print{ body{margin:12mm} .noprint{display:none} }
</style></head><body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
    <div>
      <h1>NorthStar eCommerce</h1>
      <p class="muted">northstars.my · e.sales@northstars.my</p>
      <h2 style="font-size:16px;margin-top:18px">${lang === 'ar' ? 'بوليصة تجهيز / تعبئة' : 'Packing slip'} · ${esc(order.ref)}</h2>
      <p class="muted">${esc(order.at ? (parseAdminDate(order.at)?.toLocaleString('en-GB') ?? '') : '')}</p>
    </div>
    <div class="qr">${qrMarkup}</div>
  </div>
  <div class="box"><strong>${lang === 'ar' ? 'الشحن إلى' : 'Ship to'}</strong><br>${esc(address || '-')}</div>
  <table><thead><tr><th>${lang === 'ar' ? 'المنتج' : 'Item'}</th><th class="qty">${lang === 'ar' ? 'الكمية' : 'Qty'}</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="sign"><span>${lang === 'ar' ? 'توقيع المجهّز' : 'Packed by'}: ____________________</span><span>${new Date().toLocaleDateString('en-GB')}</span></div>
  <button class="noprint" onclick="window.print()" style="margin-top:24px;padding:8px 18px;border-radius:20px;border:0;background:#059669;color:#fff;font-weight:700;cursor:pointer">${lang === 'ar' ? 'طباعة' : 'Print'}</button>
</body></html>`);
  win.document.close();
}
