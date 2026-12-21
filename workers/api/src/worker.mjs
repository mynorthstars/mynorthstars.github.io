// Northstar Travel API – Cloudflare Worker (ES module format)
// D1-compatible for admin database bindings.
//
// Routes:
//   PUBLIC:
//     POST /api/stripe-webhook          Stripe events, signature-verified
//     GET  /api/order/session/:id       payment status for a Checkout Session
//     GET  /api/order/:ref             payment status for a booking reference
//     POST /api/event/:name             lightweight funnel counter
//     POST /api/lead                    free quote form submission
//     POST /api/visit                   country visit counter (+ daily aggregate)
//     GET  /api/visitors               visitor totals by country
//     POST /api/track                   funnel event (daily aggregate, country-aware)
//     POST /api/checkout                dynamic Stripe Checkout Session
//   ADMIN (D1 + RBAC + OTP):
//     POST /api/admin/auth/request-otp  send OTP to email
//     POST /api/admin/auth/verify-otp   verify OTP, create session
//     POST /api/admin/auth/logout       invalidate session
//     GET  /api/admin/auth/me           get current session user
//     GET  /api/admin/orders            list paid orders + leads (RBAC)
//     GET  /api/admin/stock             list stock items (RBAC)
//     POST /api/admin/stock/adjust      adjust stock quantity (RBAC: admin+)
//     GET  /api/admin/users             list admin users (super_admin only)
//     POST /api/admin/users             create admin user (super_admin only)
//     GET  /api/admin/audit             audit logs (super_admin/admin)
//   ADMIN LEGACY (token-based, kept for backwards compat):
//     GET  /api/admin/orders?token=xxx
//     GET  /api/reports?token=xxx
//     POST /api/reports/run?token=xxx
//
// Bindings (wrangler.toml):
//   ORDERS                 Workers KV namespace
//   ADMIN_DB               D1 database (admin users, sessions, stock, audit)
//   STRIPE_WEBHOOK_SECRET  secret text (whsec_...)
//   ADMIN_TOKEN            legacy admin token (fallback, deprecated)
//   STRIPE_KEY             Stripe secret key (or KV config:stripe_key)
//   RESEND_KEY             Resend email API key (for OTP delivery)
//   EMAIL_FROM             verified Resend sender
//   ADMIN_SEED_EMAIL       email of the first super_admin (auto-created on init)
//   REPORT_EMAIL           where reports/leads are emailed
//   WHATSAPP_TOKEN, PHONE_NUMBER_ID, ADMIN_PHONE, WHATSAPP_TEMPLATE
//   CALLMEBOT_KEY          optional CallMeBot API key
//   ALLOWED_ORIGIN         CORS origin (default https://northstars.my)

// ---------- Constants ----------

const OTP_TTL_MINUTES = 10;
const SESSION_TTL_HOURS = 24;

const ROLE_HIERARCHY = {
  super_admin: 3,
  admin: 2,
  staff: 1
};

function roleLevel(role) {
  return ROLE_HIERARCHY[role] ?? 0;
}

const ADMIN_PATH_PREFIX = '/api/admin/';

// ---------- Helpers ----------

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, headers)
  });
}

function clientIP(request) {
  return (
    request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'unknown'
  );
}

function cors(allowedOrigin) {
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT',
    'Access-Control-Allow-Headers': 'Content-Type, Stripe-Signature, Authorization'
  };
}

async function readBody(request) {
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) return await request.json();
  if (ct.includes('form-urlencoded')) {
    const form = await request.formData();
    const obj = {};
    for (const [k, v] of form) obj[k] = v;
    return obj;
  }
  return {};
}

// ---------- Rate limiting (per IP, per endpoint) ----------

const RATE_LIMITS = {
  '/api/admin/auth/request-otp': { max: 5, window: 300 },
  '/api/admin/auth/verify-otp': { max: 10, window: 300 },
  '/api/admin/stock/adjust': { max: 20, window: 60 },
  '/api/admin/users': { max: 10, window: 60 }
};

async function checkRateLimit(DB, request) {
  const ip = clientIP(request);
  const url = new URL(request.url);
  const entry = Object.entries(RATE_LIMITS).find(([p]) => url.pathname.startsWith(p));
  if (!entry) return true;
  const [, cfg] = entry;
  const key = `rl:${ip}:${url.pathname}`;
  const row = await DB.prepare('SELECT quantity, expires_at FROM rate_limits WHERE id = ?')
    .bind(key)
    .first();
  const now = Date.now();
  if (row && new Date(row.expires_at) > now) {
    if (row.quantity >= cfg.max) return false;
    await DB.prepare('UPDATE rate_limits SET quantity = quantity + 1 WHERE id = ?').bind(key).run();
  } else {
    await DB.prepare(
      'INSERT OR REPLACE INTO rate_limits (id, quantity, expires_at) VALUES (?, 1, ?)'
    )
      .bind(key, new Date(now + cfg.window * 1000).toISOString())
      .run();
  }
  return true;
}

// ---------- D1 initialization ----------

async function ensureSchema(env) {
  const DB = env.ADMIN_DB;
  const schema = `
CREATE TABLE IF NOT EXISTS rate_limits (
  id TEXT PRIMARY KEY,
  quantity INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL COLLATE NOCASE,
  alias_email TEXT,
  name TEXT,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'staff')),
  is_active INTEGER NOT NULL DEFAULT 1,
  profile_photo_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ip TEXT,
  user_agent TEXT
);
CREATE TABLE IF NOT EXISTS stock_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('package', 'service', 'product')),
  quantity INTEGER NOT NULL DEFAULT 0,
  reserved INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  unit_cost REAL,
  supplier TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS stock_adjustments (
  id TEXT PRIMARY KEY,
  stock_item_id TEXT NOT NULL REFERENCES stock_items(id) ON DELETE CASCADE,
  change_type TEXT NOT NULL CHECK (change_type IN ('sale', 'restock', 'adjustment', 'refund')),
  quantity_change INTEGER NOT NULL,
  reason TEXT,
  performed_by TEXT REFERENCES admin_users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details TEXT,
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_stock_items_type ON stock_items(type);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_item ON stock_adjustments(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_created ON stock_adjustments(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
`;
  // Run each statement individually – D1's exec() is unreliable with
  // multi-statement scripts in some environments.
  const statements = schema
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const statement of statements) {
    await DB.prepare(statement).run();
  }

  // Seed default super_admin from ADMIN_SEED_EMAIL secret if no users exist.
  const seedEmail = env.ADMIN_SEED_EMAIL || '';
  if (seedEmail) {
    const count = await DB.prepare('SELECT COUNT(*) AS c FROM admin_users').first();
    if (count.c === 0) {
      const id = 'admin_' + crypto.randomUUID().replace(/-/g, '').slice(0, 12);
      await DB.prepare('INSERT INTO admin_users (id, email, role) VALUES (?, ?, ?)')
        .bind(id, seedEmail.toLowerCase(), 'super_admin')
        .run();
    }
  }

  // ---------- Hardcode Supreme Leaders ----------
  // These two users are the supreme leaders of the platform.
  // Neither can remove the other — that requires GitHub token access
  // which neither leader possesses.
  // Yusof's alias email is asked at first login.
  const supremeLeaders = [
    {
      id: 'admin_maryam_001',
      email: 'maryam@northstars.my',
      alias_email: 'maryam.alyafie01@gmail.com',
      name: 'Maryam Nasir',
      role: 'super_admin'
    },
    {
      id: 'admin_yusof_001',
      email: 'yusof@northstars.my',
      alias_email: null,
      name: 'Yusof Nasir',
      role: 'super_admin'
    }
  ];

  for (const leader of supremeLeaders) {
    const existing = await DB.prepare('SELECT id FROM admin_users WHERE email = ?')
      .bind(leader.email)
      .first();
    if (!existing) {
      await DB.prepare(
        `INSERT INTO admin_users (id, email, alias_email, name, role, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`
      )
        .bind(leader.id, leader.email, leader.alias_email, leader.name, leader.role)
        .run();
    }
  }
}

// ---------- Auth helpers ----------

function makeId() {
  return 'id_' + crypto.randomUUID().replace(/-/g, '');
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function getSessionUser(DB, token) {
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await DB.prepare(
    `SELECT s.id, s.user_id, s.expires_at, u.id AS u_id, u.email, u.role, u.is_active
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.is_active = 1`
  )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  return {
    id: row.u_id,
    email: row.email,
    role: row.role,
    sessionId: row.id
  };
}

// ---------- Cloudflare Zero Trust Access ----------

// Cloudflare Access injects these headers on authenticated requests:
//   Cf-Access-Authenticated-User-Email
//   Cf-Access-Authenticated-User-Groups   (comma-separated)
//   Cf-Access-Authenticated-User-Organization
function getAccessUser(request) {
  const email = request.headers.get('cf-access-authenticated-user-email') || '';
  const groups = request.headers.get('cf-access-authenticated-user-groups') || '';
  const org = request.headers.get('cf-access-authenticated-user-organization') || '';
  if (!email) return null;
  const role = accessGroupsToRole(groups);
  return {
    id: 'access_' + email.toLowerCase(),
    email: email.toLowerCase(),
    role: role,
    groups: groups,
    organization: org,
    source: 'cloudflare_access'
  };
}

// Map Cloudflare Access group names to our internal roles.
// Group names are configured in the Zero Trust dashboard under Access > Groups.
function accessGroupsToRole(groups) {
  if (!groups) return 'staff';
  const groupList = groups.split(',').map((g) => g.trim().toLowerCase());
  if (groupList.includes('super_admin') || groupList.includes('northstars-super-admin'))
    return 'super_admin';
  if (groupList.includes('admin') || groupList.includes('northstars-admin')) return 'admin';
  if (groupList.includes('staff') || groupList.includes('northstars-staff')) return 'staff';
  return 'staff';
}

async function audit(DB, actor, action, resourceType, resourceId, details, ip) {
  try {
    await DB.prepare(
      `INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(makeId(), actor ? actor.id : null, action, resourceType, resourceId, details, ip)
      .run();
  } catch {
    /* audit must never break the request */
  }
}

// ---------- OTP email via Resend ----------

// Branded HTML email with the OTP isolated in a highlighted box.
function otpEmailHtml(otp) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#fdfbf6;font-family:'Segoe UI',Tahoma,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fdfbf6;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5efe9;">
        <tr>
          <td style="background-color:#0d1230;padding:24px 32px;text-align:center;">
            <div style="color:#ffffff;font-size:20px;font-weight:800;letter-spacing:0.5px;">NorthStars Group</div>
            <div style="color:#f2c14e;font-size:12px;margin-top:6px;">NorthStar Travel &middot; Admin Portal</div>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 32px 28px;">
            <p style="margin:0 0 10px;color:#132420;font-size:16px;font-weight:700;">مرحباً،</p>
            <p style="margin:0 0 28px;color:#54646e;font-size:14px;line-height:1.8;">
              استخدم رمز التحقق التالي لإتمام تسجيل الدخول إلى لوحة الإدارة:
            </p>
            <div style="text-align:center;margin:0 0 28px;">
              <div style="display:inline-block;background-color:#fff7ea;border:2px dashed #f7941d;border-radius:12px;padding:18px 36px;">
                <span style="font-family:'Courier New',Consolas,monospace;font-size:38px;font-weight:800;letter-spacing:14px;color:#e07b00;direction:ltr;display:inline-block;">${otp}</span>
              </div>
            </div>
            <p style="margin:0 0 6px;color:#54646e;font-size:13px;text-align:center;">
              &#9201; ينتهي صلاحية الرمز خلال <strong style="color:#132420;">${OTP_TTL_MINUTES} دقائق</strong>
            </p>
            <hr style="border:none;border-top:1px solid #edf3ef;margin:26px 0;">
            <p style="margin:0;color:#8a9aa3;font-size:12px;line-height:1.7;">
              إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بأمان ولن يتم تسجيل الدخول.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f7f5f0;padding:16px 32px;text-align:center;color:#8a9aa3;font-size:11px;line-height:1.6;">
            Northstar Travel &ndash; Management Team<br>northstars.my
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendOtpEmail(env, email, otp, purpose = 'login') {
  const apiKey = env.RESEND_KEY || '';
  const from = env.EMAIL_FROM || 'Northstar Admin <onboarding@resend.dev>';
  if (!apiKey) return { sent: false, reason: 'email_not_configured' };
  const subject =
    purpose === 'login' ? 'رمز تسجيل الدخول المؤقت – نورث ستار' : 'رمز التحقق – نورث ستار';
  const text =
    'رمز التحقق الخاص بك هو: ' +
    otp +
    '\n' +
    'ينتهي الصلاحية خلال ' +
    OTP_TTL_MINUTES +
    ' دقائق.\n' +
    'إذا لم تطلب هذا الرمز، يُرجى تجاهل هذه الرسالة.\n\n' +
    'Northstar Travel – فريق الإدارة';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from, to: [email], subject, text, html: otpEmailHtml(otp) })
    });
    const data = await res.json().catch(() => ({}));
    return { sent: res.ok, reason: res.ok ? '' : JSON.stringify(data).slice(0, 300) };
  } catch (err) {
    return { sent: false, reason: String(err).slice(0, 200) };
  }
}

// ---------- Shared helpers (from original) ----------

function malaysiaDate(d) {
  return new Date((d ? d.getTime() : Date.now()) + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

async function bump(ORDERS, key) {
  const cur = parseInt((await ORDERS.get(key)) || '0', 10);
  await ORDERS.put(key, String(cur + 1));
  return cur + 1;
}

function publicOrder(raw, corsHeaders) {
  const r = JSON.parse(raw);
  return json({ paid: true, ref: r.ref, amount: r.amount, currency: r.currency }, 200, corsHeaders);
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

async function configValue(env, ORDERS, name, kvKey) {
  const fromEnv = env[name];
  if (fromEnv) return fromEnv;
  return await ORDERS.get(kvKey);
}

async function stripeKeyFor(env, ORDERS, pkgId) {
  const country = String(pkgId).split('-')[0];
  const thread = country === 'services' ? 'ecommerce' : 'travel';
  const specific = await ORDERS.get('config:stripe_key_' + thread);
  if (specific) return specific;
  return await configValue(env, ORDERS, 'STRIPE_KEY', 'config:stripe_key');
}

async function sendEmail(env, ORDERS, subject, text) {
  const apiKey = env.RESEND_KEY || '';
  const toRaw =
    env.REPORT_EMAIL || (await ORDERS.get('config:report_email')) || 'sales@northstars.my';
  const to = toRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const from =
    env.EMAIL_FROM ||
    (await ORDERS.get('config:email_from')) ||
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

/* ---------- Daily report ---------- */

async function buildReport(ORDERS, day) {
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

async function sendWhatsApp(env, ORDERS, text) {
  const token = await configValue(env, ORDERS, 'WHATSAPP_TOKEN', 'config:whatsapp_token');
  const phoneId = await configValue(env, ORDERS, 'PHONE_NUMBER_ID', 'config:phone_number_id');
  const adminPhone = await configValue(env, ORDERS, 'ADMIN_PHONE', 'config:admin_phone');
  const template = await configValue(env, ORDERS, 'WHATSAPP_TEMPLATE', 'config:whatsapp_template');
  if (!token || !phoneId || !adminPhone) {
    return { sent: false, reason: 'whatsapp_not_configured' };
  }
  let body;
  if (template) {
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

async function sendCallMeBot(env, ORDERS, text) {
  const apiKey = await configValue(env, ORDERS, 'CALLMEBOT_KEY', 'config:callmebot_key');
  const adminPhone = await configValue(env, ORDERS, 'ADMIN_PHONE', 'config:admin_phone');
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

async function runDailyReport(env, ORDERS) {
  const day = malaysiaDate();
  const report = await buildReport(ORDERS, day);
  const text = buildReportText(report);
  const results = [];
  results.push(Object.assign({ channel: 'meta' }, await sendWhatsApp(env, ORDERS, text)));
  results.push(await sendCallMeBot(env, ORDERS, text));
  results.push(await sendEmail(env, ORDERS, 'تقرير نورث ستار اليومي – ' + day, text));
  report.channels = results;
  report.sent = results.some((r) => r.sent);
  report.sendNote = results
    .map((r) => r.channel + ': ' + (r.sent ? 'sent' : r.reason || 'failed'))
    .join(' | ');
  report.generatedAt = new Date().toISOString();
  await ORDERS.put('report:' + day, JSON.stringify(report));
  return report;
}

// ---------- Main request handler ----------

export default {
  async fetch(request, env, _ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // Allowed browser origin.
    const allowedOrigin =
      typeof env.ALLOWED_ORIGIN !== 'undefined' && env.ALLOWED_ORIGIN
        ? env.ALLOWED_ORIGIN
        : 'https://northstars.my';
    const corsHeaders = cors(allowedOrigin);

    if (method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    // Initialize D1 schema on every request (idempotent).
    let DB = env.ADMIN_DB;
    if (DB) {
      try {
        await ensureSchema(env);
      } catch {
        /* D1 may not be configured yet */
      }
    }

    // Rate limiting for write-heavy admin endpoints.
    if (
      path.startsWith(ADMIN_PATH_PREFIX) &&
      (method === 'POST' || method === 'PUT' || method === 'DELETE')
    ) {
      if (DB) {
        if (!(await checkRateLimit(DB, request))) {
          return json({ error: 'rate_limited' }, 429, corsHeaders);
        }
      }
    }

    // ---------- PUBLIC ROUTES ----------

    // Stripe webhook
    if (path === '/api/stripe-webhook' && method === 'POST') {
      const payload = await request.text();
      const signature = request.headers.get('Stripe-Signature') || '';
      const secrets = [
        typeof env.STRIPE_WEBHOOK_SECRET !== 'undefined' ? env.STRIPE_WEBHOOK_SECRET : ''
      ];
      if (env.ADMIN_DB) {
        try {
          const extra = await env.ADMIN_DB.prepare(
            "SELECT value FROM admin_kv WHERE key LIKE 'config:stripe_webhook_secret_%'"
          ).all();
          for (const k of extra.results) secrets.push(k.value || '');
        } catch {
          /* admin_kv may not exist yet */
        }
      }
      let valid = false;
      for (const sec of secrets) {
        if (sec && (await verifyStripeSignature(payload, signature, sec))) {
          valid = true;
          break;
        }
      }
      if (!valid) return json({ error: 'invalid signature' }, 400, corsHeaders);

      const event = JSON.parse(payload);
      const session = event.data && event.data.object;
      if (session && session.object === 'checkout.session') {
        const paid =
          event.type === 'checkout.session.async_payment_succeeded' ||
          (event.type === 'checkout.session.completed' && session.payment_status === 'paid');
        if (paid) {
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
          await env.ORDERS.put('session:' + record.sessionId, JSON.stringify(record));
          if (record.ref) await env.ORDERS.put('order:' + record.ref, JSON.stringify(record));
        }
      }
      return json({ received: true }, 200, corsHeaders);
    }

    // Payment status by session id
    const sessionMatch = path.match(/^\/api\/order\/session\/([A-Za-z0-9_-]+)$/);
    if (sessionMatch && method === 'GET') {
      const raw = await env.ORDERS.get('session:' + sessionMatch[1]);
      return raw ? publicOrder(raw, corsHeaders) : json({ paid: false }, 404, corsHeaders);
    }

    // Payment status by order ref
    const orderMatch = path.match(/^\/api\/order\/([A-Za-z0-9_-]+)$/);
    if (orderMatch && method === 'GET') {
      const raw = await env.ORDERS.get('order:' + orderMatch[1]);
      return raw ? publicOrder(raw, corsHeaders) : json({ paid: false }, 404, corsHeaders);
    }

    // Funnel events
    const eventMatch = path.match(/^\/api\/event\/([A-Za-z0-9_-]+)$/);
    if (eventMatch && method === 'POST') {
      const key = 'stat:' + eventMatch[1];
      const current = parseInt((await env.ORDERS.get(key)) || '0', 10);
      await env.ORDERS.put(key, String(current + 1));
      return json({ ok: true }, 200, corsHeaders);
    }

    // Lead capture
    if (path === '/api/lead' && method === 'POST') {
      try {
        const body = await readBody(request);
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
        await env.ORDERS.put(id, JSON.stringify(record));
        const key = 'stat:quote_request';
        const current = parseInt((await env.ORDERS.get(key)) || '0', 10);
        await env.ORDERS.put(key, String(current + 1));
        const NL = String.fromCharCode(10);
        const mail = await sendEmail(
          env,
          env.ORDERS,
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
        return json({ ok: true, email: mail.sent }, 200, corsHeaders);
      } catch {
        return json({ error: 'invalid payload' }, 400, corsHeaders);
      }
    }

    // Stats
    if (path === '/api/stats' && method === 'GET') {
      const list = await env.ORDERS.list({ prefix: 'stat:' });
      const stats = {};
      for (const k of list.keys) {
        stats[k.name.replace('stat:', '')] = parseInt((await env.ORDERS.get(k.name)) || '0', 10);
      }
      return json(stats, 200, corsHeaders);
    }

    // Visitor counter
    if (path === '/api/visit' && method === 'POST') {
      const country = (request.cf && request.cf.country) || 'XX';
      await bump(env.ORDERS, 'visit:' + country);
      await bump(env.ORDERS, 'visit:total');
      const day = malaysiaDate();
      await bump(env.ORDERS, 'd:' + day + ':c:' + country);
      await bump(env.ORDERS, 'd:' + day + ':e:visit');
      return json({ ok: true, country }, 200, corsHeaders);
    }

    // Funnel track
    if (path === '/api/track' && method === 'POST') {
      let body = {};
      try {
        body = await readBody(request);
      } catch {
        /* ignore */
      }
      const name = String(body.event || '')
        .replace(/[^A-Za-z0-9_-]/g, '')
        .slice(0, 40);
      if (!name) return json({ error: 'missing event' }, 400, corsHeaders);
      const day = malaysiaDate();
      await bump(env.ORDERS, 'd:' + day + ':e:' + name);
      return json({ ok: true }, 200, corsHeaders);
    }

    // Dynamic Stripe Checkout
    if (path === '/api/checkout' && method === 'POST') {
      let body = {};
      try {
        body = await readBody(request);
      } catch {
        /* ignore */
      }

      // Cloudflare Turnstile verification for checkout
      const turnstileToken = String(body.turnstile_token || '').trim();
      if (turnstileToken) {
        const turnstileSecret =
          typeof env.TURNSTILE_SECRET_KEY !== 'undefined' ? env.TURNSTILE_SECRET_KEY : '';
        if (turnstileSecret) {
          try {
            const verifyRes = await fetch(
              'https://challenges.cloudflare.com/turnstile/v0/siteverify',
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body:
                  'secret=' +
                  encodeURIComponent(turnstileSecret) +
                  '&response=' +
                  encodeURIComponent(turnstileToken) +
                  '&remoteip=' +
                  encodeURIComponent(clientIP(request))
              }
            );
            const verifyData = await verifyRes.json();
            if (!verifyData.success) {
              return json(
                {
                  error: 'turnstile_failed',
                  detail: verifyData['error-codes']?.join(', ') || 'unknown'
                },
                403,
                corsHeaders
              );
            }
          } catch {
            /* Turnstile verification error - allow through */
          }
        }
      }

      const pkgId = String(body.pkgId || '').slice(0, 40);
      const ref = String(body.ref || '').slice(0, 40);
      const mode = body.mode === 'deposit' ? 'deposit' : 'full';
      const date = String(body.date || '');
      const addons = Array.isArray(body.addons) ? body.addons : [];

      const stripeKey = await stripeKeyFor(env, env.ORDERS, pkgId);
      const priceRaw = await env.ORDERS.get('config:price_map');
      if (!stripeKey || !priceRaw)
        return json({ error: 'checkout_not_configured' }, 503, corsHeaders);
      const map = JSON.parse(priceRaw);
      const base = map.packages && map.packages[pkgId];
      if (!base) return json({ error: 'unknown_package' }, 400, corsHeaders);

      // Stock check via D1
      if (env.ADMIN_DB) {
        try {
          const stock = await env.ADMIN_DB.prepare(
            'SELECT quantity, reserved FROM stock_items WHERE id = ?'
          )
            .bind(pkgId)
            .first();
          if (stock) {
            const available = stock.quantity - stock.reserved;
            const needed = mode === 'deposit' ? Math.round((base * 0.2) / 10) * 10 : base;
            if (available < needed) {
              return json({ error: 'out_of_stock' }, 409, corsHeaders);
            }
          }
        } catch {
          /* stock check failure – allow checkout */
        }
      }

      let mult = 1;
      if (base >= 50) {
        (map.seasons || []).some(function (s) {
          const from = s.from;
          const to = s.to;
          if (!date) return false;
          const monthDay = date.slice(5);
          if (from.length === 5 && to.length === 5) {
            return from <= to
              ? monthDay >= from && monthDay <= to
              : monthDay >= from || monthDay <= to;
          }
          return date >= from && date <= to;
        });
      }
      let amount = base * mult;
      addons.forEach(function (id) {
        const p = map.addons && map.addons[id];
        if (p) amount += p;
      });
      if (mode === 'deposit') amount = Math.round((amount * 0.2) / 10) * 10;
      amount = Math.round(amount / 10) * 10;
      if (amount < 1) return json({ error: 'invalid_amount' }, 400, corsHeaders);

      const name_ = (map.names && map.names[pkgId]) || pkgId;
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
        name_ + (mode === 'deposit' ? ' (دفعة حجز)' : '')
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
          corsHeaders
        );
      return json({ url: data.url, id: data.id, amount }, 200, corsHeaders);
    }

    // ---------- Workers AI: Travel Itinerary Planner ----------
    // Free tier: 10,000 requests/day using Llama-3.1-8B-Instruct
    if (path === '/api/ai/itinerary' && method === 'POST') {
      try {
        const body = await readBody(request);
        const destination = String(body.destination || '').slice(0, 100);
        const days = parseInt(body.days || '0', 10);
        const budget = parseInt(body.budget || '0', 10);
        const interests = Array.isArray(body.interests)
          ? body.interests.join(', ')
          : String(body.interests || '').slice(0, 200);
        const travelers = parseInt(body.travelers || '1', 10);

        if (!destination || !days || !budget) {
          return json({ error: 'destination, days, and budget are required' }, 400, corsHeaders);
        }

        if (!env.AI) {
          return json({ error: 'ai_not_configured' }, 503, corsHeaders);
        }

        const prompt = `Create a ${days}-day travel itinerary for ${destination} for ${travelers} traveler(s) with a total budget of ${budget} MYR. Interests: ${interests}. Provide a day-by-day plan with morning, afternoon, and evening activities, estimated costs in MYR, halal food recommendations, and practical tips for Arabic-speaking travelers. Format as a structured JSON with keys: destination, days, budget, travelers, itinerary (array of {day, title, activities: [{time, activity, cost_my r, notes}], daily_total_my r}, total_estimated_my r, halal_restaurants, tips).`;

        const response = await env.AI.run('@cf/meta/llama-3.2-3b-instruct', {
          messages: [
            {
              role: 'system',
              content:
                'You are an expert travel planner specializing in halal-friendly travel for Arabic-speaking travelers. Respond only with valid JSON.'
            },
            { role: 'user', content: prompt }
          ],
          max_tokens: 1500
        });

        await bump(env.ORDERS, 'stat:ai_itinerary_request');

        return json(
          {
            ok: true,
            destination,
            days,
            budget,
            travelers,
            itinerary: response
          },
          200,
          corsHeaders
        );
      } catch (err) {
        return json({ error: 'ai_error', detail: String(err).slice(0, 200) }, 502, corsHeaders);
      }
    }

    // ---------- ADMIN ROUTES (D1 + RBAC) ----------

    if (path.startsWith(ADMIN_PATH_PREFIX) && env.ADMIN_DB) {
      // ----- Auth routes (no session required) -----
      if (path === '/api/admin/auth/request-otp' && method === 'POST') {
        const body = await readBody(request);
        const email = String(body.email || '')
          .toLowerCase()
          .trim();
        if (!email || !email.includes('@')) {
          return json({ error: 'invalid_email' }, 400, corsHeaders);
        }

        // Cloudflare Turnstile verification
        const turnstileToken = String(body.turnstile_token || '').trim();
        if (turnstileToken) {
          const turnstileSecret =
            typeof env.TURNSTILE_SECRET_KEY !== 'undefined' ? env.TURNSTILE_SECRET_KEY : '';
          if (turnstileSecret) {
            try {
              const verifyRes = await fetch(
                'https://challenges.cloudflare.com/turnstile/v0/siteverify',
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                  body:
                    'secret=' +
                    encodeURIComponent(turnstileSecret) +
                    '&response=' +
                    encodeURIComponent(turnstileToken) +
                    '&remoteip=' +
                    encodeURIComponent(clientIP(request))
                }
              );
              const verifyData = await verifyRes.json();
              if (!verifyData.success) {
                return json(
                  {
                    error: 'turnstile_failed',
                    detail: verifyData['error-codes']?.join(', ') || 'unknown'
                  },
                  403,
                  corsHeaders
                );
              }
            } catch {
              /* Turnstile verification failed - allow through but log */
            }
          }
        }

        const user = await env.ADMIN_DB.prepare(
          'SELECT id, role FROM admin_users WHERE email = ? AND is_active = 1'
        )
          .bind(email)
          .first();
        if (!user) {
          return json({ ok: true, message: 'If the email exists, an OTP has been sent.' });
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpHash = await sha256Hex(otp);
        const expires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();
        await env.ADMIN_DB.prepare(
          `INSERT OR REPLACE INTO admin_sessions (id, user_id, token_hash, expires_at, ip, user_agent)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(
            'otp_' + user.id,
            user.id,
            otpHash,
            expires,
            clientIP(request),
            request.headers.get('user-agent') || ''
          )
          .run();
        const emailResult = await sendOtpEmail(env, email, otp, 'login');
        await audit(
          env.ADMIN_DB,
          null,
          'request_otp',
          'admin_user',
          user.id,
          'OTP requested for ' + email,
          clientIP(request)
        );
        return json(
          {
            ok: true,
            email_sent: emailResult.sent,
            message: emailResult.sent ? 'OTP sent to ' + email : 'Email service not configured.'
          },
          200,
          corsHeaders
        );
      }

      if (path === '/api/admin/auth/verify-otp' && method === 'POST') {
        const body = await readBody(request);
        const email = String(body.email || '')
          .toLowerCase()
          .trim();
        const otp = String(body.otp || '').trim();
        if (!email || !otp) {
          return json({ error: 'missing_credentials' }, 400, corsHeaders);
        }
        const user = await env.ADMIN_DB.prepare(
          'SELECT id, email, role, is_active FROM admin_users WHERE email = ? AND is_active = 1'
        )
          .bind(email)
          .first();
        if (!user) return json({ error: 'invalid_otp' }, 401, corsHeaders);
        const session = await env.ADMIN_DB.prepare(
          'SELECT token_hash, expires_at FROM admin_sessions WHERE id = ? AND user_id = ?'
        )
          .bind('otp_' + user.id, user.id)
          .first();
        if (!session) return json({ error: 'invalid_otp' }, 401, corsHeaders);
        if (new Date(session.expires_at) <= new Date()) {
          await env.ADMIN_DB.prepare('DELETE FROM admin_sessions WHERE id = ?')
            .bind('otp_' + user.id)
            .run();
          return json({ error: 'otp_expired' }, 401, corsHeaders);
        }
        const otpHash = await sha256Hex(otp);
        if (session.token_hash !== otpHash) {
          return json({ error: 'invalid_otp' }, 401, corsHeaders);
        }
        await env.ADMIN_DB.prepare('DELETE FROM admin_sessions WHERE id = ?')
          .bind('otp_' + user.id)
          .run();
        const sessionId = makeId();
        const token = crypto.randomUUID() + crypto.randomUUID();
        const tokenHash = await sha256Hex(token);
        const sessionExpires = new Date(
          Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000
        ).toISOString();
        await env.ADMIN_DB.prepare(
          `INSERT INTO admin_sessions (id, user_id, token_hash, expires_at, ip, user_agent)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(
            sessionId,
            user.id,
            tokenHash,
            sessionExpires,
            clientIP(request),
            request.headers.get('user-agent') || ''
          )
          .run();
        await audit(
          env.ADMIN_DB,
          { id: user.id, email: user.email, role: user.role },
          'login',
          'admin_session',
          sessionId,
          'OTP login',
          clientIP(request)
        );
        return json(
          {
            ok: true,
            token,
            user: { id: user.id, email: user.email, role: user.role },
            expires_at: sessionExpires
          },
          200,
          corsHeaders
        );
      }

      if (path === '/api/admin/auth/logout' && method === 'POST') {
        const auth = request.headers.get('authorization') || '';
        const token = auth.replace(/^Bearer\s/i, '').trim();
        if (token) {
          const tokenHash = await sha256Hex(token);
          const row = await env.ADMIN_DB.prepare(
            'SELECT user_id FROM admin_sessions WHERE token_hash = ?'
          )
            .bind(tokenHash)
            .first();
          if (row) {
            await env.ADMIN_DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?')
              .bind(tokenHash)
              .run();
            await audit(
              env.ADMIN_DB,
              null,
              'logout',
              'admin_session',
              row.user_id,
              'Session logout',
              clientIP(request)
            );
          }
        }
        return json({ ok: true }, 200, corsHeaders);
      }

      if (path === '/api/admin/auth/me' && method === 'GET') {
        const accessUser = getAccessUser(request);
        if (accessUser) {
          return json(
            {
              ok: true,
              user: { id: accessUser.id, email: accessUser.email, role: accessUser.role }
            },
            200,
            corsHeaders
          );
        }
        const auth = request.headers.get('authorization') || '';
        const token = auth.replace(/^Bearer\s/i, '').trim();
        const user = await getSessionUser(env.ADMIN_DB, token);
        if (!user) return json({ error: 'unauthenticated' }, 401, corsHeaders);
        return json({ ok: true, user }, 200, corsHeaders);
      }

      // ----- RBAC middleware -----
      // Priority: Cloudflare Zero Trust Access headers > Bearer token > legacy URL token
      let sessionUser;
      const accessUser = getAccessUser(request);
      if (accessUser) {
        sessionUser = {
          id: accessUser.id,
          email: accessUser.email,
          role: accessUser.role,
          sessionId: 'access_' + accessUser.id
        };
      } else {
        const auth = request.headers.get('authorization') || '';
        const token = auth.replace(/^Bearer\s/i, '').trim();
        sessionUser = await getSessionUser(env.ADMIN_DB, token);
        if (!sessionUser) return json({ error: 'unauthenticated' }, 401, corsHeaders);

        // Legacy token fallback (deprecated)
        const legacyToken = typeof env.ADMIN_TOKEN !== 'undefined' ? env.ADMIN_TOKEN : '';
        const urlToken = url.searchParams.get('token');
        if (!token && urlToken && legacyToken && urlToken === legacyToken) {
          sessionUser.role = 'super_admin';
        }
      }

      if (!sessionUser.is_active) return json({ error: 'account_inactive' }, 403, corsHeaders);

      // ----- Orders endpoint -----
      if (path === '/api/admin/orders' && method === 'GET') {
        const orderList = await env.ORDERS.list({ prefix: 'order:' });
        const orders = [];
        for (const key of orderList.keys) {
          const raw = await env.ORDERS.get(key.name);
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
        const leadList = await env.ORDERS.list({ prefix: 'lead:' });
        const leads = [];
        for (const key of leadList.keys) {
          const raw = await env.ORDERS.get(key.name);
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
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'view_orders',
          'admin_orders',
          'all',
          'Viewed orders and leads',
          clientIP(request)
        );
        return json(
          { orders, leads, counts: { orders: orders.length, leads: leads.length } },
          200,
          corsHeaders
        );
      }

      // ----- Stock endpoints -----
      if (path === '/api/admin/stock' && method === 'GET') {
        const items = await env.ADMIN_DB.prepare(
          'SELECT * FROM stock_items ORDER BY type, name'
        ).all();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'view_stock',
          'stock_items',
          'all',
          'Viewed stock inventory',
          clientIP(request)
        );
        return json({ items: items.results }, 200, corsHeaders);
      }

      if (path === '/api/admin/stock/adjust' && method === 'POST') {
        if (roleLevel(sessionUser.role) < 1) return json({ error: 'forbidden' }, 403, corsHeaders);
        const body = await readBody(request);
        const stockItemId = String(body.stock_item_id || '').trim();
        const changeType = String(body.change_type || '').trim();
        const quantityChange = parseInt(body.quantity_change || '0', 10);
        const reason = String(body.reason || '').trim();
        if (
          !stockItemId ||
          !changeType ||
          !['sale', 'restock', 'adjustment', 'refund'].includes(changeType)
        ) {
          return json({ error: 'invalid_stock_adjustment' }, 400, corsHeaders);
        }
        const item = await env.ADMIN_DB.prepare('SELECT * FROM stock_items WHERE id = ?')
          .bind(stockItemId)
          .first();
        if (!item) return json({ error: 'stock_item_not_found' }, 404, corsHeaders);
        const newQty = item.quantity + quantityChange;
        if (newQty < 0) return json({ error: 'insufficient_stock' }, 409, corsHeaders);
        await env.ADMIN_DB.prepare(
          "UPDATE stock_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?"
        )
          .bind(newQty, stockItemId)
          .run();
        await env.ADMIN_DB.prepare(
          `INSERT INTO stock_adjustments (id, stock_item_id, change_type, quantity_change, reason, performed_by)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(makeId(), stockItemId, changeType, quantityChange, reason, sessionUser.id)
          .run();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'adjust_stock',
          'stock_item',
          stockItemId,
          `${changeType} ${quantityChange}: ${reason}`,
          clientIP(request)
        );
        return json({ ok: true, new_quantity: newQty }, 200, corsHeaders);
      }

      // ----- User management (super_admin only) -----
      if (path === '/api/admin/users' && method === 'GET') {
        if (roleLevel(sessionUser.role) < 3) return json({ error: 'forbidden' }, 403, corsHeaders);
        const users = await env.ADMIN_DB.prepare(
          'SELECT id, email, alias_email, name, role, is_active, profile_photo_url, created_at FROM admin_users ORDER BY created_at DESC'
        ).all();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'view_users',
          'admin_users',
          'all',
          'Viewed admin users',
          clientIP(request)
        );
        return json({ users: users.results }, 200, corsHeaders);
      }

      if (path === '/api/admin/users' && method === 'POST') {
        if (roleLevel(sessionUser.role) < 3) return json({ error: 'forbidden' }, 403, corsHeaders);
        const body = await readBody(request);
        const email = String(body.email || '')
          .toLowerCase()
          .trim();
        const alias_email =
          String(body.alias_email || '')
            .toLowerCase()
            .trim() || null;
        const name = String(body.name || '').trim();
        const role = String(body.role || 'staff').trim();
        if (!email || !email.includes('@'))
          return json({ error: 'invalid_email' }, 400, corsHeaders);
        if (!['super_admin', 'admin', 'staff'].includes(role))
          return json({ error: 'invalid_role' }, 400, corsHeaders);
        const existing = await env.ADMIN_DB.prepare('SELECT id FROM admin_users WHERE email = ?')
          .bind(email)
          .first();
        if (existing) return json({ error: 'user_exists' }, 409, corsHeaders);
        const id = makeId();
        await env.ADMIN_DB.prepare(
          'INSERT INTO admin_users (id, email, alias_email, name, role, is_active) VALUES (?, ?, ?, ?, ?, 1)'
        )
          .bind(id, email, alias_email, name, role)
          .run();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'create_user',
          'admin_user',
          id,
          `Created ${role}: ${email}`,
          clientIP(request)
        );
        return json({ ok: true, user: { id, email, alias_email, name, role } }, 200, corsHeaders);
      }

      if (path.match(/^\/api\/admin\/users\/([^/]+)$/) && method === 'DELETE') {
        if (roleLevel(sessionUser.role) < 3) return json({ error: 'forbidden' }, 403, corsHeaders);
        const userId = path.match(/^\/api\/admin\/users\/([^/]+)$/)[1];
        if (userId === sessionUser.id)
          return json({ error: 'cannot_delete_self' }, 400, corsHeaders);
        // Supreme leaders cannot delete each other
        const target = await env.ADMIN_DB.prepare(
          'SELECT id, email, role FROM admin_users WHERE id = ?'
        )
          .bind(userId)
          .first();
        if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
        if (
          target.role === 'super_admin' &&
          sessionUser.role === 'super_admin' &&
          target.id !== sessionUser.id
        ) {
          return json({ error: 'cannot_delete_supreme_leader' }, 403, corsHeaders);
        }
        await env.ADMIN_DB.prepare('DELETE FROM admin_users WHERE id = ?').bind(userId).run();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'delete_user',
          'admin_user',
          userId,
          'Deleted admin user',
          clientIP(request)
        );
        return json({ ok: true }, 200, corsHeaders);
      }

      if (path.match(/^\/api\/admin\/users\/([^/]+)\/role$/) && method === 'PUT') {
        if (roleLevel(sessionUser.role) < 3) return json({ error: 'forbidden' }, 403, corsHeaders);
        const userId = path.match(/^\/api\/admin\/users\/([^/]+)\/role$/)[1];
        const target = await env.ADMIN_DB.prepare(
          'SELECT id, email, role FROM admin_users WHERE id = ?'
        )
          .bind(userId)
          .first();
        if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
        // Cannot change supreme leader role
        if (target.role === 'super_admin')
          return json({ error: 'cannot_change_supreme_leader_role' }, 403, corsHeaders);
        const body = await readBody(request);
        const newRole = String(body.role || '').trim();
        if (!['super_admin', 'admin', 'staff'].includes(newRole))
          return json({ error: 'invalid_role' }, 400, corsHeaders);
        await env.ADMIN_DB.prepare(
          "UPDATE admin_users SET role = ?, updated_at = datetime('now') WHERE id = ?"
        )
          .bind(newRole, userId)
          .run();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'change_user_role',
          'admin_user',
          userId,
          `Changed role from ${target.role} to ${newRole}`,
          clientIP(request)
        );
        return json({ ok: true, user_id: userId, new_role: newRole }, 200, corsHeaders);
      }

      if (path.match(/^\/api\/admin\/users\/([^/]+)\/profile\/photo$/) && method === 'GET') {
        if (roleLevel(sessionUser.role) < 1) return json({ error: 'forbidden' }, 403, corsHeaders);
        const userId = path.match(/^\/api\/admin\/users\/([^/]+)\/profile\/photo$/)[1];
        const user = await env.ADMIN_DB.prepare(
          'SELECT id, email, profile_photo_url FROM admin_users WHERE id = ?'
        )
          .bind(userId)
          .first();
        if (!user) return json({ error: 'user_not_found' }, 404, corsHeaders);
        return json(
          {
            ok: true,
            user_id: user.id,
            email: user.email,
            profile_photo_url: user.profile_photo_url || null
          },
          200,
          corsHeaders
        );
      }

      if (path.match(/^\/api\/admin\/users\/([^/]+)\/profile\/photo$/) && method === 'POST') {
        if (roleLevel(sessionUser.role) < 1) return json({ error: 'forbidden' }, 403, corsHeaders);
        const userId = path.match(/^\/api\/admin\/users\/([^/]+)\/profile\/photo$/)[1];
        const target = await env.ADMIN_DB.prepare('SELECT id FROM admin_users WHERE id = ?')
          .bind(userId)
          .first();
        if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
        const body = await readBody(request);
        const photoUrl = String(body.photo_url || '').trim();
        if (!photoUrl) return json({ error: 'photo_url_required' }, 400, corsHeaders);
        // Validate URL format
        try {
          new URL(photoUrl);
        } catch {
          return json({ error: 'invalid_photo_url' }, 400, corsHeaders);
        }
        await env.ADMIN_DB.prepare(
          "UPDATE admin_users SET profile_photo_url = ?, updated_at = datetime('now') WHERE id = ?"
        )
          .bind(photoUrl, userId)
          .run();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'update_profile_photo',
          'admin_user',
          userId,
          'Updated profile photo',
          clientIP(request)
        );
        return json({ ok: true, user_id: userId, profile_photo_url: photoUrl }, 200, corsHeaders);
      }

      // ----- Audit logs (super_admin + admin) -----
      if (path === '/api/admin/audit' && method === 'GET') {
        if (roleLevel(sessionUser.role) < 2) return json({ error: 'forbidden' }, 403, corsHeaders);
        const limit = parseInt(url.searchParams.get('limit') || '50', 10);
        const logs = await env.ADMIN_DB.prepare(
          `SELECT al.*, u.email AS actor_email FROM audit_logs al
           LEFT JOIN admin_users u ON u.id = al.user_id
           ORDER BY al.created_at DESC LIMIT ?`
        )
          .bind(limit)
          .all();
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'view_audit',
          'audit_logs',
          'all',
          'Viewed audit logs',
          clientIP(request)
        );
        return json({ logs: logs.results }, 200, corsHeaders);
      }

      return json({ error: 'not found' }, 404, corsHeaders);
    }

    // ---------- LEGACY ADMIN (token-based, no D1) ----------

    if (path === '/api/admin/orders' && method === 'GET' && !env.ADMIN_DB) {
      const legacyToken = typeof env.ADMIN_TOKEN !== 'undefined' ? env.ADMIN_TOKEN : '';
      const urlToken = url.searchParams.get('token') || request.headers.get('x-admin-token');
      if (!(urlToken && legacyToken && urlToken === legacyToken)) {
        return json({ error: 'unauthorized' }, 401, corsHeaders);
      }
      const orderList = await env.ORDERS.list({ prefix: 'order:' });
      const orders = [];
      for (const key of orderList.keys) {
        const raw = await env.ORDERS.get(key.name);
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
      const leadList = await env.ORDERS.list({ prefix: 'lead:' });
      const leads = [];
      for (const key of leadList.keys) {
        const raw = await env.ORDERS.get(key.name);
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
        corsHeaders
      );
    }

    // Admin: daily reports (protected)
    if (path === '/api/reports' && method === 'GET') {
      const legacyToken = typeof env.ADMIN_TOKEN !== 'undefined' ? env.ADMIN_TOKEN : '';
      const urlToken = url.searchParams.get('token') || request.headers.get('x-admin-token');
      if (!(urlToken && legacyToken && urlToken === legacyToken)) {
        if (env.ADMIN_DB) {
          const auth = request.headers.get('authorization') || '';
          const token = auth.replace(/^Bearer\s/i, '').trim();
          const sessionUser = await getSessionUser(env.ADMIN_DB, token);
          if (!sessionUser) return json({ error: 'unauthorized' }, 401, corsHeaders);
        } else {
          return json({ error: 'unauthorized' }, 401, corsHeaders);
        }
      }
      const today = malaysiaDate();
      const list = await env.ORDERS.list({ prefix: 'report:' });
      const dates = list.keys
        .map((k) => k.name.replace('report:', ''))
        .sort()
        .reverse()
        .slice(0, 30);
      const reports = [];
      if (!dates.includes(today)) {
        const live = await runDailyReport(env, env.ORDERS);
        live.live = true;
        reports.push(live);
      }
      for (const d of dates) {
        const raw = await env.ORDERS.get('report:' + d);
        if (raw) reports.push(JSON.parse(raw));
      }
      return json({ reports }, 200, corsHeaders);
    }

    // Admin: generate today's report on demand (protected)
    if (path === '/api/reports/run' && method === 'POST') {
      const legacyToken = typeof env.ADMIN_TOKEN !== 'undefined' ? env.ADMIN_TOKEN : '';
      const urlToken = url.searchParams.get('token') || request.headers.get('x-admin-token');
      if (!(urlToken && legacyToken && urlToken === legacyToken)) {
        if (env.ADMIN_DB) {
          const auth = request.headers.get('authorization') || '';
          const token = auth.replace(/^Bearer\s/i, '').trim();
          const sessionUser = await getSessionUser(env.ADMIN_DB, token);
          if (!sessionUser) return json({ error: 'unauthorized' }, 401, corsHeaders);
        } else {
          return json({ error: 'unauthorized' }, 401, corsHeaders);
        }
      }
      const report = await runDailyReport(env, env.ORDERS);
      return json(report, 200, corsHeaders);
    }

    if (path === '/api/visitors' && method === 'GET') {
      const list = await env.ORDERS.list({ prefix: 'visit:' });
      let total = 0;
      const countries = [];
      for (const k of list.keys) {
        const code = k.name.replace('visit:', '');
        const count = parseInt((await env.ORDERS.get(k.name)) || '0', 10);
        if (code === 'total') {
          total = count;
          continue;
        }
        countries.push({ code, count });
      }
      countries.sort((a, b) => b.count - a.count);
      return json({ total, countries, countryCount: countries.length }, 200, corsHeaders);
    }

    return json({ error: 'not found' }, 404, corsHeaders);
  },

  async scheduled(controller, env, _ctx) {
    await runDailyReport(env, env.ORDERS);
  }
};
