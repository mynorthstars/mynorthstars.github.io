// Northstar Travel API – Cloudflare Worker (classic format)
// Routes:
//   POST /api/stripe-webhook          Stripe events, signature-verified
//   GET  /api/order/session/:id       payment status for a Checkout Session
//   GET  /api/order/:ref             payment status for a booking reference
//   GET  /api/admin/orders?token=xxx  admin list of orders + leads (protected)
//   POST /api/event/:name             lightweight funnel counter
//   POST /api/lead                    free quote form submission
//
// Bindings expected (set in Cloudflare dashboard):
//   ORDERS                 Workers KV namespace
//   STRIPE_WEBHOOK_SECRET  secret text (whsec_...)
//   ADMIN_TOKEN            optional secret text; if not set, the admin token is
//                          read from KV key 'config:admin_token' (never commit it)

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request));
});

async function handleRequest(request) {
  const url = new URL(request.url);
  const cors = {
    'Access-Control-Allow-Origin': 'https://northstars.my',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Stripe-Signature'
  };

  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

  // Stripe webhook
  if (url.pathname === '/api/stripe-webhook' && request.method === 'POST') {
    const payload = await request.text();
    const signature = request.headers.get('Stripe-Signature') || '';
    const valid = await verifyStripeSignature(payload, signature, STRIPE_WEBHOOK_SECRET);
    if (!valid) return json({ error: 'invalid signature' }, 400, cors);

    const event = JSON.parse(payload);
    const session = event.data && event.data.object;
    if (session && session.object === 'checkout.session') {
      const paid = event.type === 'checkout.session.async_payment_succeeded' ||
        (event.type === 'checkout.session.completed' && session.payment_status === 'paid');
      if (paid) {
        const record = {
          ref: session.client_reference_id || '',
          sessionId: session.id,
          amount: session.amount_total,
          currency: session.currency,
          email: (session.customer_details && session.customer_details.email) || session.customer_email || '',
          at: new Date().toISOString()
        };
        await ORDERS.put('session:' + record.sessionId, JSON.stringify(record));
        if (record.ref) await ORDERS.put('order:' + record.ref, JSON.stringify(record));
      }
    }
    return json({ received: true }, 200, cors);
  }

  // Payment status by session id
  const sessionMatch = url.pathname.match(/^\/api\/order\/session\/([A-Za-z0-9_-]+)$/);
  if (sessionMatch && request.method === 'GET') {
    const raw = await ORDERS.get('session:' + sessionMatch[1]);
    return raw ? publicOrder(raw, cors) : json({ paid: false }, 404, cors);
  }

  // Payment status by order ref
  const orderMatch = url.pathname.match(/^\/api\/order\/([A-Za-z0-9_-]+)$/);
  if (orderMatch && request.method === 'GET') {
    const raw = await ORDERS.get('order:' + orderMatch[1]);
    return raw ? publicOrder(raw, cors) : json({ paid: false }, 404, cors);
  }

  // Lightweight funnel counters
  const eventMatch = url.pathname.match(/^\/api\/event\/([A-Za-z0-9_-]+)$/);
  if (eventMatch && request.method === 'POST') {
    const key = 'stat:' + eventMatch[1];
    const current = parseInt((await ORDERS.get(key)) || '0', 10);
    await ORDERS.put(key, String(current + 1));
    return json({ ok: true }, 200, cors);
  }

  // Lead capture: free quote form submissions
  if (url.pathname === '/api/lead' && request.method === 'POST') {
    try {
      const body = await request.json();
      const record = {
        name: body.name || '',
        phone: body.phone || '',
        email: body.email || '',
        dest: body.dest || '',
        notes: body.notes || '',
        marketing: !!body.marketing,
        at: body.at || new Date().toISOString(),
        source: 'website-quote-form'
      };
      const id = 'lead:' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      await ORDERS.put(id, JSON.stringify(record));
      const key = 'stat:quote_request';
      const current = parseInt((await ORDERS.get(key)) || '0', 10);
      await ORDERS.put(key, String(current + 1));
      return json({ ok: true }, 200, cors);
    } catch (err) {
      return json({ error: 'invalid payload' }, 400, cors);
    }
  }

  // Stats
  if (url.pathname === '/api/stats' && request.method === 'GET') {
    const list = await ORDERS.list({ prefix: 'stat:' });
    const stats = {};
    for (const k of list.keys) {
      stats[k.name.replace('stat:', '')] = parseInt((await ORDERS.get(k.name)) || '0', 10);
    }
    return json(stats, 200, cors);
  }

  // Visitor counter by country – stores only the country code, never an IP
  if (url.pathname === '/api/visit' && request.method === 'POST') {
    const country = (request.cf && request.cf.country) || 'XX';
    const key = 'visit:' + country;
    const current = parseInt((await ORDERS.get(key)) || '0', 10);
    await ORDERS.put(key, String(current + 1));
    const total = parseInt((await ORDERS.get('visit:total')) || '0', 10);
    await ORDERS.put('visit:total', String(total + 1));
    return json({ ok: true, country }, 200, cors);
  }

  if (url.pathname === '/api/visitors' && request.method === 'GET') {
    const list = await ORDERS.list({ prefix: 'visit:' });
    let total = 0;
    const countries = [];
    for (const k of list.keys) {
      const code = k.name.replace('visit:', '');
      const count = parseInt((await ORDERS.get(k.name)) || '0', 10);
      if (code === 'total') { total = count; continue; }
      countries.push({ code, count });
    }
    countries.sort((a, b) => b.count - a.count);
    return json({ total, countries, countryCount: countries.length }, 200, cors);
  }

  // Admin: list all paid orders and quote leads (protected by ADMIN_TOKEN)
  if (url.pathname === '/api/admin/orders' && request.method === 'GET') {
    const token = url.searchParams.get('token') || request.headers.get('x-admin-token');
    const expected = (typeof ADMIN_TOKEN !== 'undefined' && ADMIN_TOKEN) || (await ORDERS.get('config:admin_token'));
    if (!token || !expected || token !== expected) {
      return json({ error: 'unauthorized' }, 401, cors);
    }

    const orders = [];
    const leads = [];

    const orderList = await ORDERS.list({ prefix: 'order:' });
    for (const key of orderList.keys) {
      const raw = await ORDERS.get(key.name);
      if (raw) {
        const r = JSON.parse(raw);
        orders.push({ ref: r.ref, sessionId: r.sessionId, amount: r.amount, currency: r.currency, email: r.email, at: r.at, type: 'order' });
      }
    }

    const leadList = await ORDERS.list({ prefix: 'lead:' });
    for (const key of leadList.keys) {
      const raw = await ORDERS.get(key.name);
      if (raw) {
        const r = JSON.parse(raw);
        leads.push({ name: r.name, phone: r.phone, email: r.email, dest: r.dest, notes: r.notes, marketing: r.marketing, at: r.at, type: 'lead' });
      }
    }

    orders.sort((a, b) => new Date(b.at) - new Date(a.at));
    leads.sort((a, b) => new Date(b.at) - new Date(a.at));

    return json({ orders, leads, counts: { orders: orders.length, leads: leads.length } }, 200, cors);
  }

  return json({ error: 'not found' }, 404, cors);
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers)
  });
}

function publicOrder(raw, cors) {
  const r = JSON.parse(raw);
  return json({ paid: true, ref: r.ref, amount: r.amount, currency: r.currency }, 200, cors);
}

async function verifyStripeSignature(payload, header, secret) {
  if (!header || !secret) return false;
  const parts = {};
  header.split(',').forEach(part => {
    const i = part.indexOf('=');
    if (i > 0) parts[part.slice(0, i)] = part.slice(i + 1);
  });
  if (!parts.t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;

  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC', key, new TextEncoder().encode(parts.t + '.' + payload)
  );
  const hex = [...new Uint8Array(signature)].map(b => b.toString(16).padStart(2, '0')).join('');

  if (hex.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}
