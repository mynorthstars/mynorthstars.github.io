'use client';

import { useState } from 'react';

import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { checkoutStoreCart } from '@/lib/store-api';
import { useStoreCart } from '@/lib/store-cart';
import { trackEvent } from '@/lib/analytics';

/** Worker error codes → Arabic source strings (translated by the dictionary). */
const ERROR_MESSAGES: Record<string, string> = {
  out_of_stock: 'أحد المنتجات نفد من المخزون، عدّلوا السلة.',
  unknown_item: 'أحد المنتجات لم يعد متوفرًا، عدّلوا السلة.',
  checkout_not_configured: 'الدفع غير مهيأ حاليًا.',
  network: 'تعذّر الاتصال، حاولوا مرة أخرى.',
  invalid_item: 'كمية غير صالحة.',
  empty_cart: 'السلة فارغة.',
  discount_invalid: 'رمز الخصم غير صالح.',
  discount_expired: 'انتهت صلاحية رمز الخصم.',
  discount_exhausted: 'تم استخدام رمز الخصم بالكامل.',
  discount_min_subtotal: 'الحد الأدنى للطلب لاستخدام الخصم لم يتحقق.',
  invalid_email: 'يرجى إدخال بريد إلكتروني صحيح.',
  customer_blocked: 'تعذّر إتمام الطلب، يرجى التواصل مع خدمة العملاء.',
  item_unavailable: 'أحد المنتجات لم يعد متوفرًا، عدّلوا السلة.',
  invalid_amount: 'تعذّر حساب المبلغ، حاولوا مرة أخرى.'
};
const DEFAULT_ERROR = 'تعذّر بدء الدفع، حاولوا مرة أخرى.';

/**
 * The cart summary under the product grid. Checking out sends only variant ids
 * and quantities – the Worker re-prices everything from D1, validates the
 * discount and reserves stock.
 */
export function StoreCartPanel({ locale }: { locale: Locale }) {
  const cart = useStoreCart();
  const t = (source: string) => translate(source, locale);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [agree, setAgree] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (cart.lines.length === 0) return null;

  const checkout = async () => {
    if (busy) return;
    if (!agree) {
      setError(t('يرجى الموافقة على الشروط وسياسة الخصوصية.'));
      return;
    }
    setBusy(true);
    setError('');
    trackEvent('begin_checkout', {
      value: cart.subtotalMyr,
      currency: 'MYR',
      item_id: cart.lines[0]?.variantId || '',
      item_name: cart.lines[0]?.name || '',
      category: 'store',
      quantity: cart.count
    });
    const result = await checkoutStoreCart(
      cart.lines.map((line) => ({ variantId: line.variantId, quantity: line.quantity })),
      email,
      phone,
      discountCode.trim(),
      marketing
    );
    if (result.ok) {
      // Only ever redirect to Stripe: a unexpected URL must not become an
      // open redirect out of the storefront.
      if (/^https:\/\/(checkout\.)?stripe\.com\//.test(result.url || '')) {
        window.location.href = result.url;
        return;
      }
      setError(t(DEFAULT_ERROR));
      setBusy(false);
      return;
    }
    setError(t(ERROR_MESSAGES[result.error] || DEFAULT_ERROR));
    setBusy(false);
  };

  return (
    <section id="cart" className="rounded-2xl border border-emerald-100 bg-white p-7 md:p-8">
      <h2 className="mb-5 flex items-center gap-2 font-display text-2xl font-bold text-ocean-700">
        <ShoppingBag className="h-6 w-6 text-emerald-600" aria-hidden="true" />
        {t('السلة')}
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-sm font-bold text-emerald-700">
          {cart.count}
        </span>
      </h2>
      <ul className="divide-y divide-emerald-50">
        {cart.lines.map((line) => (
          <li key={line.variantId} className="flex flex-wrap items-center gap-3 py-3">
            <span className="min-w-40 flex-1 text-sm font-bold text-ocean-700">{t(line.name)}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => cart.setQuantity(line.variantId, line.quantity - 1)}
                aria-label={t('أنقص الكمية')}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-sm font-bold text-ocean-800" dir="ltr">
                {line.quantity}
              </span>
              <button
                type="button"
                onClick={() => cart.setQuantity(line.variantId, line.quantity + 1)}
                aria-label={t('زد الكمية')}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <span className="w-24 text-end text-sm font-bold text-emerald-600" dir="ltr">
              {(line.priceMyr * line.quantity).toFixed(2)} {t('ر.م')}
            </span>
            <button
              type="button"
              onClick={() => cart.remove(line.variantId)}
              aria-label={t('إزالة')}
              className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between border-t border-emerald-50 pt-4">
        <span className="text-sm font-bold text-ocean-600">{t('المجموع الفرعي')}</span>
        <span className="font-display text-xl font-black text-emerald-600" dir="ltr">
          {cart.subtotalMyr.toFixed(2)} {t('ر.م')}
        </span>
      </div>
      <p className="mt-1 text-xs text-ocean-400">
        {t('الشحن يُحسب عند الدفع: ١٠ ر.م داخل ماليزيا، ٣٠ ر.م دوليًا.')}{' '}
        {t('المجموع تقديري ويُحتسب نهائيًا عند الدفع.')}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('البريد الإلكتروني (لتتبع الطلب)')}
          aria-label={t('البريد الإلكتروني (لتتبع الطلب)')}
          autoComplete="email"
          dir="ltr"
          className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
        />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t('الجوال (اختياري)')}
          aria-label={t('الجوال (اختياري)')}
          autoComplete="tel"
          dir="ltr"
          className="rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
        />
      </div>
      <input
        value={discountCode}
        onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
        placeholder={t('رمز الخصم')}
        aria-label={t('رمز الخصم')}
        dir="ltr"
        className="mt-3 w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
      />
      <div className="mt-3 space-y-2">
        <label className="flex items-start gap-2 text-xs text-ocean-500">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-emerald-600"
          />
          {t('أوافق على الشروط وسياسة الخصوصية')}
        </label>
        <label className="flex items-start gap-2 text-xs text-ocean-500">
          <input
            type="checkbox"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-emerald-600"
          />
          {t('أرغب باستلام العروض والمنتجات الجديدة عبر البريد الإلكتروني')}
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={checkout}
        disabled={busy}
        className="mt-4 w-full rounded-full bg-emerald-600 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
      >
        {busy ? t('جارٍ تجهيز الدفع...') : t('إتمام الشراء')}
      </button>
    </section>
  );
}
