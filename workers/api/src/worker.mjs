// Northstar Travel API – Cloudflare Worker (classic format)
// Routes:
//   POST /api/stripe-webhook          Stripe events, signature-verified
//   GET  /api/order/session/:id       payment status for a Checkout Session
//   GET  /api/order/:ref             payment status for a booking reference
//   GET  /api/admin/orders?token=xxx  admin list of orders + leads (protected)
//   POST /api/event/:name             lightweight funnel counter
//   POST /api/lead                    free quote form submission
//   POST /api/visit                   country visit counter (+ daily aggregate)
//   GET  /api/visitors               visitor totals by country
//   POST /api/track                   funnel event (daily aggregate, country-aware)
//   GET  /api/reports?token=xxx       daily reports (admin, protected)
//   POST /api/reports/run?token=xxx   generate today's report now (admin)
//
// Scheduled: a Cloudflare Cron Trigger runs the daily report at 21:00 Malaysia
// time (13:00 UTC) – configured via the Workers API, see agent.md.
//
// Bindings expected (set in Cloudflare dashboard):
//   ORDERS                 Workers KV namespace
//   STRIPE_WEBHOOK_SECRET  secret text (whsec_...)
//   ADMIN_TOKEN            optional secret text; if not set, the admin token is
//                          read from KV key 'config:admin_token' (never commit it)
//   WHATSAPP_TOKEN         optional – Meta WhatsApp Cloud API token (or KV config:whatsapp_token)
//   PHONE_NUMBER_ID        optional – WhatsApp Business phone number ID (or KV config:phone_number_id)
//   ADMIN_PHONE            optional – recipient number, e.g. 601157829925 (or KV config:admin_phone)
//   WHATSAPP_TEMPLATE      optional – approved template name (or KV config:whatsapp_template)
//   CALLMEBOT_KEY          optional – CallMeBot API key (or KV config:callmebot_key)
//   RESEND_KEY             optional – Resend email API key (or KV config:resend_key)
//   REPORT_EMAIL           optional – where reports/leads are emailed (or KV config:report_email)
//   EMAIL_FROM             optional – verified Resend sender (or KV config:email_from)
//   Reports are sent on EVERY configured channel at once (Meta + CallMeBot + email).

addEventListener('fetch', (event) => {
  event.respondWith(handleRequest(event.request));
});

addEventListener('scheduled', (event) => {
  event.waitUntil(runDailyReport());
});

async function handleRequest(request) {
  const url = new URL(request.url);
  // Allowed browser origin – a deployment setting. Production keeps its
  // existing origin; the preview Worker sets its own. Never widens by default.
  const allowedOrigin =
    typeof ALLOWED_ORIGIN !== 'undefined' && ALLOWED_ORIGIN
      ? ALLOWED_ORIGIN
      : 'https://northstars.my';
  const cors = {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Stripe-Signature'
  };

  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

  // Rate limiting for write-heavy endpoints (per IP, per endpoint).
  if (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE') {
    if (!(await checkRateLimit(request, allowedOrigin))) {
      return json({ error: 'rate_limited' }, 429, cors);
    }
  }

  // CSRF / origin check for state-changing requests.
  if (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE') {
    if (!checkOrigin(request, allowedOrigin)) {
      return json({ error: 'origin_not_allowed' }, 403, cors);
    }
  }

  // Stripe webhook
  if (url.pathname === '/api/stripe-webhook' && request.method === 'POST') {
    const payload = await request.text();
    const signature = request.headers.get('Stripe-Signature') || '';
    // Accept signatures from any configured Stripe account (one per thread is possible):
    // the main secret plus any KV `config:stripe_webhook_secret_<thread>`.
    const secrets = [typeof STRIPE_WEBHOOK_SECRET !== 'undefined' ? STRIPE_WEBHOOK_SECRET : ''];
    const extra = await ORDERS.list({ prefix: 'config:stripe_webhook_secret_' });
    for (const k of extra.keys) secrets.push((await ORDERS.get(k.name)) || '');
    let valid = false;
    for (const sec of secrets) {
      if (sec && (await verifyStripeSignature(payload, signature, sec))) {
        valid = true;
        break;
      }
    }
    if (!valid) return json({ error: 'invalid signature' }, 400, cors);

    const event = JSON.parse(payload);
    const session = event.data && event.data.object;
    if (session && session.object === 'checkout.session') {
      const paid =
        event.type === 'checkout.session.async_payment_succeeded' ||
        (event.type === 'checkout.session.completed' && session.payment_status === 'paid');
      if (paid) {
        // Verify the charged amount against the catalogue price to prevent
        // recording $0 or undercharged orders as "paid".
        const pkgMeta = session.metadata && session.metadata.package_id;
        const pkgId = pkgMeta ? String(pkgMeta).split(':')[0] : '';
        if (pkgId) {
          const priceRaw = await ORDERS.get('config:price_map');
          if (priceRaw) {
            try {
              const priceMap = JSON.parse(priceRaw);
              const base = priceMap.packages && priceMap.packages[pkgId];
              if (base !== undefined && base !== null) {
                // Stripe amount_total is in the smallest currency unit;
                // catalogue prices are in whole MYR -> multiply by 100.
                const expectedMinor = Math.round(base * 100);
                if (session.amount_total < expectedMinor) {
                  return json(
                    { error: 'amount_mismatch', expected_minor: expectedMinor },
                    400,
                    cors
                  );
                }
              }
            } catch {
              // If price_map is missing or malformed, allow the webhook
              // through (fail open) but the amount was not verified.
            }
          }
        }

        const record = {
          ref: session.client_reference_id || '',
          sessionId: session.id,
          amount: session.amount_total,
          currency: session.currency,
          email:
            (session.customer_details && session.customer_details.email) ||
            session.customer_email ||
            '',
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
      // Notify the team by email as well (fails silently if not configured)
      const NL = String.fromCharCode(10);
      const mail = await sendEmail(
        'طلب عرض سعر جديد – ' + (record.name || 'زائر'),
        [
          'طلب عرض سعر جديد من الموقع',
          'الاسم: ' + record.name,
          'الجوال: ' + record.phone,
          'البريد: ' + record.email,
          'الوجهة: ' + record.dest,
          record.notes ? 'ملاحظات: ' + record.notes : '',
          'موافق على العروض: ' + (record.marketing ? 'نعم' : 'لا')
        ]
          .filter(Boolean)
          .join(NL)
      );
      return json({ ok: true, email: mail.sent }, 200, cors);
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
    await bump('visit:' + country);
    await bump('visit:total');
    const day = malaysiaDate();
    await bump('d:' + day + ':c:' + country);
    await bump('d:' + day + ':e:visit');
    return json({ ok: true, country }, 200, cors);
  }

  // Funnel events – aggregated per Malaysia day, no personal data
  if (url.pathname === '/api/track' && request.method === 'POST') {
    let body = {};
    try {
      body = await request.json();
    } catch (e) {
      /* ignore */
    }
    const name = String(body.event || '')
      .replace(/[^A-Za-z0-9_-]/g, '')
      .slice(0, 40);
    if (!name) return json({ error: 'missing event' }, 400, cors);
    const day = malaysiaDate();
    await bump('d:' + day + ':e:' + name);
    return json({ ok: true }, 200, cors);
  }

  // Admin: daily reports (protected)
  if (url.pathname === '/api/reports' && request.method === 'GET') {
    if (!(await isAdmin(url, request))) return json({ error: 'unauthorized' }, 401, cors);
    const today = malaysiaDate();
    const list = await ORDERS.list({ prefix: 'report:' });
    const dates = list.keys
      .map((k) => k.name.replace('report:', ''))
      .sort()
      .reverse()
      .slice(0, 30);
    const reports = [];
    // Live view of today's data until the scheduled report is stored
    if (!dates.includes(today)) {
      const live = await buildReport(today);
      live.live = true;
      reports.push(live);
    }
    for (const d of dates) {
      const raw = await ORDERS.get('report:' + d);
      if (raw) reports.push(JSON.parse(raw));
    }
    return json({ reports }, 200, cors);
  }

  // Admin: generate today's report on demand (protected)
  if (url.pathname === '/api/reports/run' && request.method === 'POST') {
    if (!(await isAdmin(url, request))) return json({ error: 'unauthorized' }, 401, cors);
    const report = await runDailyReport();
    return json(report, 200, cors);
  }

  if (url.pathname === '/api/visitors' && request.method === 'GET') {
    const list = await ORDERS.list({ prefix: 'visit:' });
    let total = 0;
    const countries = [];
    for (const k of list.keys) {
      const code = k.name.replace('visit:', '');
      const count = parseInt((await ORDERS.get(k.name)) || '0', 10);
      if (code === 'total') {
        total = count;
        continue;
      }
      countries.push({ code, count });
    }
    countries.sort((a, b) => b.count - a.count);
    return json({ total, countries, countryCount: countries.length }, 200, cors);
  }

  // Dynamic Stripe Checkout Session – used when no fixed Payment Link fits
  // (peak season, deposit for packages without a deposit link, add-ons).
  if (url.pathname === '/api/checkout' && request.method === 'POST') {
    let body = {};
    try {
      body = await request.json();
    } catch (e) {
      /* ignore */
    }
    const pkgId = String(body.pkgId || '').slice(0, 40);
    const ref = String(body.ref || '').slice(0, 40);
    const mode = body.mode === 'deposit' ? 'deposit' : 'full';
    const date = String(body.date || '');
    const addons = Array.isArray(body.addons) ? body.addons : [];

    const stripeKey = await stripeKeyFor(pkgId);
    const priceRaw = await ORDERS.get('config:price_map');
    if (!stripeKey || !priceRaw) return json({ error: 'checkout_not_configured' }, 503, cors);

    const map = JSON.parse(priceRaw);
    const base = map.packages && map.packages[pkgId];
    if (!base) return json({ error: 'unknown_package' }, 400, cors);

    // Same seasonal rules as booking.js (Malaysia travel dates)
    let mult = 1;
    if (base >= 50) {
      (map.seasons || []).some(function (s) {
        if (inDateRange(date, s.from, s.to)) {
          mult = s.multiplier;
          return true;
        }
        return false;
      });
    }
    let amount = base * mult;
    addons.forEach(function (id) {
      const p = map.addons && map.addons[id];
      if (p) amount += p;
    });
    if (mode === 'deposit') amount = Math.round((amount * 0.2) / 10) * 10;
    amount = Math.round(amount / 10) * 10;
    if (amount < 1) return json({ error: 'invalid_amount' }, 400, cors);

    const name = (map.names && map.names[pkgId]) || pkgId;
    const form = new URLSearchParams();
    form.set('mode', 'payment');
    form.set(
      'success_url',
      'https://northstars.my/booking-confirmed/?session_id={CHECKOUT_SESSION_ID}'
    );
    form.set('client_reference_id', ref);
    if (body.email) form.set('customer_email', String(body.email).slice(0, 120));
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', 'myr');
    form.set('line_items[0][price_data][unit_amount]', String(Math.round(amount * 100)));
    form.set(
      'line_items[0][price_data][product_data][name]',
      name + (mode === 'deposit' ? ' (دفعة حجز)' : '')
    );
    form.set('metadata[package_id]', pkgId + ':' + mode);
    form.set('metadata[travel_date]', date);

    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + stripeKey,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: form.toString()
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok)
      return json(
        { error: 'stripe_error', detail: (data.error && data.error.message) || '' },
        502,
        cors
      );
    return json({ url: data.url, id: data.id, amount }, 200, cors);
  }

  // Admin: list all paid orders and quote leads (protected by ADMIN_TOKEN)
  if (url.pathname === '/api/admin/orders' && request.method === 'GET') {
    if (!(await isAdmin(url, request))) return json({ error: 'unauthorized' }, 401, cors);

    const orders = [];
    const leads = [];

    const orderList = await ORDERS.list({ prefix: 'order:' });
    for (const key of orderList.keys) {
      const raw = await ORDERS.get(key.name);
      if (raw) {
        const r = JSON.parse(raw);
        orders.push({
          ref: r.ref,
          sessionId: r.sessionId,
          amount: r.amount,
          currency: r.currency,
          email: r.email,
          at: r.at,
          type: 'order'
        });
      }
    }

    const leadList = await ORDERS.list({ prefix: 'lead:' });
    for (const key of leadList.keys) {
      const raw = await ORDERS.get(key.name);
      if (raw) {
        const r = JSON.parse(raw);
        leads.push({
          name: r.name,
          phone: r.phone,
          email: r.email,
          dest: r.dest,
          notes: r.notes,
          marketing: r.marketing,
          at: r.at,
          type: 'lead'
        });
      }
    }

    orders.sort((a, b) => new Date(b.at) - new Date(a.at));
    leads.sort((a, b) => new Date(b.at) - new Date(a.at));

    return json(
      { orders, leads, counts: { orders: orders.length, leads: leads.length } },
      200,
      cors
    );
  }

  return json({ error: 'not found' }, 404, cors);
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers)
  });
}

/* ---------- Shared helpers ---------- */

// Current date in Malaysia (UTC+8) as YYYY-MM-DD
function malaysiaDate(d) {
  return new Date((d ? d.getTime() : Date.now()) + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

async function bump(key) {
  const cur = parseInt((await ORDERS.get(key)) || '0', 10);
  await ORDERS.put(key, String(cur + 1));
  return cur + 1;
}

// ---------- Rate limiting (per IP, per endpoint, via KV) ----------
// Limits write-heavy endpoints to prevent KV exhaustion, Stripe bill
// inflation, and analytics corruption. Limits reset every window seconds.
const RATE_LIMITS = {
  '/api/lead': { max: 10, window: 60 },
  '/api/checkout': { max: 5, window: 60 },
  '/api/visit': { max: 20, window: 60 },
  '/api/track': { max: 30, window: 60 },
  '/api/event/': { max: 30, window: 60 },
  '/api/stripe-webhook': { max: 30, window: 60 }
};

function clientIP(request) {
  return (
    request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown'
  );
}

async function checkRateLimit(request, allowedOrigin) {
  const ip = clientIP(request);
  const url = new URL(request.url);
  const entry = Object.entries(RATE_LIMITS).find(([p]) => url.pathname.startsWith(p));
  if (!entry) return true;
  const [, cfg] = entry;
  const key = `rl:${ip}:${url.pathname}`;
  const current = parseInt((await ORDERS.get(key)) || '0', 10);
  if (current >= cfg.max) return false;
  // expirationTtl auto-purges the counter after the window.
  await ORDERS.put(key, String(current + 1), { expirationTtl: cfg.window });
  return true;
}

// ---------- CSRF / origin check ----------
// Only allow state-changing requests from the configured origin.
function checkOrigin(request, allowedOrigin) {
  const origin = request.headers.get('origin') || '';
  const referer = request.headers.get('referer') || '';
  if (origin && !origin.startsWith(allowedOrigin)) return false;
  if (referer && !referer.startsWith(allowedOrigin + '/')) return false;
  return true;
}

async function isAdmin(url, request) {
  const token = url.searchParams.get('token') || request.headers.get('x-admin-token');
  const expected =
    (typeof ADMIN_TOKEN !== 'undefined' && ADMIN_TOKEN) || (await ORDERS.get('config:admin_token'));
  return !!(token && expected && token === expected);
}

// Date range check shared with booking.js seasonal rules
function inDateRange(dateStr, from, to) {
  if (!dateStr) return false;
  const md = dateStr.slice(5);
  if (from.length === 5 && to.length === 5) {
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
  }
  return dateStr >= from && dateStr <= to;
}

// Config value from a Worker secret/var, falling back to KV (set via API, no redeploy)
async function configValue(name, kvKey) {
  const fromEnv = typeof globalThis[name] !== 'undefined' ? globalThis[name] : undefined;
  if (fromEnv) return fromEnv;
  return await ORDERS.get(kvKey);
}

// Stripe key per business thread. Today one account is used for everything;
// later a thread can get its own account by storing `config:stripe_key_<thread>`
// (e.g. config:stripe_key_ecommerce, config:stripe_key_ventures) – no code change.
async function stripeKeyFor(pkgId) {
  const country = String(pkgId).split('-')[0];
  const thread = country === 'services' ? 'ecommerce' : 'travel';
  const specific = await ORDERS.get('config:stripe_key_' + thread);
  if (specific) return specific;
  return await configValue('STRIPE_KEY', 'config:stripe_key');
}

/* ---------- Daily report ---------- */

async function buildReport(day) {
  const prefix = 'd:' + day + ':';
  const list = await ORDERS.list({ prefix });
  const events = {};
  const countries = {};
  for (const k of list.keys) {
    const rest = k.name.slice(prefix.length);
    const count = parseInt((await ORDERS.get(k.name)) || '0', 10);
    if (rest.startsWith('c:')) countries[rest.slice(2)] = count;
    else if (rest.startsWith('e:')) events[rest.slice(2)] = count;
  }
  const visits = events.visit || 0;
  const packageClicks = events.package_click || 0;
  const started = events.wizard_start || 0;
  const reachedReview = events.wizard_step_4 || 0;
  const payClicks = events.pay_click || 0;
  const whatsappOrders = events.order_whatsapp || 0;
  return {
    date: day,
    visits,
    countries,
    events,
    funnel: {
      visits,
      packageClicks,
      started,
      reachedReview,
      payClicks,
      whatsappOrders,
      dropAfterStart: Math.max(0, started - reachedReview),
      dropAtPayment: Math.max(0, reachedReview - payClicks - whatsappOrders)
    }
  };
}

function buildReportText(r) {
  const flag = (c) =>
    /^[A-Z]{2}$/.test(c)
      ? String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)))
      : '🌍';
  const top = Object.entries(r.countries || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([c, n]) => flag(c) + ' ' + c + ': ' + n)
    .join(' · ');
  return [
    '🌙 تقرير نورث ستار اليومي – ' + r.date,
    '👣 الزيارات: ' + r.visits + (top ? ' (' + top + ')' : ''),
    '📦 نقرات الباقات: ' + r.funnel.packageClicks,
    '🧭 بدأوا الحجز: ' + r.funnel.started + ' · وصلوا للمراجعة: ' + r.funnel.reachedReview,
    '💳 نقرات الدفع: ' + r.funnel.payClicks + ' · طلبات واتساب: ' + r.funnel.whatsappOrders,
    '📉 توقفوا بعد البدء: ' +
      r.funnel.dropAfterStart +
      ' · توقفوا عند الدفع: ' +
      r.funnel.dropAtPayment,
    '👉 https://northstars.my/admin.html'
  ].join('\n');
}

async function sendWhatsApp(text) {
  const token = await configValue('WHATSAPP_TOKEN', 'config:whatsapp_token');
  const phoneId = await configValue('PHONE_NUMBER_ID', 'config:phone_number_id');
  const adminPhone = await configValue('ADMIN_PHONE', 'config:admin_phone');
  const template = await configValue('WHATSAPP_TEMPLATE', 'config:whatsapp_template');

  if (!token || !phoneId || !adminPhone) {
    return { sent: false, reason: 'whatsapp_not_configured' };
  }

  let body;
  if (template) {
    // Template mode (needed for messages outside a 24h customer window).
    // The approved template must have 3 body variables: visits, payments, whatsapp orders.
    body = {
      messaging_product: 'whatsapp',
      to: adminPhone,
      type: 'template',
      template: {
        name: template,
        language: { code: 'ar' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: text.split('\n')[1] || '' },
              { type: 'text', text: text.split('\n')[4] || '' },
              { type: 'text', text: text.split('\n')[5] || '' }
            ]
          }
        ]
      }
    };
  } else {
    body = {
      messaging_product: 'whatsapp',
      to: adminPhone,
      type: 'text',
      text: { body: text }
    };
  }

  const res = await fetch('https://graph.facebook.com/v20.0/' + phoneId + '/messages', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  return { sent: res.ok, reason: res.ok ? '' : JSON.stringify(data).slice(0, 300) };
}

// CallMeBot – personal WhatsApp gateway (activates with an API key, no Meta approval)
async function sendCallMeBot(text) {
  const apiKey = await configValue('CALLMEBOT_KEY', 'config:callmebot_key');
  const adminPhone = await configValue('ADMIN_PHONE', 'config:admin_phone');
  if (!apiKey || !adminPhone) {
    return { channel: 'callmebot', sent: false, reason: 'callmebot_not_configured' };
  }
  const url =
    'https://api.callmebot.com/whatsapp.php?phone=' +
    encodeURIComponent('+' + adminPhone) +
    '&text=' +
    encodeURIComponent(text) +
    '&apikey=' +
    encodeURIComponent(apiKey);
  const res = await fetch(url);
  const body = await res.text().catch(() => '');
  return { channel: 'callmebot', sent: res.ok, reason: res.ok ? '' : body.slice(0, 200) };
}

// Email via Resend – API key from secret RESEND_KEY or KV config:resend_key
async function sendEmail(subject, text) {
  const apiKey = await configValue('RESEND_KEY', 'config:resend_key');
  // REPORT_EMAIL may hold several addresses separated by commas
  const toRaw = (await configValue('REPORT_EMAIL', 'config:report_email')) || 'sales@northstars.my';
  const to = toRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const from =
    (await configValue('EMAIL_FROM', 'config:email_from')) ||
    'Northstar Travel <onboarding@resend.dev>';
  if (!apiKey) return { channel: 'email', sent: false, reason: 'email_not_configured' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text })
    });
    const data = await res.json().catch(() => ({}));
    return {
      channel: 'email',
      sent: res.ok,
      reason: res.ok ? '' : JSON.stringify(data).slice(0, 200)
    };
  } catch (err) {
    return { channel: 'email', sent: false, reason: String(err).slice(0, 200) };
  }
}

async function runDailyReport() {
  const day = malaysiaDate();
  const report = await buildReport(day);
  const text = buildReportText(report);

  // Send on every configured channel at the same time
  const results = [];
  results.push(Object.assign({ channel: 'meta' }, await sendWhatsApp(text)));
  results.push(await sendCallMeBot(text));
  results.push(await sendEmail('تقرير نورث ستار اليومي – ' + day, text));

  report.channels = results;
  report.sent = results.some((r) => r.sent);
  report.sendNote = results
    .map((r) => r.channel + ': ' + (r.sent ? 'sent' : r.reason || 'failed'))
    .join(' | ');
  report.generatedAt = new Date().toISOString();
  await ORDERS.put('report:' + day, JSON.stringify(report));
  return report;
}

function publicOrder(raw, cors) {
  const r = JSON.parse(raw);
  return json({ paid: true, ref: r.ref, amount: r.amount, currency: r.currency }, 200, cors);
}

async function verifyStripeSignature(payload, header, secret) {
  if (!header || !secret) return false;
  const parts = {};
  header.split(',').forEach((part) => {
    const i = part.indexOf('=');
    if (i > 0) parts[part.slice(0, i)] = part.slice(i + 1);
  });
  if (!parts.t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(parts.t + '.' + payload)
  );
  const hex = [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('');

  if (hex.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}
