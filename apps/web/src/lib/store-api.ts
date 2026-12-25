// Client for the public store API on the Worker (products, checkout, orders).
// The site is a static export, so all store data is fetched at runtime; the
// checked-in catalogue snapshot is only the offline fallback.

/** API origin – relative on the production domain, overridable for dev/preview. */
export const STORE_API = process.env.NEXT_PUBLIC_STORE_API || '';

export type Availability = 'in_stock' | 'low_stock' | 'out_of_stock' | 'untracked';

export interface StoreApiVariant {
  id: string;
  nameAr: string;
  nameEn: string;
  sku: string;
  priceCents: number;
  priceMyr: number;
  compareAtPriceCents: number | null;
  link: string;
  stockItemId: string | null;
  availability: Availability;
  available: number | null;
  status: string;
}

export interface StoreApiProduct {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  nameMs: string;
  descriptionAr: string;
  descriptionEn: string;
  descriptionMs: string;
  tags: string[];
  freeShipping: boolean;
  storefront: string;
  sample: boolean;
  originCountry: string;
  category: string;
  status: string;
  sortOrder: number;
  images: Array<{ id?: string; url: string; altAr: string; altEn: string }>;
  ratingAverage: number | null;
  ratingCount: number;
  reviews: Array<{ rating: number; title: string; body: string; at: string }>;
  variants: StoreApiVariant[];
}

export interface StoreOrderItem {
  id: string;
  productId?: string | null;
  variantId?: string | null;
  name: string;
  sku: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface StoreOrderShipment {
  id: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  status: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
}

export interface StoreOrderReturn {
  id: string;
  status: string;
  quantity: number;
  reasonCode: string;
  itemName: string;
  at: string;
}

export interface StoreOrder {
  ref: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  currency: string;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  email: string;
  customerName: string;
  phone: string;
  shipping: {
    name: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  at: string;
  items: StoreOrderItem[];
  shipments: StoreOrderShipment[];
  returns: StoreOrderReturn[];
}

export interface StoreProductsResult {
  products: StoreApiProduct[];
  total: number;
  limit: number;
  offset: number;
  sort: string;
  facets: {
    categories: Array<{ key: string; count: number }>;
    tags: Array<{ key: string; count: number }>;
  };
  shipping: { my: number; intl: number; freeOver: number };
}

export interface StoreQuery {
  q?: string;
  category?: string;
  tag?: string;
  freeShipping?: boolean;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  minRating?: number;
  limit?: number;
  offset?: number;
}

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(STORE_API + path);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** One live product by slug, or null (unknown slug or API unreachable). */
export async function fetchStoreProduct(
  slug: string,
  options: { fresh?: boolean } = {}
): Promise<StoreApiProduct | null> {
  if (!options.fresh) {
    const data = await getJson<{ products: StoreApiProduct[] }>(
      '/api/products/' + encodeURIComponent(slug)
    );
    return data && Array.isArray(data.products) && data.products[0] ? data.products[0] : null;
  }
  // After an inline admin edit: bypass the HTTP cache so the page shows the
  // just-saved values immediately.
  try {
    const res = await fetch(
      STORE_API + '/api/products/' + encodeURIComponent(slug) + '?t=' + Date.now(),
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { products?: StoreApiProduct[] };
    return data && Array.isArray(data.products) && data.products[0] ? data.products[0] : null;
  } catch {
    return null;
  }
}

/** Live catalogue with the storefront query, or null when the API is unreachable. */
export async function fetchStoreProducts(
  params: StoreQuery = {}
): Promise<StoreProductsResult | null> {
  const query = new URLSearchParams();
  if (params.q) query.set('q', params.q);
  if (params.category) query.set('category', params.category);
  if (params.tag) query.set('tag', params.tag);
  if (params.freeShipping) query.set('freeShipping', '1');
  if (params.sort) query.set('sort', params.sort);
  if (params.minPrice !== undefined) query.set('minPrice', String(params.minPrice));
  if (params.maxPrice !== undefined) query.set('maxPrice', String(params.maxPrice));
  if (params.inStock) query.set('inStock', '1');
  if (params.minRating) query.set('minRating', String(params.minRating));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.offset !== undefined) query.set('offset', String(params.offset));
  const qs = query.toString();
  const data = await getJson<StoreProductsResult>('/api/products' + (qs ? '?' + qs : ''));
  return data && Array.isArray(data.products) ? data : null;
}

/** Buyer order lookup by Stripe session (redirect) or reference + email. */
export async function fetchStoreOrder(params: {
  sessionId?: string;
  ref?: string;
  email?: string;
}): Promise<{ order?: StoreOrder; error?: string }> {
  const path = params.sessionId
    ? '/api/store/order/session/' + encodeURIComponent(params.sessionId)
    : '/api/store/order/' +
      encodeURIComponent(params.ref || '') +
      '?email=' +
      encodeURIComponent(params.email || '');
  try {
    const res = await fetch(STORE_API + path);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { error: data.error || (res.status === 403 ? 'email_mismatch' : 'not_found') };
    }
    const data = await res.json();
    return { order: data.order };
  } catch {
    return { error: 'network' };
  }
}

export interface CheckoutLine {
  variantId: string;
  quantity: number;
}

export interface AccountOrder {
  ref: string;
  status: string;
  payment_status: string;
  fulfillment_status: string;
  total_cents: number;
  currency: string;
  created_at: string;
}

/** Requests a single-use sign-in link. The answer never reveals if the email exists. */
export async function requestMagicLink(email: string): Promise<boolean> {
  try {
    const res = await fetch(STORE_API + '/api/store/account/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Exchanges a magic-link token for the order list (single use). */
export async function fetchAccountOrders(
  token: string
): Promise<{ email: string; orders: AccountOrder[] } | { error: string }> {
  try {
    const res = await fetch(
      STORE_API + '/api/store/account/orders?token=' + encodeURIComponent(token)
    );
    if (!res.ok) return { error: 'invalid_token' };
    const data = await res.json();
    return { email: data.email || '', orders: Array.isArray(data.orders) ? data.orders : [] };
  } catch {
    return { error: 'network' };
  }
}

/** Registers an email for a back-in-stock notice (the answer is always ok). */
export async function requestStockNotification(variantId: string, email: string): Promise<boolean> {
  try {
    const res = await fetch(STORE_API + '/api/store/notify-me', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variantId, email })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function checkoutStoreCart(
  items: CheckoutLine[],
  email: string,
  phone: string,
  discountCode = '',
  marketing = false
): Promise<{ ok: true; url: string; ref: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(STORE_API + '/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        email: email || undefined,
        phone: phone || undefined,
        discountCode: discountCode || undefined,
        marketing
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) return { ok: false, error: data.error || 'checkout_failed' };
    return { ok: true, url: data.url, ref: data.ref };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Buyer-initiated return request for one order item. */
export async function requestOrderReturn(params: {
  ref: string;
  email: string;
  itemId: string;
  quantity: number;
  reasonCode: string;
  reason?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(
      STORE_API + '/api/store/order/' + encodeURIComponent(params.ref) + '/return',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: params.email,
          itemId: params.itemId,
          quantity: params.quantity,
          reasonCode: params.reasonCode,
          reason: params.reason
        })
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'failed' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Review of a bought product – only valid with the order reference + email. */
export async function submitOrderReview(params: {
  productId: string;
  orderRef: string;
  email: string;
  rating: number;
  title?: string;
  body?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch(
      STORE_API + '/api/products/' + encodeURIComponent(params.productId) + '/reviews',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef: params.orderRef,
          email: params.email,
          rating: params.rating,
          title: params.title,
          body: params.body
        })
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'failed' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'network' };
  }
}
