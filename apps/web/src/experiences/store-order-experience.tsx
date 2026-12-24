'use client';

import { useEffect, useState } from 'react';

import { CheckCircle2, Clock, Package, Printer, Truck, XCircle } from 'lucide-react';

import { translate, type Locale } from '@northstars/i18n';

import { QrCodeView } from '@/components/corporate/qr-code';

import { trackEvent } from '@/lib/analytics';
import {
  fetchStoreOrder,
  requestOrderReturn,
  submitOrderReview,
  type StoreOrder,
  type StoreOrderItem
} from '@/lib/store-api';

type Phase = 'idle' | 'loading' | 'found' | 'not-found' | 'email-mismatch' | 'error';

const RETURN_REASONS = [
  { code: 'damaged', label: 'تالف' },
  { code: 'wrong_item', label: 'منتج خاطئ' },
  { code: 'not_received', label: 'لم يصل' },
  { code: 'changed_mind', label: 'غيّرت رأيي' },
  { code: 'other', label: 'سبب آخر' }
];

/**
 * Store order page: the post-payment confirmation (Stripe redirects here with
 * ?session_id=) and the buyer's tracking page (?ref= + email, or the lookup
 * form), with the invoice, return requests and product reviews. The Worker is
 * the only source of truth – nothing is trusted from the URL except the key.
 */
export function StoreOrderExperience({ locale }: { locale: Locale }) {
  const t = (source: string) => translate(source, locale);
  const [phase, setPhase] = useState<Phase>('idle');
  const [order, setOrder] = useState<StoreOrder | null>(null);
  const [ref, setRef] = useState('');
  const [email, setEmail] = useState('');

  // Inline action forms (one item at a time): return or review.
  const [actionItem, setActionItem] = useState<string | null>(null);
  const [actionKind, setActionKind] = useState<'return' | 'review'>('return');
  const [reasonCode, setReasonCode] = useState('damaged');
  const [reasonQty, setReasonQty] = useState('1');
  const [reasonNote, setReasonNote] = useState('');
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionFlash, setActionFlash] = useState('');

  const lookup = async (params: { sessionId?: string; ref?: string; email?: string }) => {
    setPhase('loading');
    const result = await fetchStoreOrder(params);
    if (result.order) {
      setOrder(result.order);
      setPhase('found');
    } else if (result.error === 'email_mismatch') {
      setPhase('email-mismatch');
    } else if (result.error === 'not_found') {
      setPhase('not-found');
    } else {
      setPhase('error');
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id') || '';
    const refParam = params.get('ref') || '';
    const emailParam = params.get('email') || '';
    if (refParam) setRef(refParam);
    if (emailParam) setEmail(emailParam);
    if (sessionId) void lookup({ sessionId });
    else if (refParam && emailParam) void lookup({ ref: refParam, email: emailParam });
  }, []);

  // Purchase conversion (once per order, consent-gated; forwarded to GA4/Meta).
  useEffect(() => {
    if (!order || order.paymentStatus !== 'paid') return;
    const key = 'ns_purchase_' + order.ref;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, '1');
    } catch {
      /* storage blocked – still report once for this page view */
    }
    const currency = order.currency || 'MYR';
    if (order.items.length === 0) {
      trackEvent('purchase', {
        transaction_id: order.ref,
        value: order.totalCents / 100,
        currency,
        category: 'store'
      });
      return;
    }
    for (const item of order.items) {
      trackEvent('purchase', {
        transaction_id: order.ref,
        value: item.lineTotalCents / 100,
        currency,
        item_id: item.variantId || item.productId || item.sku,
        item_name: item.name,
        category: 'store',
        quantity: item.quantity
      });
    }
  }, [order]);

  const openAction = (kind: 'return' | 'review', item: StoreOrderItem) => {
    setActionItem(item.id);
    setActionKind(kind);
    setReasonCode('damaged');
    setReasonQty('1');
    setReasonNote('');
    setReviewRating('5');
    setReviewTitle('');
    setReviewBody('');
    setActionFlash('');
  };

  const submitReturn = async (item: StoreOrderItem) => {
    if (!order || actionBusy) return;
    setActionBusy(true);
    setActionFlash('');
    const result = await requestOrderReturn({
      ref: order.ref,
      email: order.email,
      itemId: item.id,
      quantity: parseInt(reasonQty, 10) || 1,
      reasonCode,
      reason: reasonNote
    });
    setActionFlash(
      result.ok ? t('تم استلام طلب الإرجاع وسيتواصل معكم الفريق.') : t('تعذّر إرسال الطلب.')
    );
    if (result.ok) {
      setActionItem(null);
      // Show the new return immediately (status list is server-side).
      const refreshed = await fetchStoreOrder({ ref: order.ref, email: order.email });
      if (refreshed.order) setOrder(refreshed.order);
    }
    setActionBusy(false);
  };

  const submitReview = async (item: StoreOrderItem) => {
    if (!order || actionBusy || !item.productId) return;
    setActionBusy(true);
    setActionFlash('');
    const result = await submitOrderReview({
      productId: item.productId,
      orderRef: order.ref,
      email: order.email,
      rating: parseInt(reviewRating, 10) || 5,
      title: reviewTitle,
      body: reviewBody
    });
    setActionFlash(result.ok ? t('شكرًا! سيظهر التقييم بعد المراجعة.') : t('تعذّر إرسال الطلب.'));
    if (result.ok) setActionItem(null);
    setActionBusy(false);
  };

  const statusInfo = order
    ? order.status === 'cancelled'
      ? { icon: XCircle, tone: 'text-red-600 bg-red-50', label: 'ملغي' }
      : order.status === 'refunded' || order.paymentStatus === 'refunded'
        ? { icon: XCircle, tone: 'text-gold-600 bg-gold-50', label: 'مسترجع' }
        : order.paymentStatus !== 'paid'
          ? { icon: Clock, tone: 'text-gold-600 bg-gold-50', label: 'بانتظار الدفع' }
          : order.fulfillmentStatus === 'delivered'
            ? { icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50', label: 'تم التسليم' }
            : order.fulfillmentStatus === 'shipped'
              ? { icon: Truck, tone: 'text-emerald-600 bg-emerald-50', label: 'تم الشحن' }
              : {
                  icon: Package,
                  tone: 'text-emerald-600 bg-emerald-50',
                  label: 'تم الدفع – قيد التجهيز'
                }
    : null;

  const money = (cents: number) =>
    ((cents || 0) / 100).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  const paid = order ? order.paymentStatus === 'paid' : false;
  const trackingUrl = order
    ? 'https://northstars.my/ecommerce/order/?ref=' +
      encodeURIComponent(order.ref) +
      (order.email ? '&email=' + encodeURIComponent(order.email) : '')
    : '';
  const returnStatusLabel = (status: string) =>
    status === 'approved'
      ? 'موافق عليه'
      : status === 'rejected'
        ? 'مرفوض'
        : status === 'received'
          ? 'مستلم'
          : status === 'refunded'
            ? 'مسترجع'
            : 'مطلوب';

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 font-display text-3xl font-extrabold text-ocean-700">
        {t('متابعة الطلب')}
      </h1>

      {phase === 'idle' ||
      phase === 'not-found' ||
      phase === 'email-mismatch' ||
      phase === 'error' ? (
        <div className="rounded-2xl border border-emerald-100 bg-white p-7">
          <p className="mb-4 text-sm text-ocean-500">
            {t('ادخلوا رقم الطلب والبريد الإلكتروني لعرض حالة طلبكم.')}
          </p>
          {phase === 'not-found' && (
            <p role="alert" className="mb-3 text-sm font-bold text-red-600">
              {t('لم نجد هذا الطلب.')}
            </p>
          )}
          {phase === 'email-mismatch' && (
            <p role="alert" className="mb-3 text-sm font-bold text-red-600">
              {t('البريد الإلكتروني لا يطابق الطلب.')}
            </p>
          )}
          {phase === 'error' && (
            <p role="alert" className="mb-3 text-sm font-bold text-red-600">
              {t('تعذّر التحقق من الطلب، حاولوا مرة أخرى.')}
            </p>
          )}
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void lookup({ ref, email });
            }}
          >
            <div>
              <label htmlFor="orderRef" className="mb-1.5 block text-xs font-bold text-ocean-500">
                {t('رقم الطلب')}
              </label>
              <input
                id="orderRef"
                required
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                placeholder="NS-S-…"
                dir="ltr"
                className="w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="orderEmail" className="mb-1.5 block text-xs font-bold text-ocean-500">
                {t('البريد الإلكتروني')}
              </label>
              <input
                id="orderEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-emerald-200 px-4 py-2.5 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-emerald-600 py-3 font-display font-bold text-white transition-colors hover:bg-emerald-700"
            >
              {t('تحقق')}
            </button>
          </form>
        </div>
      ) : null}

      {phase === 'loading' ? (
        <div className="rounded-2xl border border-emerald-100 bg-white p-10 text-center">
          <Clock className="mx-auto mb-3 h-8 w-8 animate-pulse text-gold-500" aria-hidden="true" />
          <p className="text-sm text-ocean-500">{t('جارٍ التحقق...')}</p>
        </div>
      ) : null}

      {phase === 'found' && order && statusInfo ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-100 bg-white p-7">
            <div className="mb-4 flex items-center gap-3">
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-full ${statusInfo.tone}`}
              >
                <statusInfo.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-lg font-bold text-ocean-700">
                  {t(statusInfo.label)}
                </p>
                <p className="text-sm text-ocean-400" dir="ltr">
                  {order.ref}
                  {order.at ? ' · ' + new Date(order.at).toLocaleString(locale) : ''}
                </p>
              </div>
              <div className="ms-auto hidden text-center sm:block">
                <QrCodeView text={trackingUrl} size={72} label={t('امسحوا لمتابعة الطلب')} />
                <p className="mt-1 max-w-20 text-[10px] leading-tight text-ocean-400">
                  {t('امسحوا لمتابعة الطلب')}
                </p>
              </div>
            </div>

            <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-ocean-400">
              {t('المنتجات')}
            </h2>
            <ul className="divide-y divide-emerald-50">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-ocean-700">
                    {t(item.name)} <span className="text-ocean-400">×{item.quantity}</span>
                  </span>
                  <span className="font-bold text-ocean-800" dir="ltr">
                    {money(item.lineTotalCents)} {t('ر.م')}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-1 border-t border-emerald-50 pt-3 text-sm">
              <div className="flex justify-between text-ocean-500">
                <span>{t('الشحن')}</span>
                <span dir="ltr">
                  {money(order.shippingCents)} {t('ر.م')}
                </span>
              </div>
              <div className="flex justify-between font-bold text-ocean-800">
                <span>{t('الإجمالي')}</span>
                <span dir="ltr">
                  {money(order.totalCents)} {t('ر.م')}
                </span>
              </div>
            </div>

            {order.shipping && (order.shipping.line1 || order.shipping.city) ? (
              <div className="mt-4 rounded-xl bg-sand-50 p-3">
                <p className="mb-1 text-xs font-bold text-ocean-400">{t('عنوان الشحن')}</p>
                <p className="text-sm text-ocean-600" dir="ltr">
                  {[
                    order.shipping.name,
                    order.shipping.line1,
                    order.shipping.line2,
                    order.shipping.city,
                    order.shipping.state,
                    order.shipping.postalCode,
                    order.shipping.country
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            ) : null}
          </div>

          {order.shipments.length > 0 ? (
            <div className="rounded-2xl border border-emerald-100 bg-white p-7">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-ocean-400">
                {t('تتبع الشحنة')}
              </h2>
              <ul className="space-y-2">
                {order.shipments.map((shipment) => (
                  <li key={shipment.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <Truck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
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
                        className="font-bold text-emerald-700 underline-offset-2 hover:underline"
                      >
                        {t('تتبع الشحنة')}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {order.returns && order.returns.length > 0 ? (
            <div className="rounded-2xl border border-emerald-100 bg-white p-7">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-ocean-400">
                {t('المرتجعات')}
              </h2>
              <ul className="divide-y divide-emerald-50">
                {order.returns.map((ret) => (
                  <li
                    key={ret.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                  >
                    <span className="text-ocean-700">
                      {t(ret.itemName)} <span className="text-ocean-400">×{ret.quantity}</span>
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        ret.status === 'rejected'
                          ? 'bg-red-50 text-red-600'
                          : ret.status === 'requested'
                            ? 'bg-gold-50 text-gold-600'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {t(returnStatusLabel(ret.status))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {paid ? (
            <div className="rounded-2xl border border-emerald-100 bg-white p-7">
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-ocean-400">
                {t('الإرجاع والتقييم')}
              </h2>
              <ul className="space-y-3">
                {order.items.map((item) => (
                  <li key={item.id} className="rounded-xl border border-emerald-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm text-ocean-700">
                        {t(item.name)} <span className="text-ocean-400">×{item.quantity}</span>
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {item.productId && (
                          <button
                            type="button"
                            onClick={() => openAction('review', item)}
                            className="rounded-lg border border-ocean-100 bg-white px-3 py-1.5 text-xs font-bold text-ocean-600 hover:bg-ocean-50"
                          >
                            {t('أضف تقييمًا')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openAction('return', item)}
                          className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                        >
                          {t('طلب إرجاع')}
                        </button>
                      </div>
                    </div>

                    {actionItem === item.id && actionKind === 'return' && (
                      <div className="mt-3 space-y-2 border-t border-emerald-50 pt-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <select
                            value={reasonCode}
                            onChange={(e) => setReasonCode(e.target.value)}
                            aria-label={t('سبب الإرجاع')}
                            className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
                          >
                            {RETURN_REASONS.map((r) => (
                              <option key={r.code} value={r.code}>
                                {t(r.label)}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min="1"
                            max={item.quantity}
                            value={reasonQty}
                            onChange={(e) => setReasonQty(e.target.value)}
                            aria-label={t('الكمية')}
                            dir="ltr"
                            className="rounded-lg border border-emerald-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <input
                          value={reasonNote}
                          onChange={(e) => setReasonNote(e.target.value)}
                          placeholder={t('ملاحظة (اختياري)')}
                          className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => submitReturn(item)}
                          disabled={actionBusy}
                          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {t('إرسال الطلب')}
                        </button>
                      </div>
                    )}

                    {actionItem === item.id && actionKind === 'review' && (
                      <div className="mt-3 space-y-2 border-t border-emerald-50 pt-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-ocean-500">{t('التقييم')}</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(String(star))}
                              aria-label={t('التقييم') + ' ' + star}
                              className={`text-lg leading-none ${
                                star <= (parseInt(reviewRating, 10) || 0)
                                  ? 'text-gold-500'
                                  : 'text-sand-200'
                              }`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                        <input
                          value={reviewTitle}
                          onChange={(e) => setReviewTitle(e.target.value)}
                          placeholder={t('عنوان التقييم')}
                          className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm"
                        />
                        <textarea
                          value={reviewBody}
                          onChange={(e) => setReviewBody(e.target.value)}
                          placeholder={t('رأيكم')}
                          rows={3}
                          className="w-full rounded-lg border border-emerald-200 px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => submitReview(item)}
                          disabled={actionBusy}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                        >
                          {t('إرسال')}
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {actionFlash && (
                <p className="mt-3 text-sm font-bold text-ocean-600">{actionFlash}</p>
              )}
            </div>
          ) : null}

          {paid ? (
            <div className="rounded-2xl border border-emerald-100 bg-white p-7" id="invoice">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wide text-ocean-400">
                  {t('الفاتورة')}
                </h2>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 print:hidden"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" /> {t('طباعة')}
                </button>
              </div>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2 text-xs text-ocean-500">
                <div>
                  <p className="font-display text-sm font-bold text-ocean-700">
                    NorthStar eCommerce
                  </p>
                  <p dir="ltr">e.sales@northstars.my · northstars.my</p>
                  <p className="mt-1">
                    {t('البائع')}: NorthStars by Alyafie Group, Kuala Lumpur, Malaysia
                  </p>
                </div>
                <div className="text-end">
                  <p>
                    {t('رقم الفاتورة')}: <span dir="ltr">{order.ref}</span>
                  </p>
                  <p>
                    {t('التاريخ')}:{' '}
                    <span dir="ltr">
                      {order.at ? new Date(order.at).toLocaleDateString(locale) : '-'}
                    </span>
                  </p>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-emerald-100 text-xs text-ocean-400">
                    <th scope="col" className="py-2 text-start font-bold">
                      {t('المنتجات')}
                    </th>
                    <th scope="col" className="py-2 font-bold">
                      {t('الكمية')}
                    </th>
                    <th scope="col" className="py-2 text-end font-bold">
                      {t('الإجمالي')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-b border-emerald-50">
                      <td className="py-2 text-ocean-700">{t(item.name)}</td>
                      <td className="py-2 text-center text-ocean-500" dir="ltr">
                        {item.quantity}
                      </td>
                      <td className="py-2 text-end text-ocean-800" dir="ltr">
                        {money(item.lineTotalCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <dl className="ms-auto mt-3 w-full max-w-xs space-y-1 text-sm">
                <div className="flex justify-between text-ocean-500">
                  <dt>{t('المجموع الفرعي')}</dt>
                  <dd dir="ltr">{money(order.subtotalCents)}</dd>
                </div>
                {order.discountCents > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <dt>{t('الخصم')}</dt>
                    <dd dir="ltr">−{money(order.discountCents)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-ocean-500">
                  <dt>{t('الشحن')}</dt>
                  <dd dir="ltr">{money(order.shippingCents)}</dd>
                </div>
                <div className="flex justify-between text-ocean-500">
                  <dt>{t('الضريبة')} (SST)</dt>
                  <dd dir="ltr">{money(order.taxCents)}</dd>
                </div>
                <div className="flex justify-between border-t border-emerald-100 pt-1 font-bold text-ocean-800">
                  <dt>{t('الإجمالي')}</dt>
                  <dd dir="ltr">
                    {money(order.totalCents)} {order.currency.toUpperCase()}
                  </dd>
                </div>
              </dl>
              {order.taxCents === 0 && (
                <p className="mt-2 text-[11px] text-ocean-400">{t('ضريبة SST غير مطبقة')}</p>
              )}
            </div>
          ) : null}

          <p className="text-center text-sm text-ocean-400">{t('شكرًا لطلبكم!')}</p>
        </div>
      ) : null}
    </div>
  );
}
