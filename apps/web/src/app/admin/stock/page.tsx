'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Edit, Plus, RefreshCw, Trash2, Download, History, AlertTriangle } from 'lucide-react';

import {
  AdminBadge,
  AdminShell,
  adminFetch,
  adminLogout,
  can,
  useAdminLang,
  useRequireAdmin
} from '@/components/admin/admin-shell';

const TR = {
  ar: {
    title: 'إدارة المخزون',
    subtitle: 'مراقبة وتعديل كميات المخزون للباقات والخدمات والمنتجات',
    addItem: 'إضافة عنصر مخزون',
    newItem: 'عنصر جديد',
    refresh: 'تحديث',
    id: 'المعرف',
    name: 'الاسم',
    type: 'النوع',
    quantity: 'الكمية',
    reserved: 'المحفوظ',
    available: 'متوفر',
    threshold: 'عتبة التنبيه',
    unitCost: 'تكلفة الوحدة',
    supplier: 'المورد',
    adjust: 'تعديل المخزون',
    edit: 'تعديل',
    save: 'حفظ',
    cancel: 'إلغاء',
    adjustmentType: 'نوع التغيير',
    changeQty: 'تغيير الكمية',
    reason: 'السبب',
    sale: 'بيع',
    restock: 'إعادة تخزين',
    adjustment: 'تعديل',
    refund: 'استرداد',
    submit: 'تأكيد التعديل',
    history: 'سجل الحركات',
    historyItem: 'العنصر',
    change: 'التغيير',
    by: 'بواسطة',
    when: 'التاريخ',
    loading: 'جاري التحميل...',
    noItems: 'لا توجد عناصر مخزون',
    noHistory: 'لا توجد حركات بعد',
    lowStock: 'مخزون منخفض',
    inStock: 'متوفر',
    outOfStock: 'نفد المخزون',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    package: 'باقة',
    service: 'خدمة',
    product: 'منتج',
    create: 'إنشاء العنصر',
    creating: 'جاري الإنشاء...',
    delete: 'حذف',
    deleteConfirm: 'حذف هذا العنصر نهائيًا مع سجل حركاته؟',
    export: 'تصدير CSV',
    dailyAlerts: 'تنبيه يومي بالمخزون المنخفض',
    lowStockAlertTitle: 'تنبيه المخزون المنخفض',
    lowStockAlertEmpty: 'لا توجد عناصر عند حد التنبيه'
  },
  en: {
    title: 'Stock Management',
    subtitle: 'Monitor and adjust stock quantities for packages, services, and products',
    addItem: 'Add Stock Item',
    newItem: 'New item',
    refresh: 'Refresh',
    id: 'ID',
    name: 'Name',
    type: 'Type',
    quantity: 'Quantity',
    reserved: 'Reserved',
    available: 'Available',
    threshold: 'Low Stock Threshold',
    unitCost: 'Unit Cost',
    supplier: 'Supplier',
    adjust: 'Adjust Stock',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    adjustmentType: 'Adjustment Type',
    changeQty: 'Quantity Change',
    reason: 'Reason',
    sale: 'Sale',
    restock: 'Restock',
    adjustment: 'Adjustment',
    refund: 'Refund',
    submit: 'Confirm Adjustment',
    history: 'Adjustment History',
    historyItem: 'Item',
    change: 'Change',
    by: 'By',
    when: 'Date',
    loading: 'Loading...',
    noItems: 'No stock items',
    noHistory: 'No adjustments yet',
    lowStock: 'Low Stock',
    inStock: 'In Stock',
    outOfStock: 'Out of Stock',
    error: 'An error occurred. Please try again.',
    package: 'Package',
    service: 'Service',
    product: 'Product',
    create: 'Create Item',
    creating: 'Creating...',
    delete: 'Delete',
    deleteConfirm: 'Permanently delete this item and its adjustment history?',
    export: 'Export CSV',
    dailyAlerts: 'Daily low-stock alerts',
    lowStockAlertTitle: 'Low stock alerts',
    lowStockAlertEmpty: 'No items at or below threshold'
  }
};

interface StockItem {
  id: string;
  name: string;
  type: string;
  quantity: number;
  reserved: number;
  low_stock_threshold: number;
  unit_cost?: number;
  supplier?: string;
}

interface Adjustment {
  id: string;
  stock_item_id: string;
  item_name?: string;
  change_type: string;
  quantity_change: number;
  reason?: string;
  performed_by_email?: string;
  created_at: string;
}

export default function AdminStock() {
  const router = useRouter();
  const [lang, setLang] = useAdminLang();
  const user = useRequireAdmin();
  const [items, setItems] = useState<StockItem[]>([]);
  const [history, setHistory] = useState<Adjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [adjustType, setAdjustType] = useState<'sale' | 'restock' | 'adjustment' | 'refund'>(
    'adjustment'
  );
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editThreshold, setEditThreshold] = useState('');
  const [editCost, setEditCost] = useState('');
  const [editSupplier, setEditSupplier] = useState('');
  const [creating, setCreating] = useState(false);
  const [newId, setNewId] = useState('');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'package' | 'service' | 'product'>('package');
  const [newQty, setNewQty] = useState('');
  const [newThreshold, setNewThreshold] = useState('5');
  const [newCost, setNewCost] = useState('');
  const [newSupplier, setNewSupplier] = useState('');
  const [saving, setSaving] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState<boolean | null>(null);

  const t = (key: keyof typeof TR.ar) => TR[lang][key];
  const canWrite = can(user, 'stock.create') || can(user, 'stock.update');
  const canAdjust = can(user, 'stock.adjust');
  const canDelete = can(user, 'stock.delete');

  const loadAll = () => {
    setLoading(true);
    setError('');
    Promise.all([
      adminFetch('/stock'),
      // Adjustment history is admin-only in the Worker.
      canWrite ? adminFetch('/stock/history?limit=100') : Promise.resolve(null),
      adminFetch('/alerts/low-stock')
    ])
      .then(async ([stockRes, historyRes, alertsRes]) => {
        if (stockRes.status === 401) {
          router.replace('/admin/login/');
          return;
        }
        const stockData = await stockRes.json();
        setItems(stockData.items || []);
        if (historyRes && historyRes.ok) {
          const historyData = await historyRes.json();
          setHistory(historyData.adjustments || []);
        }
        if (alertsRes.ok) {
          const alertsData = await alertsRes.json();
          setAlertsEnabled(Boolean(alertsData.enabled));
        }
      })
      .catch(() => setError(t('error')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!user) return;
    loadAll();
  }, [user]);

  const availableQty = (item: StockItem) => item.quantity - item.reserved;
  const lowStockItems = items.filter((i) => availableQty(i) <= i.low_stock_threshold);

  const toggleAlerts = async () => {
    if (alertsEnabled === null) return;
    const next = !alertsEnabled;
    setAlertsEnabled(next);
    try {
      const res = await adminFetch('/alerts/low-stock', {
        method: 'PUT',
        body: JSON.stringify({ enabled: next })
      });
      if (!res.ok) setAlertsEnabled(!next);
    } catch {
      setAlertsEnabled(!next);
    }
  };

  const startAdjust = (itemId: string) => {
    setAdjusting(itemId);
    setEditing(null);
    setAdjustType('adjustment');
    setAdjustQty('');
    setAdjustReason('');
  };

  const submitAdjust = async (itemId: string) => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/stock/adjust', {
        method: 'POST',
        body: JSON.stringify({
          stock_item_id: itemId,
          change_type: adjustType,
          quantity_change: parseInt(adjustQty, 10),
          reason: adjustReason
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      setAdjusting(null);
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item: StockItem) => {
    setEditing(item.id);
    setAdjusting(null);
    setEditName(item.name);
    setEditThreshold(String(item.low_stock_threshold));
    setEditCost(item.unit_cost == null ? '' : String(item.unit_cost));
    setEditSupplier(item.supplier || '');
  };

  const submitEdit = async (itemId: string) => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/stock/' + encodeURIComponent(itemId), {
        method: 'PUT',
        body: JSON.stringify({
          name: editName,
          low_stock_threshold: parseInt(editThreshold, 10) || 0,
          unit_cost: editCost === '' ? null : Number(editCost),
          supplier: editSupplier
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      setEditing(null);
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async (itemId: string) => {
    if (!confirm(t('deleteConfirm'))) return;
    setError('');
    try {
      const res = await adminFetch('/stock/' + encodeURIComponent(itemId), { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      loadAll();
    } catch {
      setError(t('error'));
    }
  };

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const res = await adminFetch('/stock', {
        method: 'POST',
        body: JSON.stringify({
          id: newId,
          name: newName,
          type: newType,
          quantity: parseInt(newQty, 10) || 0,
          low_stock_threshold: parseInt(newThreshold, 10) || 5,
          unit_cost: newCost === '' ? null : Number(newCost),
          supplier: newSupplier
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || t('error'));
        return;
      }
      setCreating(false);
      setNewId('');
      setNewName('');
      setNewQty('');
      setNewThreshold('5');
      setNewCost('');
      setNewSupplier('');
      loadAll();
    } catch {
      setError(t('error'));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    // Neutralise spreadsheet formulas in exported text cells.
    const esc = (v: unknown) => {
      const text = String(v == null ? '' : v);
      const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const rows = [
      [
        'id',
        'name',
        'type',
        'quantity',
        'reserved',
        'available',
        'threshold',
        'unit_cost',
        'supplier'
      ]
    ];
    items.forEach((i) =>
      rows.push([
        i.id,
        i.name,
        i.type,
        String(i.quantity),
        String(i.reserved),
        String(i.quantity - i.reserved),
        String(i.low_stock_threshold),
        i.unit_cost == null ? '' : String(i.unit_cost),
        i.supplier || ''
      ])
    );
    const BOM = String.fromCharCode(0xfeff);
    const NEWLINE = String.fromCharCode(13, 10);
    const csv = BOM + rows.map((r) => r.map(esc).join(',')).join(NEWLINE);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'northstar-stock-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  };

  const handleLogout = async () => {
    await adminLogout();
    router.replace('/admin/login/');
  };

  const typeLabel = (type: string) =>
    type === 'package' ? t('package') : type === 'service' ? t('service') : t('product');

  return (
    <AdminShell
      title={t('title')}
      icon={Box}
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
            {canWrite && (
              <button
                onClick={() => setCreating(!creating)}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> {t('addItem')}
              </button>
            )}
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> {t('refresh')}
            </button>
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl border border-line-soft bg-white px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> {t('export')}
            </button>
            {canWrite && (
              <label className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-ocean-600">
                <input
                  type="checkbox"
                  checked={alertsEnabled === true}
                  onChange={toggleAlerts}
                  disabled={alertsEnabled === null}
                  className="h-4 w-4 accent-emerald-600"
                />
                {t('dailyAlerts')}
              </label>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {creating && canWrite && (
          <form
            onSubmit={submitCreate}
            className="mb-6 bg-white rounded-2xl shadow-sm border border-line-soft p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label htmlFor="newStockId" className="mb-1.5 block text-xs font-bold text-ocean-500">
                {t('id')}
              </label>
              <input
                id="newStockId"
                required
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                placeholder="soya-250"
                dir="ltr"
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="newStockName"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('name')}
              </label>
              <input
                id="newStockName"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="newStockType"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('type')}
              </label>
              <select
                id="newStockType"
                value={newType}
                onChange={(e) => setNewType(e.target.value as 'package' | 'service' | 'product')}
                className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm"
              >
                <option value="package">{t('package')}</option>
                <option value="service">{t('service')}</option>
                <option value="product">{t('product')}</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="newStockQty"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('quantity')}
              </label>
              <input
                id="newStockQty"
                type="number"
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label
                htmlFor="newStockThreshold"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('threshold')}
              </label>
              <input
                id="newStockThreshold"
                type="number"
                value={newThreshold}
                onChange={(e) => setNewThreshold(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label
                htmlFor="newStockCost"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('unitCost')}
              </label>
              <input
                id="newStockCost"
                type="number"
                step="0.01"
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
                dir="ltr"
              />
            </div>
            <div>
              <label
                htmlFor="newStockSupplier"
                className="mb-1.5 block text-xs font-bold text-ocean-500"
              >
                {t('supplier')}
              </label>
              <input
                id="newStockSupplier"
                value={newSupplier}
                onChange={(e) => setNewSupplier(e.target.value)}
                className="w-full rounded-xl border border-line px-3 py-2.5 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold py-2.5 text-sm transition-colors disabled:opacity-60"
              >
                {saving ? t('creating') : t('create')}
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="flex-1 rounded-full border border-line text-emerald-600 font-bold text-sm py-2.5 hover:bg-emerald-50 transition-colors"
              >
                {t('cancel')}
              </button>
            </div>
          </form>
        )}

        <div className="mb-6 rounded-2xl border border-gold-400 bg-gold-50 p-4">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-gold-700">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {t('lowStockAlertTitle')} ({lowStockItems.length})
          </h3>
          {lowStockItems.length === 0 ? (
            <p className="text-xs text-gold-700/70">{t('lowStockAlertEmpty')}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {lowStockItems.map((item) => (
                <span
                  key={item.id}
                  className="rounded-full border border-gold-400 bg-white px-3 py-1 text-xs font-bold text-gold-700"
                >
                  {item.name} ·{' '}
                  <span dir="ltr">
                    {availableQty(item)}/{item.low_stock_threshold}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-line-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('id')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('name')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('type')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('quantity')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('available')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold">
                    {t('threshold')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-bold text-start">
                    {t('adjust')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-ocean-400">
                      {t('loading')}
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-ocean-400">
                      {t('noItems')}
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const avail = availableQty(item);
                    const isLow = avail <= item.low_stock_threshold && avail > 0;
                    const isOut = avail <= 0;
                    const isAdjusting = adjusting === item.id;
                    const isEditing = editing === item.id;
                    return (
                      <tr
                        key={item.id}
                        className={
                          isOut ? 'bg-red-50' : isLow ? 'bg-gold-50' : 'hover:bg-emerald-50'
                        }
                      >
                        <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                          {item.id}
                        </td>
                        <td className="px-4 py-3 text-ocean-700">
                          <div className="font-bold">{item.name}</div>
                          <div className="text-xs text-ocean-400">{typeLabel(item.type)}</div>
                        </td>
                        <td className="px-4 py-3">
                          <AdminBadge tone={isOut ? 'red' : isLow ? 'gold' : 'emerald'}>
                            {isOut ? t('outOfStock') : isLow ? t('lowStock') : t('inStock')}
                          </AdminBadge>
                        </td>
                        <td className="px-4 py-3 font-bold text-ocean-800" dir="ltr">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-3 font-bold" dir="ltr">
                          {avail}
                        </td>
                        <td className="px-4 py-3" dir="ltr">
                          {item.low_stock_threshold}
                        </td>
                        <td className="px-4 py-3">
                          {isAdjusting ? (
                            <div className="p-3 space-y-2 min-w-[220px]">
                              <select
                                value={adjustType}
                                onChange={(e) =>
                                  setAdjustType(
                                    e.target.value as 'sale' | 'restock' | 'adjustment' | 'refund'
                                  )
                                }
                                className="w-full rounded-lg border border-line px-3 py-2 text-sm bg-white"
                              >
                                <option value="adjustment">{t('adjustment')}</option>
                                <option value="restock">{t('restock')}</option>
                                <option value="sale">{t('sale')}</option>
                                <option value="refund">{t('refund')}</option>
                              </select>
                              <input
                                type="number"
                                value={adjustQty}
                                onChange={(e) => setAdjustQty(e.target.value)}
                                placeholder={t('changeQty')}
                                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                                dir="ltr"
                              />
                              <input
                                type="text"
                                value={adjustReason}
                                onChange={(e) => setAdjustReason(e.target.value)}
                                placeholder={t('reason')}
                                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => submitAdjust(item.id)}
                                  disabled={!parseInt(adjustQty, 10) || !adjustReason}
                                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-2 rounded-lg transition-colors disabled:opacity-50"
                                >
                                  {t('submit')}
                                </button>
                                <button
                                  onClick={() => setAdjusting(null)}
                                  className="flex-1 border border-line text-emerald-600 font-bold text-sm py-2 rounded-lg hover:bg-emerald-50 transition-colors"
                                >
                                  {t('cancel')}
                                </button>
                              </div>
                            </div>
                          ) : isEditing ? (
                            <div className="p-3 space-y-2 min-w-[220px]">
                              <input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder={t('name')}
                                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                              />
                              <input
                                type="number"
                                value={editThreshold}
                                onChange={(e) => setEditThreshold(e.target.value)}
                                placeholder={t('threshold')}
                                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                                dir="ltr"
                              />
                              <input
                                type="number"
                                step="0.01"
                                value={editCost}
                                onChange={(e) => setEditCost(e.target.value)}
                                placeholder={t('unitCost')}
                                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                                dir="ltr"
                              />
                              <input
                                value={editSupplier}
                                onChange={(e) => setEditSupplier(e.target.value)}
                                placeholder={t('supplier')}
                                className="w-full rounded-lg border border-line px-3 py-2 text-sm"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => submitEdit(item.id)}
                                  disabled={saving}
                                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-2 rounded-lg transition-colors disabled:opacity-50"
                                >
                                  {t('save')}
                                </button>
                                <button
                                  onClick={() => setEditing(null)}
                                  className="flex-1 border border-line text-emerald-600 font-bold text-sm py-2 rounded-lg hover:bg-emerald-50 transition-colors"
                                >
                                  {t('cancel')}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              {canAdjust && (
                                <button
                                  onClick={() => startAdjust(item.id)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50 transition-colors"
                                >
                                  <Edit className="h-3.5 w-3.5" aria-hidden="true" /> {t('adjust')}
                                </button>
                              )}
                              {canWrite && (
                                <button
                                  onClick={() => startEdit(item)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-soft bg-white px-3 py-2 text-xs font-bold text-ocean-600 hover:bg-ocean-50 transition-colors"
                                >
                                  {t('edit')}
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => deleteItem(item.id)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />{' '}
                                  {t('delete')}
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {canWrite && (
          <div className="mt-8 bg-white rounded-2xl shadow-sm border border-line-soft overflow-hidden">
            <div className="p-6 border-b border-line-soft flex items-center gap-2">
              <History className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <h3 className="font-display font-bold text-lg text-ocean-700">{t('history')}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sand-100 text-ocean-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('when')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('historyItem')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('adjustmentType')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold">
                      {t('change')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('reason')}
                    </th>
                    <th scope="col" className="px-4 py-3 font-bold text-start">
                      {t('by')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-ocean-400">
                        {t('noHistory')}
                      </td>
                    </tr>
                  ) : (
                    history.map((h) => (
                      <tr key={h.id} className="hover:bg-emerald-50">
                        <td className="px-4 py-3 text-ocean-600" dir="ltr">
                          {new Date(h.created_at + 'Z').toLocaleString(
                            lang === 'ar' ? 'ar-SA' : 'en-US'
                          )}
                        </td>
                        <td className="px-4 py-3 text-ocean-700">
                          {h.item_name || h.stock_item_id}
                        </td>
                        <td className="px-4 py-3">
                          <AdminBadge
                            tone={
                              h.change_type === 'sale'
                                ? 'ocean'
                                : h.change_type === 'refund'
                                  ? 'red'
                                  : 'emerald'
                            }
                          >
                            {h.change_type === 'sale'
                              ? t('sale')
                              : h.change_type === 'restock'
                                ? t('restock')
                                : h.change_type === 'refund'
                                  ? t('refund')
                                  : t('adjustment')}
                          </AdminBadge>
                        </td>
                        <td
                          className={`px-4 py-3 font-bold ${h.quantity_change >= 0 ? 'text-emerald-600' : 'text-red-600'}`}
                          dir="ltr"
                        >
                          {h.quantity_change > 0 ? '+' : ''}
                          {h.quantity_change}
                        </td>
                        <td className="px-4 py-3 text-ocean-500">{h.reason || '-'}</td>
                        <td className="px-4 py-3 text-ocean-500" dir="ltr">
                          {h.performed_by_email || '-'}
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
    </AdminShell>
  );
}
