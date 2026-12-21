'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Edit, RefreshCw } from 'lucide-react';

const API_BASE = 'https://northstars.my/api/admin';

const TR = {
  ar: {
    title: 'إدارة المخزون',
    subtitle: 'مراقبة وتعديل quantities المخزون للباقات والخدمات والمنتجات',
    addItem: 'إضافة عنصر مخزون',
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
    adjustmentType: 'نوع التغيير',
    changeQty: 'تغيير الكمية',
    reason: 'السبب',
    sale: 'بيع',
    restock: 'إعادة تخزين',
    adjustment: 'تعديل',
    refund: 'استرداد',
    submit: 'تأكيد التعديل',
    loading: 'جاري التحميل...',
    noItems: 'لا توجد عناصر مخزون',
    lowStock: 'مخزون منخفض',
    inStock: 'متوفر',
    outOfStock: 'نفد المخزون',
    backToDashboard: 'العودة إلى لوحة التحكم',
    logout: 'تسجيل الخروج',
    error: 'حدث خطأ، يُرجى المحاولة مرة أخرى.',
    package: 'باقة',
    service: 'خدمة',
    product: 'منتج'
  },
  en: {
    title: 'Stock Management',
    subtitle: 'Monitor and adjust stock quantities for packages, services, and products',
    addItem: 'Add Stock Item',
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
    adjustmentType: 'Adjustment Type',
    changeQty: 'Quantity Change',
    reason: 'Reason',
    sale: 'Sale',
    restock: 'Restock',
    adjustment: 'Adjustment',
    refund: 'Refund',
    submit: 'Confirm Adjustment',
    loading: 'Loading...',
    noItems: 'No stock items',
    lowStock: 'Low Stock',
    inStock: 'In Stock',
    outOfStock: 'Out of Stock',
    backToDashboard: 'Back to dashboard',
    logout: 'Logout',
    error: 'An error occurred. Please try again.',
    package: 'Package',
    service: 'Service',
    product: 'Product'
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

export default function AdminStock() {
  const router = useRouter();
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [adjustType, setAdjustType] = useState<'sale' | 'restock' | 'adjustment' | 'refund'>(
    'adjustment'
  );
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const t = (key: keyof typeof TR.ar) => TR[lang][key];

  useEffect(() => {
    const token = localStorage.getItem('ns_admin_token');
    if (!token) {
      router.replace('/admin/login/');
      return;
    }
    fetch(`${API_BASE}/stock`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem('ns_admin_token');
          localStorage.removeItem('ns_admin_user');
          router.replace('/admin/login/');
          return;
        }
        return res.json();
      })
      .then((data) => setItems(data.items || []))
      .catch((err) => setError(err instanceof Error ? err.message : t('error')))
      .finally(() => setLoading(false));
  }, []);

  const refresh = () => {
    setLoading(true);
    const token = localStorage.getItem('ns_admin_token');
    fetch(`${API_BASE}/stock`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => setItems(data.items || []))
      .finally(() => setLoading(false));
  };

  const availableQty = (item: StockItem) => item.quantity - item.reserved;

  const startAdjust = (itemId: string) => {
    setAdjusting(itemId);
    setAdjustType('adjustment');
    setAdjustQty('');
    setAdjustReason('');
  };

  const cancelAdjust = () => {
    setAdjusting(null);
  };

  const submitAdjust = async (itemId: string) => {
    const token = localStorage.getItem('ns_admin_token');
    try {
      const res = await fetch(`${API_BASE}/stock/adjust`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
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
      refresh();
    } catch {
      setError(t('error'));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ns_admin_token');
    localStorage.removeItem('ns_admin_user');
    router.replace('/admin/login/');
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
              <Box className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display font-bold text-lg text-sand-100">{t('title')}</h1>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setLang('ar')}
              className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
                lang === 'ar'
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-white text-ocean-600 border-emerald-200'
              }`}
            >
              AR
            </button>
            <button
              onClick={() => setLang('en')}
              className={`px-3 py-1.5 rounded font-bold text-sm border transition-colors ${
                lang === 'en'
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                  : 'bg-white text-ocean-600 border-emerald-200'
              }`}
            >
              EN
            </button>
            <button
              onClick={refresh}
              className="px-4 py-2 rounded-lg border border-emerald-200 bg-white text-emerald-600 font-bold text-sm hover:bg-emerald-50 transition-colors"
            >
              <RefreshCw className="h-4 w-4 mr-2" aria-hidden="true" />
              {t('refresh')}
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
          <a
            href="/admin/dashboard/"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm px-5 py-2.5 transition-colors"
          >
            {t('backToDashboard')}
          </a>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold">
            {error}
          </div>
        )}

        {/* Stock table */}
        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand-100 text-ocean-600">
                <tr>
                  <th className="px-4 py-3 font-bold">{t('id')}</th>
                  <th className="px-4 py-3 font-bold">{t('name')}</th>
                  <th className="px-4 py-3 font-bold">{t('type')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('quantity')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('available')}</th>
                  <th className="px-4 py-3 font-bold dir-ltr">{t('threshold')}</th>
                  <th className="px-4 py-3 font-bold">{t('adjust')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {items.length === 0 ? (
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
                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-emerald-50 ${isOut ? 'bg-red-50' : isLow ? 'bg-gold-50' : ''}`}
                      >
                        <td className="px-4 py-3 font-bold text-ocean-800 dir-ltr">{item.id}</td>
                        <td className="px-4 py-3 text-ocean-700">
                          <div className="font-bold">{item.name}</div>
                          <div className="text-xs text-ocean-400">
                            {item.type === 'package'
                              ? t('package')
                              : item.type === 'service'
                                ? t('service')
                                : t('product')}
                          </div>
                        </td>
                        <td className="px-4 py-3 dir-ltr">
                          <span
                            className={`font-bold text-xs px-2 py-0.5 rounded ${
                              isOut
                                ? 'bg-red-100 text-red-700'
                                : isLow
                                  ? 'bg-gold-100 text-gold-700'
                                  : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {isOut ? t('outOfStock') : isLow ? t('lowStock') : t('inStock')}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-ocean-800 dir-ltr">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-3 font-bold dir-ltr">{avail}</td>
                        <td className="px-4 py-3 dir-ltr">{item.low_stock_threshold}</td>
                        <td className="px-4 py-3">
                          {isAdjusting ? (
                            <div className="p-3 space-y-2">
                              <select
                                value={adjustType}
                                onChange={(e) =>
                                  setAdjustType(
                                    e.target.value as 'sale' | 'restock' | 'adjustment' | 'refund'
                                  )
                                }
                                className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm bg-white"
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
                                className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm dir-ltr"
                              />
                              <input
                                type="text"
                                value={adjustReason}
                                onChange={(e) => setAdjustReason(e.target.value)}
                                placeholder={t('reason')}
                                className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => submitAdjust(item.id)}
                                  disabled={!adjustQty || !adjustReason}
                                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-2 rounded-lg transition-colors"
                                >
                                  {t('submit')}
                                </button>
                                <button
                                  onClick={cancelAdjust}
                                  className="flex-1 border border-emerald-200 text-emerald-600 font-bold text-sm py-2 rounded-lg hover:bg-emerald-50 transition-colors"
                                >
                                  إلغاء
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => startAdjust(item.id)}
                              className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-600 hover:bg-emerald-50 transition-colors"
                            >
                              <Edit className="h-4 w-4" aria-hidden="true" />
                              {t('adjust')}
                            </button>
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
      </div>
    </main>
  );
}
