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
//     POST /api/store/checkout         store cart checkout (server-priced, stock reserved)
//     GET  /api/store/order/session/:id buyer order by Stripe session (post-payment)
//     GET  /api/store/order/:ref        buyer order by reference (+ ?email=)
//     GET  /api/products               public store catalogue (availability included)
//     GET  /api/products/:slug         one store product
//     POST /api/chin-chao              server AI fallback for Chin-Chao (Workers AI)
//   ADMIN (D1 + RBAC + OTP):
//     POST /api/admin/auth/request-otp  send OTP to email
//     POST /api/admin/auth/verify-otp   verify OTP, create session
//     POST /api/admin/auth/logout       invalidate session
//     POST /api/admin/auth/refresh      extend the current session (sliding TTL)
//     GET  /api/admin/auth/me           get current session user
//     PUT  /api/admin/auth/me           update own name / email / photo
//     GET  /api/admin/auth/backup-codes remaining 2FA backup codes
//     POST /api/admin/auth/backup-codes generate 10 new backup codes (replaces old)
//     GET  /api/admin/orders            list paid orders + leads (RBAC)
//     GET  /api/admin/orders/:ref       order detail
//     PUT  /api/admin/orders/:ref/status  set paid/fulfilled/cancelled/refunded (+ notes)
//     POST /api/admin/orders/:ref/receipt resend the booking receipt email (admin+)
//     POST /api/admin/orders/:ref/refund  initiate a Stripe refund (super_admin)
//     POST /api/admin/orders/:ref/fulfill create a shipment + notify the buyer
//     POST /api/admin/orders/:ref/deliver mark the latest shipment delivered
//     POST /api/admin/orders/backfill    import legacy KV orders into D1 (super_admin)
//     GET  /api/admin/reports           list stored daily reports
//     POST /api/admin/reports/run       generate today's report
//     DELETE /api/admin/reports/:date   delete a stored report (super_admin)
//     GET  /api/admin/reports/settings  automatic report on/off
//     PUT  /api/admin/reports/settings  toggle automatic report (admin+)
//     GET  /api/admin/stats             dashboard totals (orders, leads, revenue, stock)
//     GET  /api/admin/stats/revenue     30-day revenue series
//     GET  /api/admin/stock             list stock items (RBAC)
//     POST /api/admin/stock             create stock item (admin+)
//     PUT  /api/admin/stock/:id         edit stock item (admin+)
//     DELETE /api/admin/stock/:id       delete stock item (super_admin)
//     POST /api/admin/stock/adjust      adjust stock quantity (RBAC: admin+)
//     GET  /api/admin/stock/history     adjustment trail (admin+)
//     GET  /api/admin/products          list the store catalogue (RBAC)
//     POST /api/admin/products          create a store product (admin+)
//     PUT  /api/admin/products/:id      edit a product (+ images)
//     DELETE /api/admin/products/:id   archive a product (super_admin)
//     POST /api/admin/products/:id/variants        add a variant (admin+)
//     PUT  /api/admin/products/:id/variants/:vid   edit a variant (admin+)
//     DELETE /api/admin/products/:id/variants/:vid archive a variant (super_admin)
//     GET  /api/admin/alerts/low-stock  low-stock list + alert setting
//     PUT  /api/admin/alerts/low-stock  enable/disable the nightly digest (admin+)
//     GET  /api/admin/users             list admin users (super_admin only)
//     POST /api/admin/users             create admin user (super_admin only)
//     PUT  /api/admin/users/:id         update role/active/name/alias/unlock (super_admin)
//     POST /api/admin/users/:id/send-otp resend login OTP to a user (super_admin)
//     DELETE /api/admin/users/:id       delete admin user (super_admin)
//     GET  /api/admin/sessions          list own sessions
//     DELETE /api/admin/sessions/:id    revoke a session
//     GET/PUT /api/admin/security/ip-allowlist  admin IP allowlist (super_admin)
//     GET  /api/admin/audit             audit logs (super_admin/admin, limit/offset/from/to/user/action/resource)
//     GET  /api/admin/health            DB/KV/Integration status
//     GET  /api/admin/rtc/ice           WebRTC ICE servers (STUN + short-lived TURN)
//   STAFF (RBAC):
//     GET/POST /api/admin/staff/threads              list/create threads
//     GET/POST /api/admin/staff/threads/:id/messages list/send messages
//     PUT  /api/admin/staff/threads/:id/archive      archive a thread (members)
//     POST /api/admin/staff/inquiries/reply          reply to an inquiry by email (admin+)
//
// Bindings (wrangler.toml):
//   ORDERS                 Workers KV namespace
//   ADMIN_DB               D1 database (admin users, sessions, stock, audit)
//   STRIPE_WEBHOOK_SECRET  secret text (whsec_...)
//   STRIPE_KEY             shared Stripe secret key (or KV config:stripe_key)
//                          Per business (falls back to the shared key):
//                          KV config:stripe_key_travel / config:stripe_key_ecommerce
//                          Webhook secrets: STRIPE_WEBHOOK_SECRET plus every
//                          KV config:stripe_webhook_secret_* (all are checked)
//   RESEND_KEY             Resend email API key (for OTP delivery)
//   EMAIL_FROM             default verified sender for group/system mail
//   EMAIL_FROM_TRAVEL      optional per-business sender overrides
//   EMAIL_FROM_ECOMMERCE   (fallback: <business name> <{t,e,v}.info@northstars.my>)
//   EMAIL_FROM_VENTURES
//   ADMIN_SEED_EMAIL       email of the first super_admin (auto-created on init)
//   WHATSAPP_TOKEN, PHONE_NUMBER_ID, ADMIN_PHONE, WHATSAPP_TEMPLATE
//   CALLMEBOT_KEY          optional CallMeBot API key
//   ALLOWED_ORIGIN         CORS origins, comma-separated (default northstars.my + alyafie.my)

// ---------- Constants ----------

import { HERITAGE_SEED } from './heritageSeed.mjs';

// Lazily loaded so the Worker stays a single self-contained script for the
// test harness (which strips ESM imports) while wrangler still bundles
// brevo-otp.mjs for production.
let brevoOtpModule;
async function brevoOtp() {
  if (!brevoOtpModule) brevoOtpModule = await import('./brevo-otp.mjs');
  return brevoOtpModule;
}

const OTP_TTL_MINUTES = 10;
const SESSION_TTL_HOURS = 24;
// After this many wrong OTP codes the account is locked for a while.
const MAX_OTP_FAILURES = 5;
const LOCKOUT_MINUTES = 15;

// ---------- Customer auth (email + password, optional) ----------
// Customer session cookie: HttpOnly, Secure, SameSite=Lax, 30 days.
const CUSTOMER_SESSION_MAX_AGE = 30 * 24 * 60 * 60; // seconds
const CUSTOMER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CUSTOMER_SESSION_COOKIE = 'ns_session';
// Password changes allowed per UTC day.
const MAX_PW_CHANGES_PER_DAY = 5;
// Failed login attempts allowed per email before a 15-minute cooldown.
const MAX_FAILED_LOGINS_PER_EMAIL = 5;
const LOGIN_COOLDOWN_MS = 15 * 60 * 1000;
const PBKDF2_ITERATIONS = 100000;

const ROLE_HIERARCHY = {
  super_admin: 3,
  admin: 2,
  staff: 1
};

// Platforms supported by the unified social publisher (Ayrshare-style names).
// Kept in sync with apps/web/src/data/socialAssistant.ts and the admin UIs.
const SOCIAL_PLATFORMS = [
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'x',
  'linkedin',
  'telegram',
  'whatsapp',
  'pinterest',
  'snapchat',
  'wechat',
  'threads',
  'bluesky',
  'reddit',
  'line'
];

// Provider-side names differ slightly (Ayrshare expects "twitter" for X).
function providerPlatforms(platforms, endpoint) {
  const isAyrshare = /ayrshare\.com/i.test(String(endpoint || ''));
  return platforms.map((platform) => (isAyrshare && platform === 'x' ? 'twitter' : platform));
}

// Platforms the admin allowed in Site settings (empty config = all platforms).
async function allowedSocialPlatforms(env) {
  const configured = String((await env.ORDERS.get('config:social_platforms')) || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => SOCIAL_PLATFORMS.includes(item));
  return configured.length ? configured : SOCIAL_PLATFORMS;
}

// ---------- Email architecture ----------
// Each business owns its own info/sales/contact mailbox so staff only see mail
// for the business they belong to. group@ is the parent inbox for shared mail
// and automated reports. Mirrors @northstars/branding on the website side.
const EMAIL_DOMAIN = 'northstars.my';
const BUSINESS_EMAILS = {
  group: { info: 'group', sales: 'group', contact: 'contact' },
  travel: { info: 't.info', sales: 't.sales', contact: 't.contact' },
  medical: { info: 'm.info', sales: 'm.sales', contact: 'm.contact' },
  ecommerce: { info: 'e.info', sales: 'e.sales', contact: 'e.contact' },
  ventures: { info: 'v.info', sales: 'v.sales', contact: 'v.contact' }
};
const GROUP_EMAIL = BUSINESS_EMAILS.group.info + '@' + EMAIL_DOMAIN;

function businessEmail(business, kind = 'info') {
  const mailboxes = BUSINESS_EMAILS[business] || BUSINESS_EMAILS.group;
  return (mailboxes[kind] || mailboxes.info) + '@' + EMAIL_DOMAIN;
}

const SENDER_NAMES = {
  group: 'Alyafie Group',
  travel: 'NorthStar Travel',
  medical: 'Al-Gharamah Medical Tourism',
  ecommerce: 'Alyafie eCommerce',
  ventures: 'Yusof Ventures'
};

/** From header for a business mailbox, e.g. "NorthStar Travel <t.info@northstars.my>". */
async function senderFor(env, ORDERS, business = 'group', kind = 'info') {
  const envOverride = env['EMAIL_FROM_' + business.toUpperCase()];
  if (envOverride) return envOverride;
  const kvOverride = await ORDERS.get('config:email_from_' + business);
  if (kvOverride) return kvOverride;
  if (business === 'group' && env.EMAIL_FROM) return env.EMAIL_FROM;
  return SENDER_NAMES[business] + ' <' + businessEmail(business, kind) + '>';
}

function roleLevel(role) {
  return ROLE_HIERARCHY[role] ?? 0;
}

// ---------- Business units ----------
// Staff belong to one business unit. Chat threads, calls and mailboxes are
// scoped to it; super admins (the two Supreme Leaders) can reach every unit.
const BUSINESS_UNITS = ['group', 'travel', 'medical', 'ecommerce', 'ventures'];

function normalizeBusiness(value, fallback = 'group') {
  const key = String(value || '')
    .trim()
    .toLowerCase();
  if (key === 'venture') return 'ventures';
  return BUSINESS_UNITS.includes(key) ? key : fallback;
}

// ---------- RBAC permissions ----------
// Roles provide defaults; per-user overrides in user_permissions grant or
// revoke one capability at a time. super_admin always has everything and
// cannot be restricted (the two Supreme Leaders stay equal).
const PERMISSION_KEYS = [
  'orders.view',
  'orders.update_status',
  'orders.resend_receipt',
  'orders.refund',
  'reports.view',
  'reports.run',
  'reports.settings',
  'reports.delete',
  'analytics.report',
  'stock.view',
  'stock.adjust',
  'stock.create',
  'stock.update',
  'stock.delete',
  'stock.history',
  'stock.alerts_manage',
  'products.view',
  'products.create',
  'products.update',
  'products.delete',
  'fulfillment.view',
  'fulfillment.manage',
  'discounts.view',
  'discounts.manage',
  'returns.view',
  'returns.manage',
  'reviews.moderate',
  'settings.manage',
  'users.view',
  'users.create',
  'users.update',
  'users.delete',
  'users.role',
  'users.permissions',
  'users.resend_otp',
  'sessions.view',
  'sessions.revoke',
  'security.ip_allowlist',
  'audit.view',
  'chat.use',
  'chat.create_direct',
  'chat.create_department',
  'chat.create_guidance',
  'chat.reply_inquiry',
  'chat.calls_manage',
  'profile.edit',
  'profile.photo_others'
];

const ADMIN_PERMISSIONS = [
  'orders.view',
  'orders.update_status',
  'orders.resend_receipt',
  'reports.view',
  'reports.run',
  'reports.settings',
  'analytics.report',
  'stock.view',
  'stock.adjust',
  'stock.create',
  'stock.update',
  'stock.history',
  'stock.alerts_manage',
  'products.view',
  'products.create',
  'products.update',
  'fulfillment.view',
  'fulfillment.manage',
  'discounts.view',
  'discounts.manage',
  'returns.view',
  'returns.manage',
  'reviews.moderate',
  'settings.manage',
  'audit.view',
  'chat.use',
  'chat.create_direct',
  'chat.create_department',
  'chat.reply_inquiry',
  'chat.calls_manage',
  'profile.edit'
];

const STAFF_PERMISSIONS = [
  'orders.view',
  'reports.view',
  'reports.run',
  'stock.view',
  'products.view',
  'fulfillment.view',
  'discounts.view',
  'returns.view',
  'chat.use',
  'chat.create_direct',
  'profile.edit'
];

const ROLE_PERMISSIONS = {
  super_admin: PERMISSION_KEYS,
  admin: ADMIN_PERMISSIONS,
  staff: STAFF_PERMISSIONS
};

/** Effective permissions: role defaults plus per-user allow/deny overrides. */
async function permissionsFor(DB, user) {
  if (user.role === 'super_admin') return PERMISSION_KEYS.slice();
  const effective = new Set(ROLE_PERMISSIONS[user.role] || []);
  try {
    const rows = await DB.prepare(
      'SELECT permission, allowed FROM user_permissions WHERE user_id = ?'
    )
      .bind(user.id)
      .all();
    for (const row of rows.results || []) {
      if (!PERMISSION_KEYS.includes(row.permission)) continue;
      if (row.allowed) effective.add(row.permission);
      else effective.delete(row.permission);
    }
  } catch {
    /* table not migrated yet – role defaults only */
  }
  return [...effective];
}

/** True when the user holds a permission (super_admin holds all of them). */
function can(user, permission) {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  return (user.permissions || []).includes(permission);
}

/**
 * Business-unit scoping for single records. Supreme Leaders and members of the
 * Group unit see every unit (this matches the orders list); everyone else is
 * limited to their own unit. A record with no unit is treated as shared.
 */
function canSeeBusiness(user, business) {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  const scope = user.business || 'group';
  if (scope === 'group') return true;
  return !business || business === scope;
}

/** The business unit an order belongs to (D1 row first, then the KV mirror). */
async function orderBusinessOf(env, ref, d1Order) {
  if (d1Order && d1Order.business) return d1Order.business;
  try {
    const raw = await env.ORDERS.get('order:' + ref);
    const record = raw ? JSON.parse(raw) : null;
    return (record && record.business) || '';
  } catch {
    return '';
  }
}

/**
 * Keep channel membership in step with a person's unit and role: guidance
 * channels are company-wide, department channels belong to one unit, and
 * Supreme Leaders join every channel.
 */
async function syncStaffChannels(DB, userId, business = 'group', role = 'staff') {
  try {
    if (role === 'super_admin') {
      await DB.prepare(
        'INSERT OR IGNORE INTO staff_thread_members (thread_id, user_id) SELECT id, ? FROM staff_threads'
      )
        .bind(userId)
        .run();
      return;
    }
    await DB.prepare(
      `INSERT OR IGNORE INTO staff_thread_members (thread_id, user_id)
       SELECT id, ? FROM staff_threads
       WHERE type = 'ceo_guidance' OR (type = 'department' AND business = ?)`
    )
      .bind(userId, business)
      .run();
  } catch {
    /* chat tables may not exist yet */
  }
}

const ADMIN_PATH_PREFIX = '/api/admin/';

// ---------- Helpers ----------

// Baseline headers for every JSON response. Sensitive endpoints opt into
// caching explicitly (public catalogue) with a matching Cache-Control header.
const JSON_BASE_HEADERS = {
  'Content-Type': 'application/json',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store'
};

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({}, JSON_BASE_HEADERS, headers)
  });
}

function clientIP(request) {
  const cf = request.headers.get('cf-connecting-ip');
  if (cf) return cf.trim();
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    // The last hop is the one appended by the closest proxy; earlier entries
    // are client-controlled and must not be trusted for rate limiting.
    const parts = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return 'unknown';
}

/** Profile photo URLs must be plain https links (never javascript:/data:). */
function validPhotoUrl(value) {
  try {
    return new URL(String(value)).protocol === 'https:';
  } catch {
    return false;
  }
}

// ---------- Admin IP allowlist (opt-in) ----------
// Entries: exact IPv4/IPv6, or IPv4 CIDR (e.g. 203.0.113.0/24). Empty = allow all.

function ipv4ToInt(ip) {
  const parts = String(ip).split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => parseInt(p, 10));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return ((nums[0] << 24) >>> 0) + (nums[1] << 16) + (nums[2] << 8) + nums[3];
}

function ipMatchesEntry(ip, entry) {
  const e = String(entry).trim();
  if (!e) return false;
  if (e === ip) return true;
  if (!e.includes('/')) return false;
  const [range, bitsRaw] = e.split('/');
  const bits = parseInt(bitsRaw, 10);
  if (!range || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const ipInt = ipv4ToInt(ip);
  const rangeInt = ipv4ToInt(range);
  if (ipInt === null || rangeInt === null) return false;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (rangeInt & mask);
}

function ipAllowed(ip, listRaw) {
  const entries = String(listRaw || '')
    .split(/[\s,]+/)
    .filter(Boolean);
  if (!entries.length) return true;
  return entries.some((e) => ipMatchesEntry(ip, e));
}

function cors(allowedOrigin) {
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, DELETE, PUT',
    'Access-Control-Allow-Headers': 'Content-Type, Stripe-Signature, Authorization',
    // Admin/customer sessions ride on HttpOnly cookies, so the allowlisted
    // origin must be allowed to send credentials.
    'Access-Control-Allow-Credentials': 'true',
    // The allowed origin is echoed from the request, so shared caches must
    // key on Origin to avoid serving one origin's CORS headers to another.
    Vary: 'Origin'
  };
}

// ---------- Admin session cookie ----------

const ADMIN_SESSION_COOKIE = 'ns_admin_session';

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of String(header).split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return '';
}

/**
 * Admin session token: the HttpOnly cookie is the primary transport (never
 * readable by page scripts). A Bearer header is still accepted for API
 * clients and tests.
 */
function adminTokenFromRequest(request) {
  const auth = request.headers.get('authorization') || '';
  const bearer = auth.replace(/^Bearer\s/i, '').trim();
  if (bearer) return bearer;
  return readCookie(request, ADMIN_SESSION_COOKIE);
}

function adminSessionCookie(token, maxAgeSeconds) {
  return (
    ADMIN_SESSION_COOKIE +
    '=' +
    token +
    '; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=' +
    maxAgeSeconds
  );
}

/** Browser origins allowed to call the API (comma-separated env, with defaults). */
function allowedOrigins(env) {
  const raw =
    typeof env.ALLOWED_ORIGIN !== 'undefined' && env.ALLOWED_ORIGIN
      ? env.ALLOWED_ORIGIN
      : 'https://alyafie.my,https://www.alyafie.my,https://medical.alyafie.my,https://ventures.alyafie.my,https://venture.alyafie.my,https://ecommerce.alyafie.my,https://northstars.my,https://travel.northstars.my';
  return String(raw)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/** Echo the request Origin when it is allowlisted; otherwise the primary origin. */
function corsOriginFor(request, origins) {
  const origin = request.headers.get('origin') || '';
  return origins.includes(origin) ? origin : origins[0] || 'https://alyafie.my';
}

// Hard cap for JSON/form request bodies (1 MiB). Multipart uploads use their
// own per-route size limits.
const MAX_REQUEST_BYTES = 1024 * 1024;

/**
 * fetch() with a hard timeout so a hung upstream (Stripe, Resend, Turnstile,
 * GraphQL…) cannot pin a Worker invocation until the platform kills it.
 */
function fetchT(url, init = {}, timeoutMs = 10000) {
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(timeoutMs)
      : undefined;
  return fetch(url, signal ? Object.assign({}, init, { signal }) : init);
}

async function readBody(request) {
  const ct = request.headers.get('content-type') || '';
  try {
    if (ct.includes('application/json')) {
      const raw = await request.text();
      if (raw.length > MAX_REQUEST_BYTES) return {};
      return raw ? JSON.parse(raw) : {};
    }
    if (ct.includes('form-urlencoded')) {
      const raw = await request.text();
      if (raw.length > MAX_REQUEST_BYTES) return {};
      const form = new URLSearchParams(raw);
      const obj = {};
      for (const [k, v] of form) obj[k] = v;
      return obj;
    }
  } catch {
    /* malformed or empty body – treat as empty so routes answer 400, not 500 */
  }
  return {};
}

// ---------- Rate limiting (per IP, per endpoint) ----------

const RATE_LIMITS = {
  '/api/admin/auth/request-otp': { max: 5, window: 300 },
  '/api/admin/auth/verify-otp': { max: 10, window: 300 },
  '/api/admin/auth/refresh': { max: 30, window: 60 },
  '/api/admin/orders/backfill': { max: 2, window: 300 },
  '/api/admin/analytics/report': { max: 5, window: 60 },
  '/api/admin/stock/adjust': { max: 20, window: 60 },
  '/api/admin/users': { max: 10, window: 60 },
  // Staff messaging / calls / customer email replies.
  '/api/admin/staff/threads': { max: 30, window: 60 },
  '/api/admin/staff/calls': { max: 60, window: 60 },
  '/api/admin/staff/call-rooms': { max: 60, window: 60 },
  '/api/admin/staff/inquiries/reply': { max: 10, window: 60 },
  // AI endpoints – protect the free Workers AI allowance.
  '/api/chin-chao': { max: 20, window: 60 },
  '/api/ai/itinerary': { max: 20, window: 60 },
  // Public write endpoints that burn KV / email / Stripe quota.
  '/api/lead': { max: 10, window: 60 },
  // Customer accounts – per-IP layer on top of the per-email login lockout.
  '/api/auth/login': { max: 20, window: 300 },
  '/api/auth/register': { max: 10, window: 300 },
  '/api/auth/recover': { max: 10, window: 300 },
  '/api/auth/forgot-password': { max: 5, window: 300 },
  '/api/auth/reset-password': { max: 10, window: 300 },
  '/api/profile': { max: 30, window: 60 },
  '/api/store/checkout': { max: 10, window: 60 },
  '/api/store/order': { max: 10, window: 60 },
  '/api/store/account': { max: 5, window: 300 },
  '/api/store/notify-me': { max: 5, window: 300 },
  '/api/store/newsletter': { max: 5, window: 300 },
  '/api/products': { max: 10, window: 60 },
  '/api/reviews': { max: 10, window: 300 },
  '/api/visit': { max: 30, window: 60 },
  '/api/track': { max: 60, window: 60 },
  '/api/collect': { max: 120, window: 60 },
  '/api/event': { max: 60, window: 60 }
};

async function checkRateLimit(DB, request) {
  const ip = clientIP(request);
  const url = new URL(request.url);
  const entry = Object.entries(RATE_LIMITS).find(([p]) => url.pathname.startsWith(p));
  if (!entry) return true;
  const [bucket, cfg] = entry;
  // Key on the configured prefix, not the raw path: otherwise a variable
  // segment (event name, order ref, slug) gives every request its own bucket
  // and the limit is trivially bypassed (and every miss writes a D1 row).
  const key = `rl:${ip}:${bucket}`;
  // Opportunistic cleanup so expired buckets cannot accumulate forever.
  if (Math.random() < 0.02) {
    try {
      await DB.prepare(
        "DELETE FROM rate_limits WHERE expires_at <= datetime('now', '-1 hour')"
      ).run();
    } catch {
      /* cleanup is optional */
    }
  }
  const row = await DB.prepare('SELECT quantity, expires_at FROM rate_limits WHERE id = ?')
    .bind(key)
    .first();
  const now = Date.now();
  if (row && new Date(row.expires_at) > now) {
    if (row.quantity >= cfg.max) return false;
    // Conditional increment – concurrent requests cannot exceed the limit.
    const upd = await DB.prepare(
      'UPDATE rate_limits SET quantity = quantity + 1 WHERE id = ? AND quantity < ?'
    )
      .bind(key, cfg.max)
      .run();
    if (upd.meta && upd.meta.changes === 0) return false;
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
CREATE TABLE IF NOT EXISTS login_attempts (
  user_id TEXT PRIMARY KEY,
  failures INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admin_kv (
  key TEXT PRIMARY KEY,
  value TEXT
);
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL COLLATE NOCASE,
  alias_email TEXT,
  name TEXT,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'staff')),
  business TEXT NOT NULL DEFAULT 'group',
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
CREATE TABLE IF NOT EXISTS backup_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS user_permissions (
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  permission TEXT NOT NULL,
  allowed INTEGER NOT NULL DEFAULT 1,
  updated_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, permission)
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
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_ms TEXT,
  description_ar TEXT,
  description_en TEXT,
  description_ms TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  free_shipping INTEGER NOT NULL DEFAULT 0,
  category TEXT,
  storefront TEXT NOT NULL DEFAULT 'northstar',
  sample INTEGER NOT NULL DEFAULT 0,
  origin_country TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  business TEXT NOT NULL DEFAULT 'ecommerce',
  weight_g INTEGER,
  tax_code TEXT,
  seo_title TEXT,
  seo_description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name_ar TEXT,
  name_en TEXT,
  sku TEXT NOT NULL UNIQUE,
  price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  compare_at_price_cents INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  stripe_price_id TEXT,
  stripe_payment_link TEXT,
  stock_item_id TEXT REFERENCES stock_items(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  storage_key TEXT,
  alt_ar TEXT,
  alt_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS webhook_events (
  event_id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'processed', 'failed', 'ignored')),
  error TEXT,
  processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  business TEXT NOT NULL DEFAULT 'ecommerce' CHECK (business IN ('travel', 'ecommerce', 'ventures', 'group')),
  channel TEXT NOT NULL DEFAULT 'web' CHECK (channel IN ('web', 'whatsapp', 'manual')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'fulfilled', 'cancelled', 'partially_refunded', 'refunded', 'mismatch')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'failed', 'partially_refunded', 'refunded')),
  fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled' CHECK (fulfillment_status IN ('unfulfilled', 'processing', 'shipped', 'delivered', 'returned')),
  currency TEXT NOT NULL DEFAULT 'myr',
  subtotal_cents INTEGER NOT NULL DEFAULT 0,
  shipping_cents INTEGER NOT NULL DEFAULT 0,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0,
  customer_email TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  shipping_name TEXT,
  shipping_phone TEXT,
  shipping_address_1 TEXT,
  shipping_address_2 TEXT,
  shipping_city TEXT,
  shipping_state TEXT,
  shipping_postcode TEXT,
  shipping_country TEXT DEFAULT 'MY',
  stripe_session_id TEXT UNIQUE,
  stripe_payment_intent TEXT,
  refund_id TEXT,
  refund_amount_cents INTEGER,
  stock_committed INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT,
  variant_id TEXT,
  stock_item_id TEXT,
  name_snapshot TEXT NOT NULL,
  sku_snapshot TEXT,
  unit_price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_cents INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  actor_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS shipments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  carrier TEXT NOT NULL,
  tracking_number TEXT,
  tracking_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'shipped', 'delivered', 'failed', 'returned')),
  shipped_at TEXT,
  delivered_at TEXT,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS stock_reservations (
  id TEXT PRIMARY KEY,
  stock_item_id TEXT NOT NULL REFERENCES stock_items(id) ON DELETE CASCADE,
  order_ref TEXT,
  stripe_session_id TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'committed', 'released', 'expired')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS discounts (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  kind TEXT NOT NULL CHECK (kind IN ('percent', 'fixed')),
  value INTEGER NOT NULL,
  min_subtotal_cents INTEGER NOT NULL DEFAULT 0,
  starts_at TEXT,
  ends_at TEXT,
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS returns (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id TEXT REFERENCES order_items(id) ON DELETE SET NULL,
  reason_code TEXT NOT NULL,
  reason TEXT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected', 'received', 'refunded')),
  refund_id TEXT,
  refund_amount_cents INTEGER,
  restocked INTEGER NOT NULL DEFAULT 0,
  requested_by_email TEXT,
  handled_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS product_reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
  customer_email TEXT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  body TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  moderated_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  moderated_at TEXT
);
CREATE TABLE IF NOT EXISTS account_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS stock_notifications (
  id TEXT PRIMARY KEY,
  variant_id TEXT NOT NULL,
  email TEXT NOT NULL,
  notified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (variant_id, email)
);
CREATE TABLE IF NOT EXISTS customer_flags (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  notes TEXT,
  blocked INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  locale TEXT,
  source TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  unsubscribed_at TEXT
);
-- ---------- Customer accounts (email + password, optional) ----------
-- Timestamps are Unix milliseconds (Date.now()).
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  recovery_code_hash TEXT NOT NULL,
  profile_json TEXT NOT NULL DEFAULT '{}',
  pw_change_day TEXT,
  pw_change_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  contact_email TEXT NOT NULL COLLATE NOCASE,
  package_slug TEXT,
  message TEXT,
  created_at INTEGER NOT NULL
);
-- Customer password-reset OTP codes (delivered via Brevo, Unix seconds).
CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_password_resets_email_created ON password_resets (email, created_at);
CREATE TABLE IF NOT EXISTS social_posts (
  id TEXT PRIMARY KEY,
  caption TEXT NOT NULL,
  url TEXT,
  media_url TEXT,
  platforms TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  scheduled_at TEXT NOT NULL,
  published_at TEXT,
  result TEXT,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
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
CREATE TABLE IF NOT EXISTS staff_threads (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('direct', 'department', 'ceo_guidance', 'customer_inquiry')),
  department TEXT,
  business TEXT,
  created_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_thread_members (
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  last_read_at TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (thread_id, user_id)
);
CREATE TABLE IF NOT EXISTS staff_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'system')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_calls (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  caller_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  callee_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('audio', 'video')),
  status TEXT NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'accepted', 'declined', 'ended')),
  offer TEXT,
  answer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_call_ice (
  id TEXT PRIMARY KEY,
  call_id TEXT NOT NULL REFERENCES staff_calls(id) ON DELETE CASCADE,
  side TEXT NOT NULL CHECK (side IN ('caller', 'callee')),
  candidate TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_call_rooms (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL REFERENCES staff_threads(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('audio', 'video')),
  started_by TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'ended')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_call_participants (
  room_id TEXT NOT NULL REFERENCES staff_call_rooms(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'joined' CHECK (status IN ('joined', 'left')),
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (room_id, user_id)
);
CREATE TABLE IF NOT EXISTS staff_call_peers (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES staff_call_rooms(id) ON DELETE CASCADE,
  from_user TEXT NOT NULL,
  to_user TEXT NOT NULL,
  offer TEXT,
  answer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (room_id, from_user, to_user)
);
CREATE TABLE IF NOT EXISTS staff_call_peer_ice (
  id TEXT PRIMARY KEY,
  peer_id TEXT NOT NULL REFERENCES staff_call_peers(id) ON DELETE CASCADE,
  from_user TEXT NOT NULL,
  candidate TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event TEXT NOT NULL,
  vid TEXT,
  sid TEXT,
  path TEXT,
  title TEXT,
  referrer TEXT,
  source TEXT,
  medium TEXT,
  campaign TEXT,
  term TEXT,
  content TEXT,
  country TEXT,
  city TEXT,
  device TEXT,
  browser TEXT,
  os TEXT,
  lang TEXT,
  value REAL,
  currency TEXT,
  item_id TEXT,
  item_name TEXT,
  category TEXT,
  params TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS analytics_sessions (
  sid TEXT PRIMARY KEY,
  vid TEXT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  landing_path TEXT,
  referrer TEXT,
  source TEXT,
  medium TEXT,
  campaign TEXT,
  term TEXT,
  content TEXT,
  country TEXT,
  city TEXT,
  device TEXT,
  browser TEXT,
  os TEXT,
  lang TEXT,
  pageviews INTEGER NOT NULL DEFAULT 0,
  engagement_ms INTEGER NOT NULL DEFAULT 0,
  scroll_max INTEGER NOT NULL DEFAULT 0,
  events INTEGER NOT NULL DEFAULT 0,
  converted INTEGER NOT NULL DEFAULT 0,
  revenue REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS analytics_conversions (
  transaction_id TEXT NOT NULL,
  item_id TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (transaction_id, item_id)
);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_event ON analytics_events(event, created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_sid ON analytics_events(sid);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started ON analytics_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_vid ON analytics_sessions(vid);
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_backup_codes_user ON backup_codes(user_id);
CREATE INDEX IF NOT EXISTS idx_user_permissions_user ON user_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_stock_items_type ON stock_items(type);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_item ON stock_adjustments(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_stock_adjustments_created ON stock_adjustments(created_at);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status, sort_order);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_variants_stock ON product_variants(stock_item_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status, fulfillment_status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON order_events(order_id, created_at);
CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_reservations_stock ON stock_reservations(stock_item_id, status);
CREATE INDEX IF NOT EXISTS idx_reservations_session ON stock_reservations(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_discounts_code ON discounts(code);
CREATE INDEX IF NOT EXISTS idx_returns_order ON returns(order_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id, status);
CREATE INDEX IF NOT EXISTS idx_account_tokens_hash ON account_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_stock_notifications_variant ON stock_notifications(variant_id, notified_at);
CREATE INDEX IF NOT EXISTS idx_social_posts_due ON social_posts(status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_staff_messages_thread ON staff_messages(thread_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_members_user ON staff_thread_members(user_id);
CREATE INDEX IF NOT EXISTS idx_staff_calls_thread ON staff_calls(thread_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_call_ice_call ON staff_call_ice(call_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_rooms_thread ON staff_call_rooms(thread_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_peers_room ON staff_call_peers(room_id, created_at);
CREATE INDEX IF NOT EXISTS idx_staff_peer_ice_peer ON staff_call_peer_ice(peer_id, created_at);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_inquiries_user ON inquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at);
CREATE TABLE IF NOT EXISTS content_overrides (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  selector TEXT NOT NULL,
  kind TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_content_overrides_scope ON content_overrides(scope);
CREATE TABLE IF NOT EXISTS travel_reviews (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('destination', 'city', 'hotel', 'attraction', 'restaurant', 'mall')),
  entity_id TEXT NOT NULL,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  moderated_by TEXT,
  moderated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_travel_reviews_entity ON travel_reviews(entity_type, entity_id, status);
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

  // Additive migrations for databases created before these columns existed –
  // CREATE TABLE IF NOT EXISTS does not alter an existing table.
  for (const migration of [
    "ALTER TABLE admin_users ADD COLUMN business TEXT NOT NULL DEFAULT 'group'",
    'ALTER TABLE staff_threads ADD COLUMN business TEXT',
    'ALTER TABLE staff_thread_members ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE orders ADD COLUMN discount_code TEXT',
    'ALTER TABLE orders ADD COLUMN consent_marketing INTEGER NOT NULL DEFAULT 0',
    "ALTER TABLE products ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'",
    'ALTER TABLE products ADD COLUMN free_shipping INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE products ADD COLUMN name_ms TEXT',
    'ALTER TABLE products ADD COLUMN description_ms TEXT',
    'ALTER TABLE product_images ADD COLUMN storage_key TEXT',
    "ALTER TABLE products ADD COLUMN storefront TEXT NOT NULL DEFAULT 'northstar'",
    'ALTER TABLE products ADD COLUMN sample INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE products ADD COLUMN origin_country TEXT'
  ]) {
    try {
      await DB.prepare(migration).run();
    } catch {
      /* column already exists */
    }
  }

  // Fill the Malay content of the seeded catalogue exactly once – the strings
  // are real Malay (not Arabic) and a later admin edit is never overwritten.
  try {
    const backfilled = await DB.prepare(
      "SELECT value FROM admin_kv WHERE key = 'migration:ms_backfill'"
    ).first();
    if (!backfilled) {
      await DB.prepare(
        `UPDATE products SET
           name_ms = COALESCE(NULLIF(name_ms, ''), 'Susu soya'),
           description_ms = COALESCE(NULLIF(description_ms, ''),
             'Susu soya segar 100% berasaskan tumbuhan, tanpa pengawet.')
         WHERE id = 'soya'`
      ).run();
      await DB.prepare(
        "INSERT OR REPLACE INTO admin_kv (key, value) VALUES ('migration:ms_backfill', '1')"
      ).run();
    }
  } catch {
    /* products/admin_kv table not migrated yet */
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
    // Match by id as well: a leader may have changed their own email, and
    // re-inserting the old one would violate the primary key on every request.
    const existing = await DB.prepare('SELECT id FROM admin_users WHERE email = ? OR id = ?')
      .bind(leader.email, leader.id)
      .first();
    if (!existing) {
      try {
        await DB.prepare(
          `INSERT INTO admin_users (id, email, alias_email, name, role, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`
        )
          .bind(leader.id, leader.email, leader.alias_email, leader.name, leader.role)
          .run();
      } catch {
        /* best effort – never break request handling on seeding */
      }
    }
  }

  // ---------- eCommerce catalogue seed ----------
  // D1 is the source of truth for the store; the website's storeProducts.ts is
  // only a build-time fallback snapshot. Seeded once (empty catalogue only) so
  // products or stock rows deleted in the admin panel are never resurrected.
  const catalogueCount = await DB.prepare('SELECT COUNT(*) AS c FROM products').first();
  if (catalogueCount && catalogueCount.c === 0) {
    // Opening count until the owner enters the real stock in /admin/stock.
    const STORE_SEED_STOCK = 100;
    const storeSeed = [
      {
        id: 'soya',
        slug: 'soya-milk',
        nameAr: 'حليب الصويا',
        nameEn: 'Soy milk',
        nameMs: 'Susu soya',
        descAr: 'حليب صويا طازج 100% نباتي، بدون مواد حافظة.',
        descEn: 'Fresh 100% plant-based soy milk, no preservatives.',
        descMs: 'Susu soya segar 100% berasaskan tumbuhan, tanpa bahan pengawet.',
        variants: [
          {
            id: 'soya-250',
            nameAr: '250 مل',
            nameEn: '250 ml',
            price: 300,
            link: 'https://buy.stripe.com/6oU4gBcv70RvfoAb6wcjS0K'
          },
          {
            id: 'soya-500',
            nameAr: '500 مل',
            nameEn: '500 ml',
            price: 600,
            link: 'https://buy.stripe.com/4gM00ldzbdEhfoA2A0cjS0L'
          },
          {
            id: 'soya-1000',
            nameAr: '1 لتر',
            nameEn: '1 litre',
            price: 1200,
            link: 'https://buy.stripe.com/6oU00l7aNbw94JW8YocjS0M'
          }
        ]
      }
    ];
    for (const p of storeSeed) {
      await DB.prepare(
        `INSERT OR IGNORE INTO products (id, slug, name_ar, name_en, name_ms, description_ar, description_en, description_ms, category, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'food', 'active')`
      )
        .bind(p.id, p.slug, p.nameAr, p.nameEn, p.nameMs, p.descAr, p.descEn, p.descMs)
        .run();
      for (let i = 0; i < p.variants.length; i++) {
        const v = p.variants[i];
        // The stock row is what the Stripe webhook decrements for a sale.
        await DB.prepare(
          `INSERT OR IGNORE INTO stock_items (id, name, type, quantity, low_stock_threshold)
           VALUES (?, ?, 'product', ?, 5)`
        )
          .bind(v.id, p.nameAr + ' – ' + v.nameAr, STORE_SEED_STOCK)
          .run();
        await DB.prepare(
          `INSERT OR IGNORE INTO product_variants
             (id, product_id, name_ar, name_en, sku, price_cents, stripe_payment_link, stock_item_id, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(v.id, p.id, v.nameAr, v.nameEn, v.id, v.price, v.link, v.id, i)
          .run();
      }
    }
  }

  // Demo catalogue for the grocery / restaurant / dropshipping storefronts.
  // Every demo item is sample = 1: it renders in the store but can never be
  // paid for (the checkout refuses it). Replace them with real products and
  // set config:mock_catalogue = 'off' to stop re-seeding.
  try {
    if ((await env.ORDERS.get('config:mock_catalogue')) !== 'off') {
      // [id, storefront, arabic name, english name, arabic description, price cents, origin]
      const mockCatalogue = [
        [
          'mock-olive-oil',
          'grocery',
          'زيت زيتون عربي',
          'Arab olive oil',
          'زيت زيتون بكر ممتاز مستورد',
          4500,
          'JO'
        ],
        [
          'mock-ghee',
          'grocery',
          'سمن بلدي',
          'Traditional ghee',
          'سمن عربي للتسالي والطبخ',
          2800,
          'SA'
        ],
        ['mock-spices', 'grocery', 'بهارات مشكلة', 'Mixed spices', 'خلطة بهارات عربية', 1800, 'AE'],
        [
          'mock-rose-water',
          'grocery',
          'ماء ورد ومسك',
          'Rose water & musk',
          'ماء ورد أصلي للحلويات',
          1500,
          'EG'
        ],
        [
          'mock-coffee-dates',
          'grocery',
          'قهوة عربية مع التمر',
          'Arab coffee with dates',
          'قهوة عربية محمصة مع تمر مختار',
          3200,
          'SA'
        ],
        [
          'mock-pomegranate',
          'grocery',
          'دبس رمان',
          'Pomegranate molasses',
          'دبس رمان طبيعي',
          2200,
          'SY'
        ],
        [
          'mock-rest-mandi',
          'restaurant',
          'مندي لحم',
          'Lamb mandi',
          'أرز مندي مع لحم طازج (حصة كبيرة)',
          3500,
          'MY'
        ],
        [
          'mock-rest-shawarma',
          'restaurant',
          'شاورما دجاج',
          'Chicken shawarma',
          'شاورما دجاج مع خبز طازج',
          1200,
          'MY'
        ],
        [
          'mock-rest-hummus',
          'restaurant',
          'حمص بالطحينة',
          'Hummus with tahini',
          'حمص كريمي مع زيت زيتون',
          1000,
          'MY'
        ],
        [
          'mock-drop-abaya',
          'dropship',
          'عباية مشغولة',
          'Embroidered abaya',
          'عباية نسائية مستوردة',
          18000,
          'AE'
        ],
        ['mock-drop-oud', 'dropship', 'بخور عود', 'Oud incense', 'بخور عود فاخر', 9500, 'SA'],
        [
          'mock-drop-bag',
          'dropship',
          'حقيبة جلدية',
          'Leather bag',
          'حقيبة يد جلدية مصنوعة يدويًا',
          22000,
          'MA'
        ]
      ];
      for (const [id, storefront, nameAr, nameEn, descAr, priceCents, origin] of mockCatalogue) {
        await DB.prepare(
          `INSERT OR IGNORE INTO products (id, slug, name_ar, name_en, description_ar, category, storefront, sample, origin_country, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, 'active')`
        )
          .bind(id, id, nameAr, nameEn, descAr, storefront, storefront, origin)
          .run();
        const variantId = id + '-1';
        await DB.prepare(
          `INSERT OR IGNORE INTO stock_items (id, name, type, quantity, low_stock_threshold)
           VALUES (?, ?, 'product', 0, 2)`
        )
          .bind(variantId, nameAr)
          .run();
        await DB.prepare(
          `INSERT OR IGNORE INTO product_variants
             (id, product_id, name_ar, name_en, sku, price_cents, stock_item_id)
           VALUES (?, ?, '', '', ?, ?, ?)`
        )
          .bind(variantId, id, variantId, priceCents, variantId)
          .run();
      }
    }
  } catch {
    /* demo catalogue is best effort */
  }

  // ---------- Arabian Heritage & Lifestyle Store ----------
  // Real, sellable products (sample = 0) sourced through the Arab importer, so
  // variants carry no stock row: they are made to order and always available.
  // Seeded once, then the admin panel owns the catalogue.
  try {
    if ((await env.ORDERS.get('config:heritage_seeded')) !== 'on') {
      for (const p of HERITAGE_SEED) {
        await DB.prepare(
          `INSERT OR IGNORE INTO products
             (id, slug, name_ar, name_en, name_ms, description_ar, description_en, description_ms,
              category, storefront, sample, tags, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'heritage', 'northstar', 0, ?, 'active')`
        )
          .bind(
            p.id,
            p.slug,
            p.nameAr,
            p.nameEn,
            p.nameEn,
            p.descAr,
            p.descEn,
            p.descEn,
            JSON.stringify([p.dept])
          )
          .run();
        const variantId = p.id + '-1';
        await DB.prepare(
          `INSERT OR IGNORE INTO product_variants
             (id, product_id, name_ar, name_en, sku, price_cents, stock_item_id)
           VALUES (?, ?, '', '', ?, ?, NULL)`
        )
          .bind(variantId, p.id, variantId, p.priceCents)
          .run();
        await DB.prepare(
          `INSERT OR IGNORE INTO product_images (id, product_id, url, alt_ar, alt_en, sort_order)
           VALUES (?, ?, ?, ?, ?, 0)`
        )
          .bind(p.id + '-img', p.id, '/ecommerce/heritage/' + p.image + '.webp', p.altAr, p.altEn)
          .run();
      }
      await env.ORDERS.put('config:heritage_seeded', 'on');
    }
  } catch {
    /* the heritage catalogue is best effort – never break request handling */
  }
}

// Run the idempotent schema setup at most once per isolate.
let schemaReady = false;
let schemaErrorLogged = false;
async function ensureSchemaOnce(env) {
  if (schemaReady) return;
  try {
    await ensureSchema(env);
    schemaReady = true;
  } catch (err) {
    // D1 may not be configured yet – retry on the next request, but make the
    // failure visible instead of silently returning 400s from D1 routes.
    if (!schemaErrorLogged) {
      schemaErrorLogged = true;
      console.error('[schema] ensureSchema failed:', String((err && err.message) || err));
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

/**
 * Digest for low-entropy secrets (login OTP, backup codes). A 6-digit code has
 * only 900 000 preimages, so a plain SHA-256 in the database is reversible.
 * When the optional AUTH_PEPPER secret is set the digest is keyed with it and
 * bounded to the user; without it the behaviour is unchanged (no migration).
 */
async function hashSecret(env, kind, scope, value) {
  const pepper = (env && env.AUTH_PEPPER) || '';
  return pepper
    ? sha256Hex(pepper + ':' + kind + ':' + scope + ':' + value)
    : sha256Hex(String(value));
}

/** Constant-time comparison for hex digests / signatures. */
function timingSafeEqualHex(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

/** Cryptographically random hex string of 32 bytes (session tokens). */
function randomTokenHex() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 16-byte random salt as hex. */
function randomSaltHex() {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return [...salt].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * PBKDF2-HMAC-SHA256 password hash: `salt_hex:hash_hex`, 16-byte salt,
 * 100000 iterations, 256-bit derived key.
 */
async function pbkdf2Hash(password, salt) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: PBKDF2_ITERATIONS,
      salt: new TextEncoder().encode(salt)
    },
    keyMaterial,
    256
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Hash a password: returns `salt_hex:hash_hex`. */
async function hashPassword(password) {
  const salt = randomSaltHex();
  const hash = await pbkdf2Hash(password, salt);
  return salt + ':' + hash;
}

/** Verify a plaintext password against a `salt_hex:hash_hex` store. */
async function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, hash] = parts;
  if (!salt || !hash) return false;
  const computed = await pbkdf2Hash(password, salt);
  return timingSafeEqualHex(computed, hash);
}

/** Cryptographically random 6-digit OTP (uniform via rejection sampling). */
function generateOtp() {
  const limit = Math.floor(4294967296 / 900000) * 900000;
  const buf = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return String(100000 + (value % 900000));
}

async function getSessionUser(DB, token) {
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await DB.prepare(
    `SELECT s.id, s.user_id, s.expires_at, u.id AS u_id, u.email, u.role, u.business, u.is_active
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND datetime(s.expires_at) > datetime('now')
       AND u.is_active = 1 AND s.id NOT LIKE 'otp_%'`
  )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  const user = {
    id: row.u_id,
    email: row.email,
    role: row.role,
    business: row.business || 'group',
    sessionId: row.id
  };
  user.permissions = await permissionsFor(DB, user);
  return user;
}

/** Consume a one-time backup code (2FA fallback when email OTP is unavailable). */
async function consumeBackupCode(env, userId, code) {
  const DB = env.ADMIN_DB;
  const normalized = String(code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!normalized) return false;
  const hash = await hashSecret(env, 'backup', userId, normalized);
  // Atomic consume – two concurrent logins cannot both use the same code.
  const upd = await DB.prepare(
    "UPDATE backup_codes SET used_at = datetime('now') WHERE user_id = ? AND code_hash = ? AND used_at IS NULL"
  )
    .bind(userId, hash)
    .run();
  return Boolean(upd.meta && upd.meta.changes > 0);
}

// ---------- Login lockout ----------

async function checkLockout(DB, userId) {
  const row = await DB.prepare('SELECT locked_until FROM login_attempts WHERE user_id = ?')
    .bind(userId)
    .first();
  if (row && row.locked_until && new Date(row.locked_until) > new Date()) return row.locked_until;
  return null;
}

async function recordOtpFailure(DB, userId) {
  // Single atomic statement: an expired lockout restarts the counter, and two
  // concurrent wrong codes can never both write the same value.
  await DB.prepare(
    `INSERT INTO login_attempts (user_id, failures, locked_until, updated_at)
     VALUES (?, 1, NULL, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       failures = CASE
         WHEN login_attempts.locked_until IS NOT NULL
              AND datetime(login_attempts.locked_until) <= datetime('now')
           THEN 1
         ELSE login_attempts.failures + 1
       END,
       locked_until = CASE
         WHEN (CASE
                 WHEN login_attempts.locked_until IS NOT NULL
                      AND datetime(login_attempts.locked_until) <= datetime('now')
                   THEN 1
                 ELSE login_attempts.failures + 1
               END) >= ?
           THEN datetime('now', ?)
         ELSE login_attempts.locked_until
       END,
       updated_at = datetime('now')`
  )
    .bind(userId, MAX_OTP_FAILURES, '+' + LOCKOUT_MINUTES + ' minutes')
    .run();
}

async function clearOtpFailures(DB, userId) {
  await DB.prepare('DELETE FROM login_attempts WHERE user_id = ?').bind(userId).run();
}

// ---------- Cloudflare Zero Trust Access ----------

// Cloudflare Access injects these headers on authenticated requests:
//   Cf-Access-Authenticated-User-Email
//   Cf-Access-Authenticated-User-Groups   (comma-separated)
//   Cf-Access-Authenticated-User-Organization
//   Cf-Access-Jwt-Assertion              (signed proof the request went through Access)
//
// SECURITY: headers alone are spoofable by anyone who reaches the Worker
// directly, so they are ONLY trusted when the signed JWT validates against
// the team's public keys. Without CF_ACCESS_TEAM_DOMAIN configured we ignore
// them entirely (fail closed) – OTP login still works.
const accessJwksCache = { keys: null, fetchedAt: 0 };

async function getAccessKeys(teamDomain) {
  if (accessJwksCache.keys && Date.now() - accessJwksCache.fetchedAt < 3600_000) {
    return accessJwksCache.keys;
  }
  const res = await fetchT('https://' + teamDomain + '/cdn-cgi/access/certs');
  if (!res.ok) throw new Error('access_jwks_unavailable');
  const data = await res.json();
  accessJwksCache.keys = data.keys || [];
  accessJwksCache.fetchedAt = Date.now();
  return accessJwksCache.keys;
}

function base64UrlToBytes(input) {
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Verify a Cf-Access-Jwt-Assertion (RS256) and return its payload, or null. */
async function verifyAccessJwt(jwt, teamDomain, aud) {
  const parts = String(jwt || '').split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = parts;
  try {
    const header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(headerB64)));
    // Only RS256 is accepted – never 'none' or a caller-chosen algorithm.
    if (header.alg !== 'RS256') return null;
    const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payloadB64)));
    // exp is mandatory: a token without it would never expire.
    if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now()) return null;
    if (typeof payload.nbf === 'number' && payload.nbf * 1000 > Date.now() + 60_000) return null;
    // Only accept JWTs issued by this team's Access instance for this app.
    if (teamDomain && payload.iss !== 'https://' + teamDomain) return null;
    const tokenAud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (aud && !tokenAud.includes(aud)) return null;
    const keys = await getAccessKeys(teamDomain);
    // An unknown kid is rejected instead of being verified against keys[0].
    const jwk = keys.find((k) => k.kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64UrlToBytes(signatureB64),
      new TextEncoder().encode(headerB64 + '.' + payloadB64)
    );
    return valid ? payload : null;
  } catch {
    return null;
  }
}

async function getAccessUser(request, env) {
  const teamDomain = env.CF_ACCESS_TEAM_DOMAIN || '';
  const aud = env.CF_ACCESS_AUD || '';
  // Fail closed: without both settings the Cf-Access headers are ignored.
  if (!teamDomain || !aud) return null;
  const jwt = request.headers.get('cf-access-jwt-assertion') || '';
  const payload = await verifyAccessJwt(jwt, teamDomain, aud);
  const email = String(payload?.email || '')
    .toLowerCase()
    .trim();
  if (!email) return null;
  // Map the Access identity onto a real admin user so the role comes from
  // our own RBAC table (never from attacker-controllable request headers).
  const row = await env.ADMIN_DB.prepare(
    'SELECT id, email, role, business FROM admin_users WHERE email = ? AND is_active = 1'
  )
    .bind(email)
    .first();
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    business: row.business || 'group',
    source: 'cloudflare_access'
  };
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
            <div style="color:#ffffff;font-size:20px;font-weight:800;letter-spacing:0.5px;">Alyafie Group</div>
            <div style="color:#f2c14e;font-size:12px;margin-top:6px;">Admin Portal</div>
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
            Alyafie Group &ndash; Management Team<br>alyafie.my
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
  const from = env.EMAIL_FROM || 'Alyafie Group <' + GROUP_EMAIL + '>';
  if (!apiKey) return { sent: false, reason: 'email_not_configured' };
  const subject =
    purpose === 'login' ? 'رمز تسجيل الدخول المؤقت – مجموعة اليافعي' : 'رمز التحقق – مجموعة اليافعي';
  const text =
    'رمز التحقق الخاص بك هو: ' +
    otp +
    '\n' +
    'ينتهي الصلاحية خلال ' +
    OTP_TTL_MINUTES +
    ' دقائق.\n' +
    'إذا لم تطلب هذا الرمز، يُرجى تجاهل هذه الرسالة.\n\n' +
    'Alyafie Group – فريق الإدارة';
  try {
    const res = await fetchT('https://api.resend.com/emails', {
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

/* ---------- First-party product analytics (GA4-style events in D1) ---------- */

const ANALYTICS_BATCH_MAX = 20;
// Events that mark a session as converted (used for conversion rate + revenue).
const ANALYTICS_CONVERSION_EVENTS = ['purchase', 'generate_lead', 'sign_up'];
// Map first-party events onto the legacy daily-funnel KV counters so the
// existing Daily Reports page keeps receiving its numbers.
const ANALYTICS_LEGACY_KEYS = {
  page_view: 'visit',
  package_click: 'package_click',
  wizard_start: 'wizard_start',
  pay_click: 'pay_click',
  order_whatsapp: 'order_whatsapp',
  begin_checkout: 'store_checkout',
  store_checkout: 'store_checkout',
  product_view: 'product_view',
  generate_lead: 'quote_request'
};

function isBotUA(ua) {
  return /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|preview|monitor|curl|wget|lighthouse/i.test(
    String(ua || '')
  );
}

function parseUserAgent(ua) {
  const s = String(ua || '');
  const device = /iPad|Tablet|PlayBook|Silk/i.test(s)
    ? 'tablet'
    : /Mobi|Android|iPhone|iPod/i.test(s)
      ? 'mobile'
      : 'desktop';
  let browser = 'Other';
  if (/Edg\//.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(s)) browser = 'Opera';
  else if (/SamsungBrowser/.test(s)) browser = 'Samsung Internet';
  else if (/Firefox\//.test(s)) browser = 'Firefox';
  else if (/Chrome\//.test(s)) browser = 'Chrome';
  else if (/Safari\//.test(s)) browser = 'Safari';
  let os = 'Other';
  if (/Windows/.test(s)) os = 'Windows';
  else if (/Android/.test(s)) os = 'Android';
  else if (/iPhone|iPad|iPod/.test(s)) os = 'iOS';
  else if (/Mac OS X/.test(s)) os = 'macOS';
  else if (/Linux/.test(s)) os = 'Linux';
  return { device, browser, os };
}

function analyticsText(value, max) {
  return (
    String(value == null ? '' : value)
      // eslint-disable-next-line no-control-regex -- strip control characters from analytics fields
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, max)
  );
}

function analyticsNumber(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(Math.max(n, min), max);
}

function sanitizeAnalyticsEvent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const event = String(raw.event || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (!/^[a-z][a-z0-9_]{1,39}$/.test(event)) return null;
  const clean = (id, max) =>
    String(id == null ? '' : id)
      .replace(/[^A-Za-z0-9._:-]/g, '')
      .slice(0, max);
  const path = analyticsText(raw.path, 200);
  let referrer = analyticsText(raw.referrer, 300);
  try {
    if (referrer) {
      const u = new URL(referrer);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') referrer = '';
      else referrer = (u.origin + u.pathname).slice(0, 200);
    }
  } catch {
    referrer = '';
  }
  let params = '';
  if (raw.params && typeof raw.params === 'object' && !Array.isArray(raw.params)) {
    try {
      const cleanParams = {};
      for (const [k, v] of Object.entries(raw.params).slice(0, 20)) {
        const key = String(k)
          .replace(/[^A-Za-z0-9_]/g, '')
          .slice(0, 30);
        if (!key) continue;
        cleanParams[key] =
          typeof v === 'number' ? v : typeof v === 'boolean' ? v : analyticsText(v, 120);
      }
      params = JSON.stringify(cleanParams).slice(0, 1000);
    } catch {
      params = '';
    }
  }
  return {
    event,
    vid: clean(raw.vid, 64),
    sid: clean(raw.sid, 64),
    path: path.startsWith('/') ? path : '',
    title: analyticsText(raw.title, 160),
    referrer,
    source: analyticsText(raw.source || raw.utm_source, 80),
    medium: analyticsText(raw.medium || raw.utm_medium, 80),
    campaign: analyticsText(raw.campaign || raw.utm_campaign, 100),
    term: analyticsText(raw.term || raw.utm_term, 80),
    content: analyticsText(raw.content || raw.utm_content, 80),
    lang: analyticsText(raw.lang, 10),
    value: analyticsNumber(raw.value, -1e9, 1e9),
    currency: /^[A-Za-z]{3}$/.test(String(raw.currency || ''))
      ? String(raw.currency).toUpperCase()
      : '',
    item_id: analyticsText(raw.item_id, 80),
    item_name: analyticsText(raw.item_name, 140),
    category: analyticsText(raw.category, 60),
    transaction_id: analyticsText(
      (raw.params && raw.params.transaction_id) || raw.transaction_id,
      40
    ),
    engagement_ms: analyticsNumber(raw.engagement_ms, 0, 3600000) || 0,
    percent: analyticsNumber(raw.percent, 0, 100),
    params
  };
}

/**
 * Purchase events are the only ones that carry money, so they are never
 * trusted from the client: the order must exist in D1 with payment_status
 * 'paid', the claimed value is clamped to the server-known order total, and
 * each (order, item) pair attributes revenue/conversions exactly once –
 * re-opening the order page in a later session must not re-count it.
 */
async function verifyPurchaseEvent(env, e) {
  const DB = env.ADMIN_DB;
  if (!e.transaction_id) return { value: null, attribute: false };
  try {
    const order = await DB.prepare('SELECT total_cents, payment_status FROM orders WHERE ref = ?')
      .bind(e.transaction_id)
      .first();
    if (!order || order.payment_status !== 'paid') return { value: null, attribute: false };
    const total = Number(order.total_cents) / 100;
    const claimed = e.value == null ? total : e.value;
    const value = Math.max(0, Math.min(claimed, total));
    const inserted = await DB.prepare(
      'INSERT OR IGNORE INTO analytics_conversions (transaction_id, item_id) VALUES (?, ?)'
    )
      .bind(e.transaction_id, e.item_id || '')
      .run();
    const isNew = !inserted || !inserted.meta || Number(inserted.meta.changes) > 0;
    return { value: isNew ? value : null, attribute: isNew };
  } catch {
    // Verification failed (order lookup unavailable) – never fall back to
    // trusting a client-claimed purchase amount.
    return { value: null, attribute: false };
  }
}

/** Store validated analytics events + upsert their session. Returns count stored. */
async function collectAnalyticsEvents(env, request, rawEvents) {
  const DB = env.ADMIN_DB;
  if (!DB) return { stored: 0 };
  const ua = request.headers.get('user-agent') || '';
  if (isBotUA(ua)) return { stored: 0 };
  const uaInfo = parseUserAgent(ua);
  const cf = request.cf || {};
  const country = /^[A-Za-z]{2}$/.test(String(cf.country || ''))
    ? String(cf.country).toUpperCase()
    : '';
  const city = typeof cf.city === 'string' ? cf.city.slice(0, 60) : '';
  const day = malaysiaDate();
  const legacyCounts = {};
  let stored = 0;

  for (const raw of rawEvents.slice(0, ANALYTICS_BATCH_MAX)) {
    const e = sanitizeAnalyticsEvent(raw);
    if (!e) continue;

    // Conversions/revenue are only attributed to verified, first-time events.
    let attributeConversion = ANALYTICS_CONVERSION_EVENTS.includes(e.event);
    if (e.event === 'purchase') {
      const verified = await verifyPurchaseEvent(env, e);
      e.value = verified.value;
      attributeConversion = verified.attribute;
    }

    try {
      await DB.prepare(
        `INSERT INTO analytics_events
          (event, vid, sid, path, title, referrer, source, medium, campaign, term, content,
           country, city, device, browser, os, lang, value, currency, item_id, item_name,
           category, params)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          e.event,
          e.vid,
          e.sid,
          e.path,
          e.title,
          e.referrer,
          e.source,
          e.medium,
          e.campaign,
          e.term,
          e.content,
          country,
          city,
          uaInfo.device,
          uaInfo.browser,
          uaInfo.os,
          e.lang,
          e.value,
          e.currency,
          e.item_id,
          e.item_name,
          e.category,
          e.params
        )
        .run();
    } catch {
      continue;
    }
    stored++;

    if (e.sid) {
      const isPage = e.event === 'page_view' ? 1 : 0;
      const eng = e.event === 'engagement' ? e.engagement_ms : 0;
      const scroll = e.event === 'scroll' ? e.percent || 0 : 0;
      const conv = attributeConversion ? 1 : 0;
      const rev = e.event === 'purchase' && e.value != null ? Math.max(0, e.value) : 0;
      try {
        await DB.prepare(
          `INSERT INTO analytics_sessions
            (sid, vid, started_at, last_seen_at, landing_path, referrer, source, medium,
             campaign, term, content, country, city, device, browser, os, lang,
             pageviews, engagement_ms, scroll_max, events, converted, revenue)
           VALUES (?, ?, datetime('now'), datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
           ON CONFLICT(sid) DO UPDATE SET
             last_seen_at = datetime('now'),
             pageviews = pageviews + ?,
             engagement_ms = engagement_ms + ?,
             scroll_max = MAX(scroll_max, ?),
             events = events + 1,
             converted = CASE WHEN ? = 1 THEN 1 ELSE converted END,
             revenue = revenue + ?`
        )
          .bind(
            e.sid,
            e.vid,
            e.path,
            e.referrer,
            e.source,
            e.medium,
            e.campaign,
            e.term,
            e.content,
            country,
            city,
            uaInfo.device,
            uaInfo.browser,
            uaInfo.os,
            e.lang,
            isPage,
            eng,
            scroll,
            conv,
            rev,
            isPage,
            eng,
            scroll,
            conv,
            rev
          )
          .run();
      } catch {
        /* session upsert is best effort; the event itself is stored */
      }
    }

    const legacy = ANALYTICS_LEGACY_KEYS[e.event];
    if (legacy) legacyCounts[legacy] = (legacyCounts[legacy] || 0) + 1;
  }

  for (const [name, count] of Object.entries(legacyCounts)) {
    try {
      const key = 'd:' + day + ':e:' + name;
      const cur = parseInt((await env.ORDERS.get(key)) || '0', 10);
      await env.ORDERS.put(key, String(cur + count));
      if (name === 'product_view' || name === 'store_checkout') {
        const statKey = 'stat:' + name;
        const cur2 = parseInt((await env.ORDERS.get(statKey)) || '0', 10);
        await env.ORDERS.put(statKey, String(cur2 + count));
      }
    } catch {
      /* legacy counters are optional */
    }
  }
  return { stored };
}

/** Aggregate first-party analytics for the admin dashboard. */
async function buildAnalyticsOverview(env, days) {
  const DB = env.ADMIN_DB;
  const span = '-' + Math.max(days - 1, 0) + ' days';
  const rows = async (sql, ...args) => {
    try {
      const stmt = DB.prepare(sql);
      const res = args.length ? await stmt.bind(...args).all() : await stmt.all();
      return (res && res.results) || [];
    } catch {
      return [];
    }
  };
  const first = async (sql, ...args) => {
    try {
      const stmt = DB.prepare(sql);
      const res = args.length ? await stmt.bind(...args).first() : await stmt.first();
      return res || {};
    } catch {
      return {};
    }
  };
  const num = (v) => Number(v) || 0;

  const [
    totalsRow,
    eventTotalsRow,
    seriesSessionRows,
    seriesEventRows,
    topPages,
    referrers,
    sources,
    devices,
    countries,
    eventRows,
    productRows,
    funnelRows,
    hourlyRows,
    realtimeRows,
    realtimeActive
  ] = await Promise.all([
    first(
      `SELECT COUNT(*) AS sessions, COUNT(DISTINCT vid) AS users,
                COALESCE(SUM(engagement_ms), 0) AS engagement_ms,
                COALESCE(SUM(CASE WHEN converted = 1 THEN 1 ELSE 0 END), 0) AS conversions,
                COALESCE(SUM(revenue), 0) AS revenue,
                COALESCE(SUM(CASE WHEN pageviews <= 1 AND engagement_ms < 10000 THEN 1 ELSE 0 END), 0) AS bounces,
                COALESCE(SUM(CASE WHEN pageviews > 0 THEN 1 ELSE 0 END), 0) AS pageSessions
         FROM analytics_sessions WHERE started_at >= datetime('now', ?)`,
      span
    ),
    first(
      `SELECT COUNT(*) AS events,
                COALESCE(SUM(CASE WHEN event = 'page_view' THEN 1 ELSE 0 END), 0) AS pageviews
         FROM analytics_events WHERE created_at >= datetime('now', ?)`,
      span
    ),
    rows(
      `SELECT date(started_at, '+8 hours') AS date, COUNT(*) AS sessions,
                COUNT(DISTINCT vid) AS users,
                COALESCE(SUM(engagement_ms), 0) AS engagement_ms,
                COALESCE(SUM(CASE WHEN converted = 1 THEN 1 ELSE 0 END), 0) AS conversions,
                COALESCE(SUM(revenue), 0) AS revenue
         FROM analytics_sessions WHERE started_at >= datetime('now', ?)
         GROUP BY date(started_at, '+8 hours') ORDER BY date`,
      span
    ),
    rows(
      `SELECT date(created_at, '+8 hours') AS date, COUNT(*) AS events,
                COALESCE(SUM(CASE WHEN event = 'page_view' THEN 1 ELSE 0 END), 0) AS pageviews
         FROM analytics_events WHERE created_at >= datetime('now', ?)
         GROUP BY date(created_at, '+8 hours') ORDER BY date`,
      span
    ),
    rows(
      `SELECT path, COUNT(*) AS pageviews, COUNT(DISTINCT sid) AS sessions,
                COUNT(DISTINCT vid) AS users
         FROM analytics_events
         WHERE event = 'page_view' AND created_at >= datetime('now', ?) AND path <> ''
         GROUP BY path ORDER BY pageviews DESC LIMIT 15`,
      span
    ),
    rows(
      `SELECT COALESCE(NULLIF(referrer, ''), 'direct') AS referrer, COUNT(*) AS sessions
         FROM analytics_sessions WHERE started_at >= datetime('now', ?)
         GROUP BY COALESCE(NULLIF(referrer, ''), 'direct') ORDER BY sessions DESC LIMIT 12`,
      span
    ),
    rows(
      `SELECT COALESCE(NULLIF(source, ''), 'direct') AS source,
                COALESCE(NULLIF(medium, ''), 'none') AS medium,
                COUNT(*) AS sessions,
                COALESCE(SUM(CASE WHEN converted = 1 THEN 1 ELSE 0 END), 0) AS conversions,
                COALESCE(SUM(revenue), 0) AS revenue
         FROM analytics_sessions WHERE started_at >= datetime('now', ?)
         GROUP BY 1, 2 ORDER BY sessions DESC LIMIT 12`,
      span
    ),
    rows(
      `SELECT COALESCE(NULLIF(device, ''), 'unknown') AS device, COUNT(*) AS sessions,
                COALESCE(SUM(CASE WHEN converted = 1 THEN 1 ELSE 0 END), 0) AS conversions
         FROM analytics_sessions WHERE started_at >= datetime('now', ?)
         GROUP BY 1 ORDER BY sessions DESC`,
      span
    ),
    rows(
      `SELECT COALESCE(NULLIF(country, ''), 'XX') AS country, COUNT(*) AS sessions,
                COUNT(DISTINCT vid) AS users,
                COALESCE(SUM(CASE WHEN converted = 1 THEN 1 ELSE 0 END), 0) AS conversions
         FROM analytics_sessions WHERE started_at >= datetime('now', ?)
         GROUP BY 1 ORDER BY sessions DESC LIMIT 12`,
      span
    ),
    rows(
      `SELECT event, COUNT(*) AS count, COUNT(DISTINCT sid) AS sessions
         FROM analytics_events WHERE created_at >= datetime('now', ?)
         GROUP BY event ORDER BY count DESC LIMIT 25`,
      span
    ),
    rows(
      `SELECT item_id,
                COALESCE(MAX(item_name), '') AS item_name,
                COALESCE(SUM(CASE WHEN event = 'view_item' THEN 1 ELSE 0 END), 0) AS views,
                COALESCE(SUM(CASE WHEN event = 'add_to_cart' THEN 1 ELSE 0 END), 0) AS add_to_carts,
                COALESCE(SUM(CASE WHEN event = 'purchase' THEN 1 ELSE 0 END), 0) AS purchases,
                COALESCE(SUM(CASE WHEN event = 'purchase' THEN value ELSE 0 END), 0) AS revenue
         FROM analytics_events
         WHERE created_at >= datetime('now', ?) AND item_id IS NOT NULL AND item_id <> ''
         GROUP BY item_id ORDER BY add_to_carts DESC, views DESC LIMIT 12`,
      span
    ),
    rows(
      `SELECT event, COUNT(DISTINCT sid) AS sessions
         FROM analytics_events
         WHERE created_at >= datetime('now', ?)
           AND event IN ('page_view','view_item','add_to_cart','begin_checkout','purchase','generate_lead','whatsapp_click','package_click','wizard_start','pay_click')
         GROUP BY event`,
      span
    ),
    rows(
      `SELECT CAST(strftime('%H', started_at, '+8 hours') AS INTEGER) AS hour,
                COUNT(*) AS sessions
         FROM analytics_sessions WHERE started_at >= datetime('now', ?)
         GROUP BY 1 ORDER BY hour`,
      span
    ),
    rows(
      `SELECT COALESCE(NULLIF(path, ''), '/') AS path, COUNT(*) AS views,
                COUNT(DISTINCT sid) AS sessions
         FROM analytics_events
         WHERE event = 'page_view' AND created_at >= datetime('now', '-30 minutes')
         GROUP BY 1 ORDER BY views DESC LIMIT 10`
    ),
    first(
      `SELECT COUNT(DISTINCT sid) AS active FROM analytics_events
         WHERE created_at >= datetime('now', '-30 minutes')`
    )
  ]);

  // Build a continuous MYT day series.
  const byDate = {};
  const ensure = (date) => {
    if (!byDate[date]) {
      byDate[date] = {
        date,
        sessions: 0,
        users: 0,
        pageviews: 0,
        events: 0,
        conversions: 0,
        revenue: 0,
        engagement_ms: 0
      };
    }
    return byDate[date];
  };
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    ensure(malaysiaDate(new Date(today.getTime() - i * 86400000)));
  }
  for (const r of seriesSessionRows) {
    const d = ensure(String(r.date || ''));
    d.sessions = num(r.sessions);
    d.users = num(r.users);
    d.conversions = num(r.conversions);
    d.revenue = num(r.revenue);
    d.engagement_ms = num(r.engagement_ms);
  }
  for (const r of seriesEventRows) {
    const d = ensure(String(r.date || ''));
    d.pageviews = num(r.pageviews);
    d.events = num(r.events);
  }
  const series = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));

  const sessions = num(totalsRow.sessions);
  const conversions = num(totalsRow.conversions);
  const pageSessions = num(totalsRow.pageSessions) || sessions;
  const funnelMap = {};
  for (const r of funnelRows) funnelMap[r.event] = num(r.sessions);
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, sessions: 0 }));
  for (const r of hourlyRows) {
    const h = num(r.hour);
    if (hourly[h]) hourly[h].sessions = num(r.sessions);
  }

  return {
    days,
    totals: {
      sessions,
      users: num(totalsRow.users),
      pageviews: num(eventTotalsRow.pageviews),
      events: num(eventTotalsRow.events),
      avgEngagementSec: sessions
        ? Math.round(num(totalsRow.engagement_ms) / sessions / 100) / 10
        : 0,
      bounceRate: pageSessions
        ? Math.round((num(totalsRow.bounces) / pageSessions) * 1000) / 10
        : 0,
      conversions,
      conversionRate: sessions ? Math.round((conversions / sessions) * 1000) / 10 : 0,
      revenue: Math.round(num(totalsRow.revenue) * 100) / 100
    },
    series: series.map((d) => ({
      date: d.date,
      sessions: d.sessions,
      users: d.users,
      pageviews: d.pageviews,
      events: d.events,
      conversions: d.conversions,
      revenue: Math.round(d.revenue * 100) / 100
    })),
    topPages: topPages.map((r) => ({
      path: r.path,
      pageviews: num(r.pageviews),
      sessions: num(r.sessions),
      users: num(r.users)
    })),
    referrers: referrers.map((r) => ({ referrer: r.referrer, sessions: num(r.sessions) })),
    sources: sources.map((r) => ({
      source: r.source,
      medium: r.medium,
      sessions: num(r.sessions),
      conversions: num(r.conversions),
      revenue: Math.round(num(r.revenue) * 100) / 100
    })),
    devices: devices.map((r) => ({
      device: r.device,
      sessions: num(r.sessions),
      conversions: num(r.conversions)
    })),
    countries: countries.map((r) => ({
      country: r.country,
      sessions: num(r.sessions),
      users: num(r.users),
      conversions: num(r.conversions)
    })),
    events: eventRows.map((r) => ({
      event: r.event,
      count: num(r.count),
      sessions: num(r.sessions)
    })),
    products: productRows.map((r) => ({
      item_id: r.item_id,
      item_name: r.item_name,
      views: num(r.views),
      add_to_carts: num(r.add_to_carts),
      purchases: num(r.purchases),
      revenue: Math.round(num(r.revenue) * 100) / 100
    })),
    funnel: {
      pageView: funnelMap.page_view || 0,
      viewItem: funnelMap.view_item || 0,
      addToCart: funnelMap.add_to_cart || 0,
      beginCheckout: funnelMap.begin_checkout || 0,
      purchase: funnelMap.purchase || 0,
      generateLead: funnelMap.generate_lead || 0,
      whatsappClick: funnelMap.whatsapp_click || 0
    },
    hourly,
    realtime: {
      active: num(realtimeActive.active),
      pages: realtimeRows.map((r) => ({
        path: r.path,
        views: num(r.views),
        sessions: num(r.sessions)
      }))
    }
  };
}

/**
 * KV list() returns at most 1000 keys per call – page through the cursor so
 * admin lists never silently truncate as data grows.
 */
async function listAll(kv, prefix) {
  const keys = [];
  let cursor;
  for (;;) {
    const page = await kv.list(cursor ? { prefix, cursor } : { prefix });
    keys.push(...page.keys);
    if (page.list_complete || !page.cursor) break;
    cursor = page.cursor;
  }
  return { keys };
}

function publicOrder(raw, corsHeaders) {
  const r = JSON.parse(raw);
  const status = r.status || 'paid';
  // Only these statuses mean the payment is safely recorded. A webhook whose
  // amount did not match the catalogue ('mismatch') is never reported as paid.
  const paid = status === 'paid' || status === 'fulfilled';
  return json(
    { paid, ref: r.ref, amount: r.amount, currency: r.currency, status },
    200,
    corsHeaders
  );
}

/** Store availability of a variant from its linked stock row. */
function availabilityOf(quantity, reserved, threshold) {
  if (quantity === null || quantity === undefined) return 'untracked';
  const available = Number(quantity) - Number(reserved || 0);
  if (available <= 0) return 'out_of_stock';
  if (available <= Number(threshold ?? 5)) return 'low_stock';
  return 'in_stock';
}

/** Rating summary for one product (approved reviews only). */
function reviewSummary(productId, reviews) {
  const list = (reviews || []).filter((r) => r.product_id === productId && r.status === 'approved');
  const count = list.length;
  const average = count
    ? Math.round((list.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count) * 10) / 10
    : null;
  return {
    ratingAverage: average,
    ratingCount: count,
    reviews: list.slice(0, 5).map((r) => ({
      rating: r.rating,
      title: r.title || '',
      body: r.body || '',
      at: r.created_at
    }))
  };
}

/** Tags are stored as a JSON array in one column. */
function parseTags(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.filter((tag) => typeof tag === 'string') : [];
  } catch {
    return [];
  }
}

/** Normalise an incoming tag list: lowercase slugs, unique, max 10. */
function normalizeTags(value) {
  const list = Array.isArray(value) ? value : String(value || '').split(',');
  const tags = [
    ...new Set(
      list
        .map((tag) =>
          String(tag)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '')
        )
        .filter(Boolean)
    )
  ];
  return tags.slice(0, 10);
}

/** Group product/variant/image rows into the store payload used by the API. */
function productPayload(products, variants, images, reviews) {
  const imagesByProduct = {};
  for (const img of images || []) {
    (imagesByProduct[img.product_id] = imagesByProduct[img.product_id] || []).push({
      id: img.id,
      url: img.url,
      altAr: img.alt_ar || '',
      altEn: img.alt_en || ''
    });
  }
  return (products || []).map((p) => ({
    id: p.id,
    slug: p.slug,
    nameAr: p.name_ar,
    nameEn: p.name_en,
    nameMs: p.name_ms || '',
    descriptionAr: p.description_ar || '',
    descriptionEn: p.description_en || '',
    descriptionMs: p.description_ms || '',
    tags: parseTags(p.tags),
    freeShipping: Boolean(p.free_shipping),
    storefront: p.storefront || 'northstar',
    sample: Boolean(p.sample),
    originCountry: p.origin_country || '',
    category: p.category || '',
    status: p.status,
    sortOrder: p.sort_order ?? 0,
    images: imagesByProduct[p.id] || [],
    createdAt: p.created_at || '',
    ...reviewSummary(p.id, reviews),
    variants: (variants || [])
      .filter((v) => v.product_id === p.id)
      .map((v) => ({
        id: v.id,
        nameAr: v.name_ar || '',
        nameEn: v.name_en || '',
        sku: v.sku,
        priceCents: v.price_cents,
        priceMyr: Number(v.price_cents || 0) / 100,
        compareAtPriceCents: v.compare_at_price_cents ?? null,
        link: v.stripe_payment_link || '',
        stockItemId: v.stock_item_id || null,
        stockName: v.stock_name || null,
        stockQuantity: v.stock_quantity ?? null,
        availability: availabilityOf(v.stock_quantity, v.stock_reserved, v.stock_threshold),
        available:
          v.stock_quantity === null || v.stock_quantity === undefined
            ? null
            : Math.max(0, Number(v.stock_quantity) - Number(v.stock_reserved || 0)),
        status: v.status
      }))
  }));
}

// ---------- Store orders (Phase 2) ----------

/** Shipping configuration (cents, MYR). Overridable from KV config:store_shipping. */
const STORE_SHIPPING_DEFAULTS = { my: 1000, intl: 3000, freeOver: 15000 };

async function storeShippingConfig(ORDERS) {
  try {
    const raw = await ORDERS.get('config:store_shipping');
    if (!raw) return STORE_SHIPPING_DEFAULTS;
    const parsed = JSON.parse(raw);
    const num = (value, fallback) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
    return {
      my: num(parsed.my, STORE_SHIPPING_DEFAULTS.my),
      intl: num(parsed.intl, STORE_SHIPPING_DEFAULTS.intl),
      freeOver: num(parsed.freeOver, STORE_SHIPPING_DEFAULTS.freeOver)
    };
  } catch {
    return STORE_SHIPPING_DEFAULTS;
  }
}

/** Release holds whose expiry passed. Returns how many were released. */
async function releaseExpiredReservations(DB) {
  let released = 0;
  try {
    const rows = await DB.prepare(
      "SELECT id, stock_item_id, quantity FROM stock_reservations WHERE status = 'held' AND datetime(expires_at) <= datetime('now') LIMIT 50"
    ).all();
    for (const row of rows.results || []) {
      const claim = await DB.prepare(
        "UPDATE stock_reservations SET status = 'expired' WHERE id = ? AND status = 'held'"
      )
        .bind(row.id)
        .run();
      if (claim.meta && claim.meta.changes > 0) {
        await DB.prepare(
          "UPDATE stock_items SET reserved = MAX(0, reserved - ?), updated_at = datetime('now') WHERE id = ?"
        )
          .bind(row.quantity, row.stock_item_id)
          .run();
        released++;
      }
    }
  } catch {
    /* tables may not exist yet */
  }
  try {
    // An abandoned checkout also gives its discount use back, so a one-use
    // code cannot be consumed by starting a payment and walking away (this
    // used to depend on the checkout.session.expired webhook arriving).
    const stale = await DB.prepare(
      `SELECT id, discount_code FROM orders
       WHERE payment_status != 'paid' AND status = 'pending'
         AND stripe_session_id IS NOT NULL AND created_at <= datetime('now', '-40 minutes')
       LIMIT 50`
    ).all();
    for (const order of stale.results || []) {
      const claim = await DB.prepare(
        "UPDATE orders SET status = 'cancelled', updated_at = datetime('now') WHERE id = ? AND status = 'pending'"
      )
        .bind(order.id)
        .run();
      if (!claim.meta || claim.meta.changes === 0) continue;
      if (order.discount_code) {
        const cleared = await DB.prepare(
          'UPDATE orders SET discount_code = NULL WHERE id = ? AND discount_code = ?'
        )
          .bind(order.id, order.discount_code)
          .run();
        if (cleared.meta && cleared.meta.changes > 0) {
          await DB.prepare(
            'UPDATE discounts SET used_count = MAX(0, used_count - 1) WHERE code = ? COLLATE NOCASE'
          )
            .bind(order.discount_code)
            .run();
        }
      }
    }
  } catch {
    /* orders/discounts tables may not exist yet */
  }
  return released;
}

/** New order reference, e.g. 'NS-S-M4K2P1-9F3C2A7B4E'. */
function newOrderRef() {
  // 40 bits of randomness: the ref is the public lookup key of an order, so it
  // must not be guessable from the time of day.
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  const rand = [...bytes]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return 'NS-S-' + Date.now().toString(36).toUpperCase().slice(-6) + '-' + rand;
}

/** D1 stores 'YYYY-MM-DD HH:MM:SS' (UTC); the API returns ISO strings. */
function isoTime(value) {
  const s = String(value || '');
  if (!s) return '';
  return s.includes(' ') ? s.replace(' ', 'T') + 'Z' : s;
}

/** Small non-cryptographic hash for ETags (FNV-1a). */
function hashText(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16);
}

/** Minimal RFC-4180 CSV parser (quoted fields, CRLF, blank lines dropped). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      // A quote only opens a quoted field at the start of that field; in the
      // middle it is a literal (e.g. `12" screen`) instead of silently
      // swallowing the rest of the row.
      if (field === '') quoted = true;
      else field += c;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((value) => String(value).trim() !== ''));
}

/** Order payload shared by the admin and buyer APIs. */
function orderPayload(order, items, events, shipments) {
  return {
    ref: order.ref,
    business: order.business,
    status: order.status,
    paymentStatus: order.payment_status,
    fulfillmentStatus: order.fulfillment_status,
    currency: order.currency,
    subtotalCents: order.subtotal_cents,
    shippingCents: order.shipping_cents,
    taxCents: order.tax_cents,
    discountCents: order.discount_cents,
    totalCents: order.total_cents,
    email: order.customer_email || '',
    customerName: order.customer_name || '',
    phone: order.customer_phone || '',
    shipping: {
      name: order.shipping_name || '',
      line1: order.shipping_address_1 || '',
      line2: order.shipping_address_2 || '',
      city: order.shipping_city || '',
      state: order.shipping_state || '',
      postalCode: order.shipping_postcode || '',
      country: order.shipping_country || ''
    },
    sessionId: order.stripe_session_id || '',
    refundId: order.refund_id || '',
    refundAmount: order.refund_amount_cents == null ? null : order.refund_amount_cents,
    notes: order.notes || '',
    at: isoTime(order.created_at),
    updatedAt: isoTime(order.updated_at),
    items: (items || []).map((i) => ({
      id: i.id,
      productId: i.product_id || null,
      variantId: i.variant_id || null,
      name: i.name_snapshot,
      sku: i.sku_snapshot,
      unitPriceCents: i.unit_price_cents,
      quantity: i.quantity,
      lineTotalCents: i.line_total_cents
    })),
    events: (events || []).map((e) => ({
      id: e.id,
      type: e.type,
      detail: e.detail || '',
      at: isoTime(e.created_at)
    })),
    shipments: (shipments || []).map((s) => ({
      id: s.id,
      carrier: s.carrier,
      trackingNumber: s.tracking_number || '',
      trackingUrl: s.tracking_url || '',
      status: s.status,
      shippedAt: isoTime(s.shipped_at),
      deliveredAt: isoTime(s.delivered_at)
    }))
  };
}

/** Order items as "Name ×qty – RM total" lines for emails. */
function orderEmailLines(items) {
  return (items || []).map(
    (i) =>
      '• ' +
      i.name_snapshot +
      ' ×' +
      i.quantity +
      ' = ' +
      (Number(i.line_total_cents || 0) / 100).toLocaleString('en-US') +
      ' MYR'
  );
}

/** Paid-order confirmation to the buyer (arbitrary address → Resend). */
async function sendStoreOrderConfirmation(env, ORDERS, order, items) {
  const email = String(order.customer_email || '')
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, reason: 'no_email' };
  const NL = String.fromCharCode(10);
  const text = [
    'شكرًا لطلبكم من اليافعي! / Thank you for your Alyafie eCommerce order!',
    '',
    'رقم الطلب / Order: ' + order.ref,
    ...orderEmailLines(items),
    '',
    'المجموع / Total: ' + (Number(order.total_cents || 0) / 100).toLocaleString('en-US') + ' MYR',
    '',
    'سنتواصل معكم عند شحن الطلب. / We will email you again when it ships.',
    'متابعة الطلب / Track your order:',
    'https://alyafie.my/ecommerce/order/?ref=' + encodeURIComponent(order.ref)
  ].join(NL);
  return sendEmail(
    env,
    ORDERS,
    'تم تأكيد طلبكم ' + order.ref + ' – Alyafie eCommerce / Order confirmed',
    text,
    [email],
    {
      business: 'ecommerce',
      kind: 'sales',
      channel: 'resend',
      replyTo: businessEmail('ecommerce', 'sales')
    }
  );
}

/** Shipment notice with the tracking number/url. */
async function sendShipmentEmail(env, ORDERS, order, shipment) {
  const email = String(order.customer_email || '')
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, reason: 'no_email' };
  const NL = String.fromCharCode(10);
  const text = [
    'طلبكم في الطريق! / Your Alyafie eCommerce order is on its way!',
    '',
    'رقم الطلب / Order: ' + order.ref,
    'شركة الشحن / Carrier: ' + shipment.carrier,
    shipment.trackingNumber ? 'رقم التتبع / Tracking: ' + shipment.trackingNumber : '',
    shipment.trackingUrl ? 'التتبع / Track: ' + shipment.trackingUrl : '',
    '',
    'متابعة الطلب / Order page:',
    'https://alyafie.my/ecommerce/order/?ref=' + encodeURIComponent(order.ref)
  ]
    .filter((line) => line !== '')
    .join(NL);
  return sendEmail(
    env,
    ORDERS,
    'تم شحن طلبكم ' + order.ref + ' – Alyafie eCommerce / Order shipped',
    text,
    [email],
    {
      business: 'ecommerce',
      kind: 'sales',
      channel: 'resend',
      replyTo: businessEmail('ecommerce', 'sales')
    }
  );
}

/** Delivery notice after the shipment is marked delivered. */
async function sendDeliveredEmail(env, ORDERS, order) {
  const email = String(order.customer_email || '')
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, reason: 'no_email' };
  const NL = String.fromCharCode(10);
  const text = [
    'تم تسليم طلبكم. نأمل أن ينال رضاكم!',
    '',
    'رقم الطلب / Order: ' + order.ref,
    '',
    'Delivered – we hope you enjoy it!',
    'شكرًا لثقتكم / Thank you,',
    'Alyafie eCommerce'
  ].join(NL);
  return sendEmail(
    env,
    ORDERS,
    'تم تسليم طلبكم ' + order.ref + ' – Alyafie eCommerce / Delivered',
    text,
    [email],
    {
      business: 'ecommerce',
      kind: 'sales',
      channel: 'resend',
      replyTo: businessEmail('ecommerce', 'sales')
    }
  );
}

/** Normalised discount code (stored uppercase). */
function normalizeDiscountCode(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .slice(0, 40);
}

/**
 * Validate a discount code for a cart subtotal. Returns { error } or
 * { discount, amount } with the discount in cents.
 */
async function findValidDiscount(DB, code, subtotalCents) {
  const normalized = normalizeDiscountCode(code);
  if (!normalized) return { error: 'discount_invalid' };
  const row = await DB.prepare('SELECT * FROM discounts WHERE code = ? COLLATE NOCASE')
    .bind(normalized)
    .first();
  if (!row || !row.active) return { error: 'discount_invalid' };
  const now = Date.now();
  if (row.starts_at && new Date(row.starts_at).getTime() > now)
    return { error: 'discount_invalid' };
  if (row.ends_at && new Date(row.ends_at).getTime() < now) return { error: 'discount_expired' };
  if (row.max_uses != null && row.used_count >= row.max_uses)
    return { error: 'discount_exhausted' };
  if (subtotalCents < (row.min_subtotal_cents || 0)) return { error: 'discount_min_subtotal' };
  const value = Math.max(0, Number(row.value) || 0);
  const amount =
    row.kind === 'percent'
      ? Math.round((subtotalCents * Math.min(value, 100)) / 100)
      : Math.min(value, subtotalCents);
  if (amount <= 0) return { error: 'discount_invalid' };
  return { discount: row, amount };
}

/** Operational alert to the responsible sales inbox (never throws). */
async function opsAlert(env, ORDERS, subject, text, business = 'ecommerce') {
  try {
    await sendEmail(env, ORDERS, '⚠ ' + subject, text, [businessEmail(business, 'sales')], {
      business,
      kind: 'sales'
    });
  } catch {
    /* alerting is best effort */
  }
}

/**
 * Ask Cloudflare Pages to rebuild the storefront after a catalogue change
 * (the detail pages are pre-rendered). The hook URL is pasted in the admin;
 * nothing happens until it is set. Debounced to one build per minute.
 */
async function notifyCatalogueChanged(env, ctx) {
  try {
    const hook = await env.ORDERS.get('config:pages_deploy_hook');
    if (!hook) return;
    const last = parseInt((await env.ORDERS.get('deploy:last')) || '0', 10);
    if (Date.now() - last < 60000) return;
    await env.ORDERS.put('deploy:last', String(Date.now()));
    const run = fetchT(hook, { method: 'POST' }).catch(() => {});
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(run);
    else await run;
  } catch {
    /* a deploy hook must never break an admin action */
  }
}

/** Cloudflare R2 free tier: 10 GB-month of storage. */
const R2_FREE_BYTES = 10 * 1024 * 1024 * 1024;
/** We stop at 9.99 GB so the free tier is never crossed. */
const R2_DEFAULT_LIMIT_BYTES = Math.floor(9.99 * 1024 * 1024 * 1024);

/**
 * Storage used by product media (R2). Summed from the bucket listing and
 * cached in KV for 10 minutes; the upload/delete paths invalidate the cache.
 * The limit defaults to 9.99 GB and can be lowered with KV config:r2_limit_bytes.
 * Only photos live in R2 – video is always an external link.
 */
async function mediaUsage(env, { fresh = false } = {}) {
  if (!env.STORE_MEDIA) {
    return { configured: false, usedBytes: 0, objects: 0, limitBytes: R2_DEFAULT_LIMIT_BYTES };
  }
  const limitRaw = parseInt((await env.ORDERS.get('config:r2_limit_bytes')) || '', 10);
  const limitBytes =
    Number.isFinite(limitRaw) && limitRaw > 0 && limitRaw < R2_FREE_BYTES
      ? limitRaw
      : R2_DEFAULT_LIMIT_BYTES;
  if (!fresh) {
    try {
      const cached = JSON.parse((await env.ORDERS.get('media:usage')) || 'null');
      if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
        return {
          configured: true,
          usedBytes: cached.usedBytes,
          objects: cached.objects,
          limitBytes
        };
      }
    } catch {
      /* recompute below */
    }
  }
  let cursor;
  let usedBytes = 0;
  let objects = 0;
  for (let page = 0; page < 20; page++) {
    const listed = await env.STORE_MEDIA.list({ cursor, limit: 1000 });
    for (const object of listed.objects || []) {
      usedBytes += Number(object.size) || 0;
      objects++;
    }
    if (listed.truncated && listed.cursor) cursor = listed.cursor;
    else break;
  }
  await env.ORDERS.put('media:usage', JSON.stringify({ usedBytes, objects, at: Date.now() }));
  return { configured: true, usedBytes, objects, limitBytes };
}

/**
 * Deletes media objects that no product image row references (a photo removed
 * directly in D1, an upload that failed after storing). Only the products/
 * prefix is touched. Runs nightly and from the admin.
 */
async function sweepOrphanMedia(env) {
  if (!env.STORE_MEDIA || !env.ADMIN_DB) return { removed: 0, kept: 0 };
  const referenced = new Set();
  try {
    const rows = await env.ADMIN_DB.prepare(
      'SELECT storage_key FROM product_images WHERE storage_key IS NOT NULL'
    ).all();
    for (const row of rows.results || []) referenced.add(row.storage_key);
  } catch {
    return { removed: 0, kept: 0 };
  }
  let removed = 0;
  let kept = 0;
  let cursor;
  // A just-uploaded photo is written to R2 before its product_images row is
  // inserted; sweeping in that window would delete a live image. Anything
  // younger than an hour is therefore left alone.
  const cutoff = Date.now() - 3600_000;
  for (let page = 0; page < 20; page++) {
    const listed = await env.STORE_MEDIA.list({ cursor, limit: 1000, prefix: 'products/' });
    for (const object of listed.objects || []) {
      if (referenced.has(object.key)) {
        kept++;
        continue;
      }
      const uploadedAt = object.uploaded ? new Date(object.uploaded).getTime() : 0;
      if (!uploadedAt || uploadedAt > cutoff) {
        kept++;
        continue;
      }
      await env.STORE_MEDIA.delete(object.key);
      removed++;
    }
    if (listed.truncated && listed.cursor) cursor = listed.cursor;
    else break;
  }
  if (removed > 0) await env.ORDERS.delete('media:usage');
  return { removed, kept };
}

/** Counts a search term in one bounded KV entry (top 100 terms). */
async function logSearchTerm(ORDERS, term) {
  try {
    const raw = await ORDERS.get('search:top');
    const map = raw ? JSON.parse(raw) : {};
    const key = String(term).slice(0, 40);
    map[key] = (Number(map[key]) || 0) + 1;
    const entries = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 100);
    await ORDERS.put('search:top', JSON.stringify(Object.fromEntries(entries)));
  } catch {
    /* analytics is best effort */
  }
}

/** Posts one queued item through the unified social publisher. */ async function publishSocialPost(
  env,
  post
) {
  const endpoint = await env.ORDERS.get('config:social_api_endpoint');
  const apiKey = await env.ORDERS.get('config:social_api_key');
  if (!endpoint || !apiKey) return { ok: false, reason: 'social_not_configured' };
  const platforms = String(post.platforms || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (!platforms.length) return { ok: false, reason: 'no_platforms' };
  const text = post.url ? (post.caption ? post.caption + ' ' + post.url : post.url) : post.caption;
  const payload = { post: text, platforms: providerPlatforms(platforms, endpoint) };
  if (post.media_url && /^https:\/\//.test(post.media_url)) payload.mediaUrls = [post.media_url];
  try {
    const res = await fetchT(endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const detail = await res.json().catch(() => ({}));
    return { ok: res.ok, reason: res.ok ? '' : JSON.stringify(detail).slice(0, 300) };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

/**
 * Applies the storefront query to the product payload:
 *   ?q= &category= &tag= &freeShipping=1 &sort=price_asc|price_desc|rating|newest|name
 *   &minPrice= &maxPrice= (cents) &inStock=1 &minRating=1-5 &limit= &offset=
 * Returns the page plus the total and the category/tag facets of the search.
 */
function queryProducts(products, url) {
  const params = url.searchParams;
  const q = String(params.get('q') || '')
    .trim()
    .toLowerCase()
    .slice(0, 80);
  const category = String(params.get('category') || '')
    .trim()
    .slice(0, 40);
  const tag = String(params.get('tag') || '')
    .trim()
    .slice(0, 40);
  const freeShipping = ['1', 'true'].includes(String(params.get('freeShipping') || ''));
  const sortRaw = String(params.get('sort') || '');
  const sort = ['price_asc', 'price_desc', 'rating', 'newest', 'name'].includes(sortRaw)
    ? sortRaw
    : '';
  const minPrice = parseInt(params.get('minPrice') || '', 10);
  const maxPrice = parseInt(params.get('maxPrice') || '', 10);
  const inStock = ['1', 'true'].includes(String(params.get('inStock') || ''));
  const minRating = parseFloat(params.get('minRating') || '');
  const limit = Math.min(Math.max(parseInt(params.get('limit') || '50', 10) || 50, 1), 100);
  const offset = Math.max(parseInt(params.get('offset') || '0', 10) || 0, 0);

  const matchesQuery = (p) => {
    if (!q) return true;
    return [p.nameAr, p.nameEn, p.nameMs, p.descriptionAr, p.descriptionEn, p.descriptionMs].some(
      (text) =>
        String(text || '')
          .toLowerCase()
          .includes(q)
    );
  };
  const cheapest = (p) =>
    p.variants.length ? Math.min(...p.variants.map((v) => Number(v.priceCents) || 0)) : Infinity;

  // Facets come from the search text before the category filter is applied.
  const searched = products.filter(matchesQuery);
  const categoryCounts = {};
  const tagCounts = {};
  for (const p of searched) {
    const key = p.category || 'other';
    categoryCounts[key] = (categoryCounts[key] || 0) + 1;
    for (const itemTag of p.tags || []) {
      tagCounts[itemTag] = (tagCounts[itemTag] || 0) + 1;
    }
  }

  const filtered = searched.filter((p) => {
    if (category && (p.category || 'other') !== category) return false;
    if (tag && !(p.tags || []).includes(tag)) return false;
    if (freeShipping && !p.freeShipping) return false;
    if (!p.variants.length) return false;
    const low = cheapest(p);
    if (Number.isFinite(minPrice) && low < minPrice) return false;
    if (Number.isFinite(maxPrice) && low > maxPrice) return false;
    if (inStock && !p.variants.some((v) => v.availability !== 'out_of_stock')) return false;
    if (Number.isFinite(minRating) && !(Number(p.ratingAverage) >= minRating)) return false;
    return true;
  });

  if (sort === 'price_asc') filtered.sort((a, b) => cheapest(a) - cheapest(b));
  else if (sort === 'price_desc') filtered.sort((a, b) => cheapest(b) - cheapest(a));
  else if (sort === 'rating')
    filtered.sort((a, b) => (Number(b.ratingAverage) || 0) - (Number(a.ratingAverage) || 0));
  else if (sort === 'newest')
    filtered.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  else if (sort === 'name')
    filtered.sort((a, b) => String(a.nameEn).localeCompare(String(b.nameEn)));

  return {
    products: filtered.slice(offset, offset + limit),
    total: filtered.length,
    limit,
    offset,
    sort: sort || 'default',
    facets: {
      categories: Object.entries(categoryCounts)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count),
      tags: Object.entries(tagCounts)
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count)
    }
  };
}

async function verifyStripeSignature(payload, header, secret) {
  if (!header || !secret) return false;
  let timestamp = '';
  // Stripe sends one v1 per active secret while a webhook secret is rotated,
  // so every candidate is checked (still constant time per candidate).
  const signatures = [];
  header.split(',').forEach((part) => {
    const i = part.indexOf('=');
    if (i <= 0) return;
    const name = part.slice(0, i);
    const value = part.slice(i + 1);
    if (name === 't') timestamp = value;
    else if (name === 'v1') signatures.push(value);
  });
  if (!timestamp || !signatures.length) return false;
  const stamp = Number(timestamp);
  if (!Number.isFinite(stamp) || Math.abs(Date.now() / 1000 - stamp) > 300) return false;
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
    new TextEncoder().encode(timestamp + '.' + payload)
  );
  const hex = [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('');
  let matched = 0;
  for (const candidate of signatures) {
    if (candidate.length !== hex.length) continue;
    let diff = 0;
    for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ candidate.charCodeAt(i);
    if (diff === 0) matched = 1;
  }
  return matched === 1;
}

async function configValue(env, ORDERS, name, kvKey) {
  const fromEnv = env[name];
  if (fromEnv) return fromEnv;
  return await ORDERS.get(kvKey);
}

// One Stripe account per business is possible: the store may live in its own
// account while travel keeps another. Each business reads its own key first
// (KV config:stripe_key_<business>) and falls back to the shared key, so a
// single-account setup keeps working. Webhook secrets work the same way:
// STRIPE_WEBHOOK_SECRET plus every KV key config:stripe_webhook_secret_*.
async function stripeKeyForBusiness(env, ORDERS, business = 'travel') {
  const thread = business === 'ecommerce' ? 'ecommerce' : 'travel';
  const specific = await ORDERS.get('config:stripe_key_' + thread);
  if (specific) return specific;
  return await configValue(env, ORDERS, 'STRIPE_KEY', 'config:stripe_key');
}

/** Package-based lookup for the travel checkout ('services-*' is the store). */
async function stripeKeyFor(env, ORDERS, pkgId) {
  const country = String(pkgId).split('-')[0];
  return stripeKeyForBusiness(env, ORDERS, country === 'services' ? 'ecommerce' : 'travel');
}

async function sendEmail(env, ORDERS, subject, text, recipients, options = {}) {
  const business = options.business || 'group';
  const kind = options.kind || 'info';
  // Header injection: a CR/LF in a subject taken from user input could add
  // extra headers, so newlines are collapsed before sending.
  const safeSubject = String(subject == null ? '' : subject)
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 250);
  const toRaw = recipients || GROUP_EMAIL;
  const to = (Array.isArray(toRaw) ? toRaw : [toRaw])
    .flatMap((s) => String(s).split(','))
    .map((s) => s.trim())
    .filter(Boolean);
  const from = await senderFor(env, ORDERS, business, kind);
  const replyTo = options.replyTo ? String(options.replyTo).replace(/[\r\n]+/g, '') : '';

  // Preferred: Cloudflare Email Service binding – no API key. On the Workers
  // free plan it only delivers to verified destination addresses, so callers
  // sending to the public pass channel: 'resend'.
  if (options.channel !== 'resend' && env.EMAIL && typeof env.EMAIL.send === 'function') {
    try {
      const message = { to, from, subject: safeSubject, text };
      if (replyTo) message.replyTo = replyTo;
      await env.EMAIL.send(message);
      return { channel: 'email', sent: true, reason: '' };
    } catch {
      /* fall through to Resend when configured */
    }
  }

  const apiKey = env.RESEND_KEY || '';
  if (!apiKey) return { channel: 'email', sent: false, reason: 'email_not_configured' };
  try {
    const payload = { from, to, subject: safeSubject, text };
    if (replyTo) payload.reply_to = replyTo;
    const res = await fetchT('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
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

/**
 * Instant acknowledgement for a website inquiry. Customer addresses are
 * arbitrary, so this always uses Resend (the Cloudflare binding is limited to
 * verified destinations on the free plan). One message per address per day.
 */
async function sendLeadAcknowledgement(env, ORDERS, record, business = 'travel') {
  const email = String(record.email || '')
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, reason: 'no_email' };
  if ((await ORDERS.get('config:lead_ack_enabled')) === '0') {
    return { sent: false, reason: 'disabled' };
  }
  const key = 'ack:' + email + ':' + malaysiaDate();
  if (await ORDERS.get(key)) return { sent: false, reason: 'already_sent' };
  const replyTo = businessEmail(business, 'sales');
  const name = String(record.name || '').trim();
  const text = [
    'مرحبًا ' + (name || 'بكم') + '،',
    '',
    'تم استلام طلبكم بنجاح. سيتواصل معكم فريق مجموعة اليافعي خلال 24 ساعة.',
    'يمكنكم الرد مباشرة على هذه الرسالة أو الكتابة إلى ' + replyTo + '.',
    '',
    'Hello' + (name ? ' ' + name : '') + ',',
    '',
    'We received your request. The Alyafie Group team will get back to you within 24 hours.',
    'Reply to this email or write to ' + replyTo + '.'
  ].join('\n');
  const result = await sendEmail(
    env,
    ORDERS,
    'تم استلام طلبكم – Alyafie Group / We received your request',
    text,
    [email],
    { business, kind: 'info', channel: 'resend', replyTo }
  );
  if (result.sent) await ORDERS.put(key, '1', { expirationTtl: 86400 });
  return result;
}

/* ---------- Daily report ---------- */

async function buildReport(ORDERS, day) {
  const prefix = 'd:' + day + ':';
  const list = await listAll(ORDERS, prefix);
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
    '🌙 تقرير مجموعة اليافعي اليومي – ' + r.date,
    '👣 الزيارات: ' + r.visits + (top ? ' (' + top + ')' : ''),
    '📦 نقرات الباقات: ' + r.funnel.packageClicks,
    '🧭 بدأوا الحجز: ' + r.funnel.started + ' · وصلوا للمراجعة: ' + r.funnel.reachedReview,
    '💳 نقرات الدفع: ' + r.funnel.payClicks + ' · طلبات واتساب: ' + r.funnel.whatsappOrders,
    '📉 توقفوا بعد البدء: ' +
      r.funnel.dropAfterStart +
      ' · توقفوا عند الدفع: ' +
      r.funnel.dropAtPayment,
    '👉 https://alyafie.my/admin.html'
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
  const res = await fetchT('https://graph.facebook.com/v20.0/' + phoneId + '/messages', {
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
  const res = await fetchT(url);
  const body = await res.text().catch(() => '');
  return { channel: 'callmebot', sent: res.ok, reason: res.ok ? '' : body.slice(0, 200) };
}

async function runDailyReport(env, ORDERS) {
  const day = malaysiaDate();
  const report = await buildReport(ORDERS, day);
  let text = buildReportText(report);

  // Attach a low-stock section when D1 inventory is configured.
  if (env.ADMIN_DB) {
    try {
      const low = await env.ADMIN_DB.prepare(
        `SELECT name, (quantity - reserved) AS available
         FROM stock_items WHERE (quantity - reserved) <= low_stock_threshold
         ORDER BY available ASC LIMIT 10`
      ).all();
      const items = low.results || [];
      if (items.length) {
        report.lowStock = items;
        const NL = String.fromCharCode(10);
        text +=
          NL +
          '⚠️ مخزون منخفض:' +
          NL +
          items.map((i) => '• ' + i.name + ': ' + i.available).join(NL);
      }

      // eCommerce section: today's store sales and open operational queues.
      try {
        const NL = String.fromCharCode(10);
        const store = await env.ADMIN_DB.prepare(
          `SELECT COUNT(*) AS orders, COALESCE(SUM(total_cents), 0) AS revenue
           FROM orders WHERE business = 'ecommerce' AND payment_status = 'paid'
             AND date(created_at) = ?`
        )
          .bind(day)
          .first();
        const openReturns = await env.ADMIN_DB.prepare(
          "SELECT COUNT(*) AS c FROM returns WHERE status IN ('requested', 'approved', 'received')"
        ).first();
        const pendingReviews = await env.ADMIN_DB.prepare(
          "SELECT COUNT(*) AS c FROM product_reviews WHERE status = 'pending'"
        ).first();
        const toShip = await env.ADMIN_DB.prepare(
          "SELECT COUNT(*) AS c FROM orders WHERE business = 'ecommerce' AND payment_status = 'paid' AND fulfillment_status IN ('unfulfilled', 'processing')"
        ).first();
        text +=
          NL +
          '🛒 المتجر اليوم: ' +
          (store.orders || 0) +
          ' طلب · ' +
          ((store.revenue || 0) / 100).toLocaleString('en-US') +
          ' MYR';
        text +=
          NL +
          '📦 للشحن: ' +
          (toShip.c || 0) +
          ' · مرتجعات مفتوحة: ' +
          (openReturns.c || 0) +
          ' · تقييمات معلقة: ' +
          (pendingReviews.c || 0);
      } catch {
        /* D1 optional */
      }
    } catch {
      /* D1 optional */
    }
  }

  const results = [];
  results.push(Object.assign({ channel: 'meta' }, await sendWhatsApp(env, ORDERS, text)));
  results.push(await sendCallMeBot(env, ORDERS, text));
  results.push(await sendEmail(env, ORDERS, 'تقرير مجموعة اليافعي اليومي – ' + day, text, GROUP_EMAIL));
  report.channels = results;
  report.sent = results.some((r) => r.sent);
  report.sendNote = results
    .map((r) => r.channel + ': ' + (r.sent ? 'sent' : r.reason || 'failed'))
    .join(' | ');
  report.generatedAt = new Date().toISOString();
  await ORDERS.put('report:' + day, JSON.stringify(report));
  return report;
}

/* ---------- Daily analytics email report ---------- */

// Zone id is public (not a secret); it can be overridden with CF_ZONE_ID.
const ANALYTICS_DEFAULT_ZONE = 'c590dec8a10975f4d9741dcd6fdedeb5';
const ANALYTICS_DEFAULT_ACCOUNT = '8b68b0bca686504f41c713b6a7f5fed0';

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
}

function pctChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function fmt(n) {
  return Number(n || 0).toLocaleString('en-US');
}

async function analyticsGraphql(env, query, variables) {
  const token = env.CF_ANALYTICS_TOKEN;
  if (!token) throw new Error('analytics_not_configured');
  const res = await fetchT('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || (data.errors && data.errors.length)) {
    throw new Error('graphql_error: ' + JSON.stringify(data.errors || []).slice(0, 200));
  }
  return data.data;
}

function sumHttpGroups(groups) {
  let requests = 0;
  let pageViews = 0;
  for (const group of groups || []) {
    requests += (group.sum && group.sum.requests) || 0;
    pageViews += (group.sum && group.sum.pageViews) || 0;
  }
  return { requests, pageViews };
}

/**
 * Collect the raw numbers from the GraphQL Analytics API (3 small queries),
 * compute the insights, and render the email. Never sends by itself.
 */
async function buildAnalyticsReport(env) {
  const zone = env.CF_ZONE_ID || ANALYTICS_DEFAULT_ZONE;
  const account = env.CF_ACCOUNT_ID || ANALYTICS_DEFAULT_ACCOUNT;
  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const lastFrom = iso(now - 24 * 3600e3);
  const lastTo = iso(now);
  const prevFrom = iso(now - 48 * 3600e3);
  const prevTo = iso(now - 24 * 3600e3);
  const weekFromDate = new Date(now - 7 * 86400e3).toISOString().slice(0, 10);
  const todayDate = new Date(now).toISOString().slice(0, 10);

  // 1) Traffic totals for last 24h, prior 24h and the 7-day baseline.
  //    The free plan caps 1hGroups at a 3-day range, so the baseline uses
  //    daily groups with date filters.
  const traffic = await analyticsGraphql(
    env,
    `query Traffic($zone: String!, $lastFrom: Time!, $lastTo: Time!, $prevFrom: Time!, $prevTo: Time!, $weekFromDate: Date!, $todayDate: Date!) {
      viewer { zones(filter: { zoneTag: $zone }) {
        last: httpRequests1hGroups(limit: 200, filter: { datetime_geq: $lastFrom, datetime_lt: $lastTo }) { sum { requests pageViews } }
        prev: httpRequests1hGroups(limit: 200, filter: { datetime_geq: $prevFrom, datetime_lt: $prevTo }) { sum { requests pageViews } }
        week: httpRequests1dGroups(limit: 10, filter: { date_geq: $weekFromDate, date_lt: $todayDate }) { sum { requests pageViews } }
      } }
    }`,
    { zone, lastFrom, lastTo, prevFrom, prevTo, weekFromDate, todayDate }
  );
  const zoneData = traffic.viewer.zones[0] || {};
  const last = sumHttpGroups(zoneData.last);
  const prev = sumHttpGroups(zoneData.prev);
  const week = sumHttpGroups(zoneData.week);
  const weekDailyAvg = Math.round(week.pageViews / 7);

  // 2) Breakdowns for the last 24h (top pages / countries). Referrers are
  //    plan-locked on the free plan, so they are queried separately and
  //    simply start working if the plan ever allows them.
  let topPages = [];
  let prevPages = [];
  let topReferrers = [];
  let topCountries = [];
  try {
    const breakdowns = await analyticsGraphql(
      env,
      `query Breakdowns($zone: String!, $from: Time!, $to: Time!, $prevFrom: Time!, $prevTo: Time!) {
        viewer { zones(filter: { zoneTag: $zone }) {
          topPages: httpRequestsAdaptiveGroups(limit: 10, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { clientRequestPath } }
          prevPages: httpRequestsAdaptiveGroups(limit: 10, filter: { datetime_geq: $prevFrom, datetime_lt: $prevTo }, orderBy: [count_DESC]) { count dimensions { clientRequestPath } }
      topCountries: httpRequestsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { clientCountryName } }
        } }
      }`,
      { zone, from: lastFrom, to: lastTo, prevFrom, prevTo }
    );
    const z = breakdowns.viewer.zones[0] || {};
    topPages = (z.topPages || [])
      .map((g) => ({
        label: g.dimensions.clientRequestPath || '/',
        count: g.count
      }))
      // Only customer-facing pages: hide RSC prefetch files, the rum beacon,
      // admin/api routes, static assets and crawler files.
      .filter((p) => {
        const label = p.label;
        if (
          label.startsWith('/__next') ||
          label.startsWith('/_next/') ||
          label.startsWith('/cdn-cgi/')
        ) {
          return false;
        }
        if (label.startsWith('/admin/') || label.startsWith('/api/')) return false;
        if (['/robots.txt', '/sitemap.xml', '/favicon.ico'].includes(label)) return false;
        return !/\.(js|css|png|jpe?g|gif|svg|ico|woff2?|ttf|map|txt|xml|json)$/i.test(label);
      });
    prevPages = (z.prevPages || []).map((g) => ({
      label: g.dimensions.clientRequestPath || '/',
      count: g.count
    }));
    topCountries = (z.topCountries || []).map((g) => ({
      label: g.dimensions.clientCountryName || '??',
      count: g.count
    }));
  } catch {
    /* breakdowns are optional – the email still goes out */
  }

  try {
    const referrers = await analyticsGraphql(
      env,
      `query Referrers($zone: String!, $from: Time!, $to: Time!) {
        viewer { zones(filter: { zoneTag: $zone }) {
          topReferrers: httpRequestsAdaptiveGroups(limit: 10, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { clientRefererHost } }
        } }
      }`,
      { zone, from: lastFrom, to: lastTo }
    );
    topReferrers = ((referrers.viewer.zones[0] || {}).topReferrers || [])
      .map((g) => ({ label: g.dimensions.clientRefererHost || '(direct)', count: g.count }))
      .filter((r) => r.label !== '(direct)' || r.count > 0);
  } catch {
    /* referrer data is not available on every plan */
  }

  // Business activity in the last 24h (D1 + KV) – ties traffic to outcomes.
  const activity = { messages: 0, calls: 0, leads: 0, orders: 0 };
  try {
    const row = await env.ADMIN_DB.prepare(
      `SELECT
         (SELECT COUNT(*) FROM staff_messages WHERE created_at >= datetime('now', '-1 day')) AS messages,
         (SELECT COUNT(*) FROM staff_calls WHERE created_at >= datetime('now', '-1 day')) AS calls`
    ).first();
    if (row) {
      activity.messages = row.messages || 0;
      activity.calls = row.calls || 0;
    }
  } catch {
    /* D1 optional */
  }
  try {
    const cutoff = now - 24 * 3600e3;
    for (const [prefix, field] of [
      ['lead:', 'leads'],
      ['order:', 'orders']
    ]) {
      const entries = await listAll(env.ORDERS, prefix);
      for (const key of entries.keys) {
        const raw = await env.ORDERS.get(key.name);
        if (!raw) continue;
        try {
          const record = JSON.parse(raw);
          if (new Date(record.at || 0).getTime() >= cutoff) activity[field] += 1;
        } catch {
          /* skip malformed record */
        }
      }
    }
  } catch {
    /* KV optional */
  }

  // 3) Web Analytics RUM (account-scoped) – real browser sessions, not bots.
  const rum = {
    loads: 0,
    visits: 0,
    prevLoads: 0,
    countries: [],
    lcp: null,
    fcp: null,
    cls: null,
    ttfb: null,
    inp: null
  };
  try {
    const rumData = await analyticsGraphql(
      env,
      `query Rum($account: String!, $from: Time!, $to: Time!, $prevFrom: Time!, $prevTo: Time!) {
        viewer { accounts(filter: { accountTag: $account }) {
          last: rumPageloadEventsAdaptiveGroups(limit: 1, filter: { datetime_geq: $from, datetime_lt: $to }) { count sum { visits } }
          prev: rumPageloadEventsAdaptiveGroups(limit: 1, filter: { datetime_geq: $prevFrom, datetime_lt: $prevTo }) { count }
          byCountry: rumPageloadEventsAdaptiveGroups(limit: 10, filter: { datetime_geq: $from, datetime_lt: $to }, orderBy: [count_DESC]) { count dimensions { countryName } }
        } }
      }`,
      { account, from: lastFrom, to: lastTo, prevFrom, prevTo }
    );
    const rumAccount = rumData.viewer.accounts[0] || {};
    rum.loads = (rumAccount.last && rumAccount.last[0] && rumAccount.last[0].count) || 0;
    rum.visits =
      (rumAccount.last &&
        rumAccount.last[0] &&
        rumAccount.last[0].sum &&
        rumAccount.last[0].sum.visits) ||
      0;
    rum.prevLoads = (rumAccount.prev && rumAccount.prev[0] && rumAccount.prev[0].count) || 0;
    rum.countries = (rumAccount.byCountry || []).map((g) => ({
      label: g.dimensions.countryName || '??',
      count: g.count
    }));

    // Best-effort Core Web Vitals – field names vary by API version.
    const cwv = await analyticsGraphql(
      env,
      `query Vitals($account: String!, $from: Time!, $to: Time!) {
        viewer { accounts(filter: { accountTag: $account }) {
          rumWebVitalsEventsAdaptiveGroups(limit: 1, filter: { datetime_geq: $from, datetime_lt: $to }) {
            count
            quantiles { lcpP50 fcpP50 clsP50 ttfbP50 inpP50 }
          }
        } }
      }`,
      { account, from: lastFrom, to: lastTo }
    ).catch(() => null);
    const vitalsRows = cwv
      ? (cwv.viewer.accounts[0] || {}).rumWebVitalsEventsAdaptiveGroups || []
      : [];
    const q = vitalsRows[0] && vitalsRows[0].quantiles;
    if (q) {
      rum.lcp = q.lcpP50;
      rum.fcp = q.fcpP50;
      rum.cls = q.clsP50;
      rum.ttfb = q.ttfbP50;
      rum.inp = q.inpP50;
    }
  } catch {
    /* RUM dataset unavailable – skip */
  }

  // ---- Insights ----
  const viewChange = pctChange(last.pageViews, prev.pageViews);
  const reqChange = pctChange(last.requests, prev.requests);
  const vsWeek = pctChange(last.pageViews, weekDailyAvg);
  const rumChange = pctChange(rum.loads, rum.prevLoads);
  const prevPageCounts = new Map(prevPages.map((p) => [p.label, p.count]));
  const topGrowing = topPages
    .map((p) => ({
      label: p.label,
      growth: p.count - (prevPageCounts.get(p.label) || 0),
      count: p.count
    }))
    .sort((a, b) => b.growth - a.growth)[0];
  const businessPages = topPages.filter((p) => /^\/(ecommerce|ventures|group)\//.test(p.label));
  const topPageTotal = topPages.reduce((sum, p) => sum + p.count, 0) || 1;
  const businessShare = businessPages.reduce((sum, p) => sum + p.count, 0) / topPageTotal;

  const callouts = [];
  if (rum.prevLoads) {
    if (rumChange <= -20) {
      callouts.push(
        '📉 Real browser loads down ' +
          Math.abs(rumChange) +
          '% (' +
          fmt(rum.loads) +
          ' vs ' +
          fmt(rum.prevLoads) +
          ').'
      );
    } else if (rumChange >= 20) {
      callouts.push(
        '📈 Real browser loads up ' +
          rumChange +
          '% (' +
          fmt(rum.loads) +
          ' vs ' +
          fmt(rum.prevLoads) +
          ').'
      );
    }
  }
  if (topGrowing && topGrowing.growth > 0) {
    callouts.push(
      '⭐ Fastest-growing page: ' +
        topGrowing.label +
        ' (+' +
        fmt(topGrowing.growth) +
        ' requests).'
    );
  }
  if (businessPages.length && businessShare >= 0.25) {
    const topBusiness = [...businessPages].sort((a, b) => b.count - a.count)[0];
    callouts.push(
      '🎯 Suggested focus: ' +
        topBusiness.label +
        ' drives ' +
        Math.round(businessShare * 100) +
        '% of top-page traffic – review its content and offers.'
    );
  }
  if (Math.abs(viewChange) >= 20) {
    callouts.push(
      (viewChange > 0 ? '📈 Edge traffic up ' : '📉 Edge traffic down ') +
        Math.abs(viewChange) +
        '% vs the previous 24h (bots/scanners included).'
    );
  }
  if (rum.lcp && rum.lcp > 2500) {
    callouts.push('🐢 Slow LCP: median ' + Math.round(rum.lcp) + 'ms (target < 2500ms).');
  }
  if (rum.ttfb && rum.ttfb > 800) {
    callouts.push('🐢 Slow TTFB: median ' + Math.round(rum.ttfb) + 'ms (target < 800ms).');
  }
  if (!callouts.length) {
    callouts.push('✅ No major changes – performance is in the normal range.');
  }

  const vitalsBits = [];
  if (rum.lcp) vitalsBits.push('LCP ' + Math.round(rum.lcp) + 'ms');
  if (rum.ttfb) vitalsBits.push('TTFB ' + Math.round(rum.ttfb) + 'ms');
  if (rum.cls != null) vitalsBits.push('CLS ' + rum.cls);
  const vitalsLabel = vitalsBits.length ? vitalsBits.join(' · ') : 'not available';
  const countryList = rum.countries.length
    ? { label: 'Top countries (RUM visitors)', items: rum.countries }
    : { label: 'Top countries (Edge requests)', items: topCountries };

  const subject = 'Alyafie Group analytics report – ' + new Date(now).toISOString().slice(0, 10);
  const NL = String.fromCharCode(10);
  const text = [
    subject,
    'REAL VISITORS (RUM) – last 24h',
    'Page loads: ' +
      fmt(rum.loads) +
      (rum.prevLoads ? ' (' + (rumChange > 0 ? '+' : '') + rumChange + '% vs previous 24h)' : ''),
    'Visits: ' + fmt(rum.visits),
    '',
    'EDGE / BOT TRAFFIC (secondary)',
    'Page views: ' +
      fmt(last.pageViews) +
      ' (' +
      (viewChange > 0 ? '+' : '') +
      viewChange +
      '%) · 7-day daily avg: ' +
      fmt(weekDailyAvg) +
      ' (' +
      (vsWeek > 0 ? '+' : '') +
      vsWeek +
      '%)',
    'Requests: ' + fmt(last.requests) + ' (' + (reqChange > 0 ? '+' : '') + reqChange + '%)',
    '',
    'Callouts:',
    ...callouts.map((c) => '- ' + c),
    '',
    'Top pages (customer-facing):',
    ...(topPages.length
      ? topPages.map((p) => '- ' + p.label + ': ' + fmt(p.count))
      : ['- not available']),
    countryList.label + ':',
    ...(countryList.items.length
      ? countryList.items.map((c) => '- ' + c.label + ': ' + fmt(c.count))
      : ['- not available']),
    'Top referrers:',
    ...(topReferrers.length
      ? topReferrers.slice(0, 5).map((r) => '- ' + r.label + ': ' + fmt(r.count))
      : ['- not available']),
    'Web vitals: ' + vitalsLabel,
    '',
    'Business activity (24h): ' +
      activity.messages +
      ' staff messages · ' +
      activity.calls +
      ' calls · ' +
      activity.leads +
      ' new inquiries · ' +
      activity.orders +
      ' paid orders',
    '',
    'Admin panel: https://alyafie.my/admin/'
  ].join(NL);

  // ---- Email building blocks (tables + inline styles for email clients) ----
  const sectionTitle = (titleText) =>
    '<h3 style="margin:24px 0 10px;font-size:14px;font-weight:800;color:#232f78;border-bottom:2px solid #f3ecd9;padding-bottom:5px;">' +
    escapeHtml(titleText) +
    '</h3>';

  const kpiCard = (label, value, deltaText) => {
    const text = String(deltaText == null ? '' : deltaText);
    const positive = text.startsWith('+');
    const negative = text.startsWith('-');
    const dColor = positive ? '#12805c' : negative ? '#c0392b' : '#54646e';
    const arrow = positive ? '▲' : negative ? '▼' : '';
    return (
      '<td style="padding:0 6px;vertical-align:top;" width="25%">' +
      '<div style="background:#fff;border:1px solid #e2e8f2;border-radius:14px;padding:14px 16px;">' +
      '<div style="font-size:11px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#64748b;">' +
      escapeHtml(label) +
      '</div>' +
      '<div style="margin-top:8px;font-size:22px;font-weight:800;color:#132420;line-height:1;" dir="ltr">' +
      escapeHtml(value) +
      '</div>' +
      '<div style="margin-top:7px;font-size:10.5px;font-weight:700;color:' +
      dColor +
      ';">' +
      (arrow ? arrow + ' ' : '') +
      escapeHtml(text.replace(/^[+-]/, '')) +
      '</div>' +
      '</div></td>'
    );
  };

  const calloutBox = (calloutText) => {
    return (
      '<div style="margin:10px 0;padding:10px 16px;border-left:4px solid #2b3990;background:#eef6ff;border-radius:8px;color:#1b2560;font-size:13px;line-height:1.7;">' +
      escapeHtml(calloutText) +
      '</div>'
    );
  };

  const flagEmoji = (code) =>
    /^[A-Z]{2}$/.test(code)
      ? String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)))
      : '🌍';

  const maxPage = Math.max(...topPages.map((p) => p.count), 1);
  const pageRows = topPages.length
    ? topPages
        .map(
          (p) =>
            '<tr style="height:16px;">' +
            '<td style="padding:3px 0;font-size:12px;color:#334155;" dir="ltr" width="55%">' +
            escapeHtml(p.label) +
            '</td>' +
            '<td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;" dir="ltr">' +
            fmt(p.count) +
            '</td>' +
            '<td style="padding:3px 0;">' +
            '<div style="height:7px;border-radius:4px;background:#e2e8f0;">' +
            '<div style="height:7px;border-radius:4px;background:#2b3990;width:' +
            Math.max(4, Math.round((p.count / maxPage) * 100)) +
            '%;"></div></div></td>' +
            '</tr>'
        )
        .join('')
    : '<tr><td style="font-size:13px;color:#54646e;">not available</td></tr>';

  // Countries: flag emoji (where supported) + code chip + bar, so the ranking
  // is readable even on clients that don't render flag emoji (e.g. Windows).
  const maxCountry = Math.max(...countryList.items.map((c) => c.count), 1);
  const countryRows = countryList.items.length
    ? countryList.items
        .slice(0, 5)
        .map(
          (c) =>
            '<tr style="height:15px;">' +
            '<td style="padding:3px 0;font-size:12px;color:#232f78;" dir="ltr" width="55%">' +
            flagEmoji(c.label) +
            ' <strong style="margin-right:4px;">' +
            escapeHtml(c.label) +
            '</strong></td>' +
            '<td style="width:100%;padding:3px 8px;">' +
            '<div style="height:10px;border-radius:999px;background:#e2e8f0;">' +
            '<div style="height:10px;border-radius:999px;background:#2b3990;width:' +
            Math.max(4, Math.round((c.count / maxCountry) * 100)) +
            '%;"></div></div></td>' +
            '<td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;" dir="ltr">' +
            fmt(c.count) +
            '</td></tr>'
        )
        .join('')
    : '<tr><td style="font-size:13px;color:#54646e;">not available</td></tr>';

  const activityCard = (label, value, accent) =>
    '<td style="padding:0 6px;vertical-align:top;" width="25%">' +
    '<div style="background:' +
    accent.bg +
    ';border:1px solid ' +
    accent.border +
    ';border-radius:12px;padding:12px 16px;text-align:center;">' +
    '<div style="font-size:11px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:' +
    accent.text +
    ';">' +
    escapeHtml(label) +
    '</div>' +
    '<div style="margin-top:8px;font-size:22px;font-weight:800;color:#132420;line-height:1;" dir="ltr">' +
    escapeHtml(value) +
    '</div>' +
    '</div></td>';

  const emeraldAccent = { bg: '#eaf7fd', border: '#99dff5', text: '#105a78' };
  const goldAccent = { bg: '#fff7ea', border: '#ffbf66', text: '#a85a07' };
  const oceanAccent = { bg: '#eceefa', border: '#ccd0f0', text: '#232f78' };
  const greenAccent = { bg: '#e9f9f1', border: '#9fe0c6', text: '#0c4d38' };

  const html =
    '<div dir="ltr" style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:640px;margin:0 auto;background:#f3f4f8;">' +
    '<div style="max-width:640px;margin:0 auto;border-radius:16px;border:1px solid #e2e8f2;overflow:hidden;background:#ffffff;">' +
    // Header
    '<div style="background:#0f172a;padding:24px 28px;color:#ffffff;">' +
    '<div style="font-size:20px;font-weight:800;letter-spacing:.3px;color:#ffffff;">Alyafie Group</div>' +
    '<div style="margin-top:4px;font-size:12px;font-weight:700;color:#f2c14e;">' +
    escapeHtml(subject) +
    '</div>' +
    '<div style="margin-top:6px;font-size:11px;color:#94a3b8;">' +
    new Date(now).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    }) +
    '</div></div>' +
    // Content
    '<div style="padding:24px 28px;">' +
    // KPI cards
    '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
    kpiCard(
      'Real visitors',
      fmt(rum.loads),
      rum.prevLoads ? (rumChange > 0 ? '+' : '') + rumChange + '% vs prior 24h' : 'last 24h',
      oceanAccent
    ) +
    kpiCard('Real visits', fmt(rum.visits), '') +
    kpiCard(
      'Edge requests (24h)',
      fmt(last.requests),
      (reqChange > 0 ? '+' : '') + reqChange + '%'
    ) +
    kpiCard(
      'Edge page views (24h)',
      fmt(last.pageViews),
      (viewChange > 0 ? '+' : '') + viewChange + '%'
    ) +
    '</tr></table>' +
    // Callouts
    sectionTitle('Highlights') +
    callouts.map(calloutBox).join('') +
    // Top pages
    sectionTitle('Top pages (customer-facing)') +
    '<table role="presentation" width="100%" style="border-collapse:collapse;">' +
    pageRows +
    '</table>' +
    // Countries + referrers
    '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
    '<td style="padding-right:12px;width:50%;vertical-align:top;">' +
    sectionTitle(countryList.label) +
    countryRows +
    '</td>' +
    '<td style="padding-left:12px;width:50%;vertical-align:top;">' +
    sectionTitle('Top referrers') +
    '<table role="presentation" width="100%" style="border-collapse:collapse;">' +
    topReferrers
      .slice(0, 5)
      .map(
        (r) =>
          '<tr><td style="padding:3px 0;font-size:12px;color:#475569;" dir="ltr">' +
          escapeHtml(r.label) +
          '</td><td style="padding:3px 0;font-size:12px;font-weight:700;color:#132420;" dir="ltr">' +
          fmt(r.count) +
          '</td></tr>'
      )
      .join('') +
    '</table>' +
    '</td>' +
    '</tr></table>' +
    // Business activity strip
    '<div style="margin-top:24px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;">' +
    '<table role="presentation" width="100%" style="border-collapse:collapse;"><tr>' +
    activityCard('Staff messages', activity.messages, oceanAccent) +
    activityCard('Calls', activity.calls, goldAccent) +
    activityCard('New inquiries', activity.leads, emeraldAccent) +
    activityCard('Paid orders', activity.orders, greenAccent) +
    '</tr></table>' +
    '</div>' +
    '<p style="margin-top:20px;font-size:12px;color:#64748b;text-align:center;">' +
    '<a href="https://alyafie.my/admin/" style="color:#146a8e;font-weight:700;">Admin panel</a>' +
    '</p>' +
    '</div></div>';

  return {
    subject,
    text,
    html,
    insights: {
      rum,
      rumChange,
      viewChange,
      reqChange,
      vsWeek,
      callouts,
      topPages,
      topReferrers,
      topCountries,
      activity
    }
  };
}

/** Send the analytics report (used by the cron and the manual endpoint). */
async function sendAnalyticsReportEmail(env) {
  if (!env.CF_ANALYTICS_TOKEN) return { sent: false, reason: 'analytics_not_configured' };
  const report = await buildAnalyticsReport(env);
  const toRaw = env.ANALYTICS_REPORT_EMAIL || GROUP_EMAIL;
  const to = toRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const from = await senderFor(env, env.ORDERS, 'group');
  let result = { sent: false, reason: 'email_not_configured' };
  if (env.EMAIL && typeof env.EMAIL.send === 'function') {
    try {
      await env.EMAIL.send({
        to,
        from,
        subject: report.subject,
        text: report.text,
        html: report.html
      });
      result = { sent: true, reason: '' };
    } catch {
      /* fall back to Resend below */
    }
  }
  if (!result.sent && env.RESEND_KEY) {
    try {
      const res = await fetchT('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + env.RESEND_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from,
          to,
          subject: report.subject,
          text: report.text,
          html: report.html
        })
      });
      result = { sent: res.ok, reason: res.ok ? '' : 'resend_failed' };
    } catch (err) {
      result = { sent: false, reason: String(err).slice(0, 200) };
    }
  }
  return { sent: result.sent, reason: result.reason, subject: report.subject };
}

// ---------- Main request handler ----------

async function handleRequest(request, env, _ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  // Allowed browser origins (northstars.my + alyafie.my).
  const origins = allowedOrigins(env);
  const allowedOrigin = corsOriginFor(request, origins);
  const corsHeaders = cors(allowedOrigin);

  if (method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  // CSRF: browsers attach Origin to cross-site state-changing requests.
  // Server-to-server callers (Stripe webhook, WhatsApp) send no Origin.
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
    const origin = request.headers.get('origin');
    if (origin && !origins.includes(origin)) {
      return json({ error: 'forbidden_origin' }, 403, corsHeaders);
    }
  }

  // Reject oversized JSON/form bodies before any route parses them. The
  // nearest proxies always send Content-Length; chunked bodies are capped
  // inside readBody().
  if (Number(request.headers.get('content-length') || 0) > MAX_REQUEST_BYTES) {
    return json({ error: 'payload_too_large' }, 413, corsHeaders);
  }

  // Initialize D1 schema once per isolate (idempotent).
  let DB = env.ADMIN_DB;
  if (DB) {
    await ensureSchemaOnce(env);
  }

  // Rate limiting for write requests (per-IP buckets, only for configured paths).
  const rateLimited = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method);
  if (rateLimited && DB) {
    if (!(await checkRateLimit(DB, request))) {
      return json({ error: 'rate_limited' }, 429, corsHeaders);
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

    let event;
    try {
      event = JSON.parse(payload);
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }

    // Idempotency: a Stripe event id is processed at most once. Stripe
    // retries failed deliveries with the same id, so a 'failed' row may be
    // claimed again; a processed or in-flight one is answered as a duplicate.
    if (env.ADMIN_DB && event && event.id) {
      const claim = await env.ADMIN_DB.prepare(
        "INSERT OR IGNORE INTO webhook_events (event_id, type, status) VALUES (?, ?, 'processing')"
      )
        .bind(event.id, String(event.type || ''))
        .run();
      if (claim && claim.meta && claim.meta.changes === 0) {
        const row = await env.ADMIN_DB.prepare(
          'SELECT status, created_at FROM webhook_events WHERE event_id = ?'
        )
          .bind(event.id)
          .first();
        if (row && row.status === 'failed') {
          await env.ADMIN_DB.prepare(
            "UPDATE webhook_events SET status = 'processing', error = NULL WHERE event_id = ?"
          )
            .bind(event.id)
            .run();
        } else if (row && row.status === 'processing') {
          // A previous delivery died mid-flight (isolate evicted, CPU limit).
          // After five minutes the row is reclaimed so the retry is not
          // swallowed as a duplicate and the payment is never lost.
          const stale = await env.ADMIN_DB.prepare(
            "UPDATE webhook_events SET error = NULL WHERE event_id = ? AND status = 'processing' AND datetime(COALESCE(created_at, 'now')) <= datetime('now', '-5 minutes')"
          )
            .bind(event.id)
            .run();
          if (!stale.meta || stale.meta.changes === 0) {
            return json({ received: true, duplicate: true }, 200, corsHeaders);
          }
        } else {
          return json({ received: true, duplicate: true }, 200, corsHeaders);
        }
      }
    }

    try {
      const session = event.data && event.data.object;
      if (session && session.object === 'checkout.session') {
        const paid =
          event.type === 'checkout.session.async_payment_succeeded' ||
          (event.type === 'checkout.session.completed' && session.payment_status === 'paid');
        if (paid) {
          const meta = session.metadata || {};
          const packageId = meta.package_id || '';
          // Shipping is collected by Stripe; keep it on the order so the
          // team can fulfil without opening the Stripe dashboard.
          const shipping = session.shipping_details || session.shipping || null;
          const shippingAddress =
            shipping && shipping.address
              ? {
                  name: shipping.name || '',
                  line1: shipping.address.line1 || '',
                  line2: shipping.address.line2 || '',
                  city: shipping.address.city || '',
                  state: shipping.address.state || '',
                  postalCode: shipping.address.postal_code || '',
                  country: shipping.address.country || ''
                }
              : null;
          const record = {
            ref: session.client_reference_id || '',
            sessionId: session.id,
            amount: session.amount_total,
            currency: session.currency,
            email:
              (session.customer_details && session.customer_details.email) ||
              session.customer_email ||
              '',
            customerName: (session.customer_details && session.customer_details.name) || '',
            phone: (session.customer_details && session.customer_details.phone) || meta.phone || '',
            packageId,
            business: meta.business || '',
            mode: packageId.endsWith(':deposit') ? 'deposit' : 'full',
            travelDate: meta.travel_date || '',
            addons: meta.addons ? String(meta.addons).split(',').filter(Boolean) : [],
            shipping: shippingAddress,
            shippingCost:
              session.shipping_cost && session.shipping_cost.amount_total != null
                ? session.shipping_cost.amount_total
                : null,
            at: new Date().toISOString()
          };
          const existingRaw = record.ref ? await env.ORDERS.get('order:' + record.ref) : null;
          let existing = null;
          try {
            existing = existingRaw ? JSON.parse(existingRaw) : null;
          } catch {
            existing = null;
          }
          // A reference belongs to exactly one Stripe session. A second
          // session that claims an existing ref (a forged or replayed
          // client_reference_id) gets a fresh ref, so it can never overwrite
          // another booking's amount, package or email.
          if (existing && existing.sessionId && existing.sessionId !== record.sessionId) {
            record.ref = newOrderRef();
            existing = null;
          }
          // First payment owns the record: never erase admin-set lifecycle
          // fields (status, notes, refund, stock) on a duplicated/replayed webhook.
          const merged = existing
            ? {
                ...record,
                shipping: record.shipping || existing.shipping,
                at: existing.at || record.at,
                status: existing.status,
                notes: existing.notes,
                refund_id: existing.refund_id,
                refund_amount: existing.refund_amount,
                refunded_at: existing.refunded_at,
                stockAdjusted: existing.stockAdjusted,
                updated_at: existing.updated_at,
                updated_by: existing.updated_by
              }
            : record;

          // Amount verification: a paid session must cover the catalogue
          // price. Store products price from D1, travel from the price map;
          // an unknown product cannot be verified and is let through.
          const baseId = packageId.split(':')[0];
          const orderRef = String(meta.order_ref || '');
          let d1Order = null;
          if (orderRef && env.ADMIN_DB) {
            d1Order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE ref = ?')
              .bind(orderRef)
              .first();
          }
          let minCents = null;
          let priceBusiness = 'travel';
          try {
            if (d1Order) {
              // The checkout computed this total server-side from D1 prices
              // (discount applied, shipping excluded).
              minCents = Number(d1Order.total_cents) || 0;
              priceBusiness = 'ecommerce';
            }
            if (minCents === null && baseId && env.ADMIN_DB) {
              const variant = await env.ADMIN_DB.prepare(
                'SELECT price_cents FROM product_variants WHERE id = ?'
              )
                .bind(baseId)
                .first();
              if (variant) {
                minCents = Number(variant.price_cents) || 0;
                priceBusiness = 'ecommerce';
              }
            }
            if (minCents === null && baseId) {
              const priceRaw = await env.ORDERS.get('config:price_map');
              if (priceRaw) {
                const map = JSON.parse(priceRaw);
                const base =
                  map.packages && Object.prototype.hasOwnProperty.call(map.packages, baseId)
                    ? map.packages[baseId]
                    : undefined;
                if (typeof base === 'number') {
                  minCents = Math.round(base * 100);
                  // Deposits are 20% (same maths as /api/checkout: rounded to
                  // the nearest RM 10, not rounded down with a RM 10 rebate).
                  if (packageId.endsWith(':deposit')) {
                    minCents = Math.round((minCents * 0.2) / 1000) * 1000;
                  }
                }
              }
            }
          } catch {
            minCents = null;
          }
          // A non-MYR charge can never match a MYR catalogue price.
          const currencyOk = String(session.currency || '').toLowerCase() === 'myr';
          const mismatch =
            minCents !== null && (!currencyOk || Number(session.amount_total || 0) < minCents);
          if (mismatch && (!existing || !existing.status)) merged.status = 'mismatch';

          // One booking consumes one stock unit (best effort, atomic).
          // Store variants resolve to their own stock row; travel packages
          // use the package id itself.
          const blocked = mismatch && merged.status === 'mismatch';
          if (!blocked && env.ADMIN_DB && baseId && !merged.stockAdjusted) {
            try {
              let stockId = baseId;
              const variant = await env.ADMIN_DB.prepare(
                'SELECT stock_item_id FROM product_variants WHERE id = ?'
              )
                .bind(baseId)
                .first();
              if (variant && variant.stock_item_id) stockId = variant.stock_item_id;
              const upd = await env.ADMIN_DB.prepare(
                "UPDATE stock_items SET quantity = quantity - 1, updated_at = datetime('now') WHERE id = ? AND quantity - reserved >= 1"
              )
                .bind(stockId)
                .run();
              if (upd.meta && upd.meta.changes > 0) {
                await env.ADMIN_DB.prepare(
                  `INSERT INTO stock_adjustments (id, stock_item_id, change_type, quantity_change, reason)
                     VALUES (?, ?, 'sale', -1, ?)`
                )
                  .bind(makeId(), stockId, 'Stripe order ' + (record.ref || record.sessionId))
                  .run();
                merged.stockAdjusted = true;
              }
            } catch {
              /* stock tracking is best-effort */
            }
          }

          // A mismatch is stored (visible + resolvable in the admin) but is
          // never reported as paid, and the sales team is told about it.
          if (mismatch) {
            try {
              const NL = String.fromCharCode(10);
              await sendEmail(
                env,
                env.ORDERS,
                '⚠ دفعة Stripe غير مطابقة – ' + (record.ref || record.sessionId),
                [
                  'A Stripe payment was recorded below the catalogue price – check it before fulfilling.',
                  'Reference: ' + (record.ref || '-'),
                  'Session: ' + record.sessionId,
                  'Product: ' + (packageId || '-'),
                  'Charged: ' + record.amount + ' ' + String(record.currency || '').toUpperCase(),
                  'Expected at least: ' + minCents + ' cents'
                ].join(NL),
                [businessEmail(priceBusiness, 'sales')],
                { business: priceBusiness, kind: 'sales' }
              );
            } catch {
              /* alerting is best effort */
            }
          }

          await env.ORDERS.put('session:' + record.sessionId, JSON.stringify(merged));
          if (record.ref) await env.ORDERS.put('order:' + record.ref, JSON.stringify(merged));

          // ---- D1 store order (created by /api/store/checkout) ----
          // The KV record above stays the compatibility mirror; D1 owns the
          // line items, reservations and fulfillment.
          if (d1Order) {
            if (mismatch) {
              await env.ADMIN_DB.prepare(
                "UPDATE orders SET status = 'mismatch', updated_at = datetime('now') WHERE id = ? AND payment_status != 'paid'"
              )
                .bind(d1Order.id)
                .run();
              await env.ADMIN_DB.prepare(
                "INSERT INTO order_events (id, order_id, type, detail) VALUES (?, ?, 'mismatch', ?)"
              )
                .bind(
                  makeId(),
                  d1Order.id,
                  'Charged ' + (session.amount_total || 0) + ' below expected ' + minCents
                )
                .run();
            } else if (d1Order.payment_status !== 'paid') {
              const ship = shippingAddress || {};
              const shippingCost =
                session.shipping_cost && session.shipping_cost.amount_total != null
                  ? session.shipping_cost.amount_total
                  : 0;
              await env.ADMIN_DB.prepare(
                `UPDATE orders SET payment_status = 'paid', status = 'paid', total_cents = ?, shipping_cents = ?,
                     stock_committed = 1,
                     customer_email = COALESCE(NULLIF(customer_email, ''), ?),
                     customer_name = COALESCE(customer_name, ?),
                     customer_phone = COALESCE(NULLIF(customer_phone, ''), ?),
                     shipping_name = ?, shipping_phone = ?, shipping_address_1 = ?, shipping_address_2 = ?,
                     shipping_city = ?, shipping_state = ?, shipping_postcode = ?, shipping_country = ?,
                     stripe_payment_intent = ?, updated_at = datetime('now')
                   WHERE id = ? AND payment_status != 'paid'`
              )
                .bind(
                  session.amount_total || 0,
                  shippingCost,
                  record.email || null,
                  record.customerName || null,
                  record.phone || null,
                  ship.name || null,
                  record.phone || null,
                  ship.line1 || null,
                  ship.line2 || null,
                  ship.city || null,
                  ship.state || null,
                  ship.postalCode || null,
                  ship.country || null,
                  session.payment_intent || null,
                  d1Order.id
                )
                .run();
              // Commit the holds: quantity leaves the shelf, the hold clears.
              const reservations = await env.ADMIN_DB.prepare(
                "SELECT * FROM stock_reservations WHERE order_ref = ? AND status = 'held'"
              )
                .bind(orderRef)
                .all();
              for (const r of reservations.results || []) {
                const claim = await env.ADMIN_DB.prepare(
                  "UPDATE stock_reservations SET status = 'committed' WHERE id = ? AND status = 'held'"
                )
                  .bind(r.id)
                  .run();
                if (!claim.meta || claim.meta.changes === 0) continue;
                await env.ADMIN_DB.prepare(
                  "UPDATE stock_items SET quantity = quantity - ?, reserved = MAX(0, reserved - ?), updated_at = datetime('now') WHERE id = ?"
                )
                  .bind(r.quantity, r.quantity, r.stock_item_id)
                  .run();
                await env.ADMIN_DB.prepare(
                  `INSERT INTO stock_adjustments (id, stock_item_id, change_type, quantity_change, reason)
                     VALUES (?, ?, 'sale', ?, ?)`
                )
                  .bind(makeId(), r.stock_item_id, -r.quantity, 'Store order ' + orderRef)
                  .run();
              }
              await env.ADMIN_DB.prepare(
                "INSERT INTO order_events (id, order_id, type, detail) VALUES (?, ?, 'paid', ?)"
              )
                .bind(
                  makeId(),
                  d1Order.id,
                  'Stripe ' + record.sessionId + ' · ' + (session.amount_total || 0) + ' cents'
                )
                .run();
              try {
                const items = await env.ADMIN_DB.prepare(
                  'SELECT * FROM order_items WHERE order_id = ?'
                )
                  .bind(d1Order.id)
                  .all();
                const mail = await sendStoreOrderConfirmation(
                  env,
                  env.ORDERS,
                  { ...d1Order, total_cents: session.amount_total || d1Order.total_cents },
                  items.results
                );
                if (mail && !mail.sent && mail.reason !== 'no_email') {
                  await opsAlert(
                    env,
                    env.ORDERS,
                    'Order confirmation email failed',
                    'Order ' + orderRef + ': ' + (mail.reason || 'unknown')
                  );
                }
              } catch {
                /* the buyer email is best effort – the order is already recorded */
              }
            }
          }
        }

        // An abandoned Stripe session releases its holds right away; the
        // nightly job and the next checkout also release expired holds.
        if (event.type === 'checkout.session.expired') {
          const orderRef = String(
            (session && session.metadata && session.metadata.order_ref) || ''
          );
          if (orderRef && env.ADMIN_DB) {
            try {
              const reservations = await env.ADMIN_DB.prepare(
                "SELECT * FROM stock_reservations WHERE order_ref = ? AND status = 'held'"
              )
                .bind(orderRef)
                .all();
              for (const r of reservations.results || []) {
                const claim = await env.ADMIN_DB.prepare(
                  "UPDATE stock_reservations SET status = 'released' WHERE id = ? AND status = 'held'"
                )
                  .bind(r.id)
                  .run();
                if (claim.meta && claim.meta.changes > 0) {
                  await env.ADMIN_DB.prepare(
                    "UPDATE stock_items SET reserved = MAX(0, reserved - ?), updated_at = datetime('now') WHERE id = ?"
                  )
                    .bind(r.quantity, r.stock_item_id)
                    .run();
                }
              }
              // An abandoned checkout gives its discount use back (once).
              const abandoned = await env.ADMIN_DB.prepare(
                "SELECT id, discount_code, customer_email, consent_marketing FROM orders WHERE ref = ? AND payment_status != 'paid'"
              )
                .bind(orderRef)
                .first();
              if (abandoned && abandoned.discount_code) {
                const cleared = await env.ADMIN_DB.prepare(
                  'UPDATE orders SET discount_code = NULL WHERE id = ? AND discount_code = ?'
                )
                  .bind(abandoned.id, abandoned.discount_code)
                  .run();
                if (cleared.meta && cleared.meta.changes > 0) {
                  await env.ADMIN_DB.prepare(
                    'UPDATE discounts SET used_count = MAX(0, used_count - 1) WHERE code = ? COLLATE NOCASE'
                  )
                    .bind(abandoned.discount_code)
                    .run();
                }
              }
              // One reminder – only for customers who opted into marketing.
              if (
                abandoned &&
                abandoned.consent_marketing &&
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(abandoned.customer_email || ''))
              ) {
                const NL = String.fromCharCode(10);
                await sendEmail(
                  env,
                  env.ORDERS,
                  'سلتكم بانتظاركم – Alyafie eCommerce / Your cart is waiting',
                  [
                    'لم يكتمل طلبكم. يمكنكم إتمامه من المتجر:',
                    'https://alyafie.my/ecommerce/',
                    '',
                    'Your order was not completed – pick it up here:',
                    'https://alyafie.my/ecommerce/',
                    '',
                    'تجاهلوا هذه الرسالة إن لم ترغبوا بها / Ignore this email if you no longer want it.'
                  ].join(NL),
                  [abandoned.customer_email],
                  {
                    business: 'ecommerce',
                    kind: 'sales',
                    channel: 'resend',
                    replyTo: businessEmail('ecommerce', 'sales')
                  }
                );
              }
              await env.ADMIN_DB.prepare(
                "UPDATE orders SET status = 'cancelled', updated_at = datetime('now') WHERE ref = ? AND payment_status != 'paid'"
              )
                .bind(orderRef)
                .run();
              await env.ADMIN_DB.prepare(
                "INSERT INTO order_events (id, order_id, type, detail) SELECT ?, id, 'expired', 'Stripe session expired' FROM orders WHERE ref = ?"
              )
                .bind(makeId(), orderRef)
                .run();
            } catch {
              /* lazy expiry will release the holds later */
            }
          }
        }
      }
      if (env.ADMIN_DB && event && event.id) {
        await env.ADMIN_DB.prepare(
          "UPDATE webhook_events SET status = 'processed', processed_at = datetime('now') WHERE event_id = ?"
        )
          .bind(event.id)
          .run();
      }
      return json({ received: true }, 200, corsHeaders);
    } catch (err) {
      if (env.ADMIN_DB && event && event.id) {
        await env.ADMIN_DB.prepare(
          "UPDATE webhook_events SET status = 'failed', error = ? WHERE event_id = ?"
        )
          .bind(String((err && err.message) || err).slice(0, 500), event.id)
          .run()
          .catch(() => {});
      }
      // Non-2xx makes Stripe retry the same event id later.
      await opsAlert(
        env,
        env.ORDERS,
        'Stripe webhook failed',
        'Event ' +
          ((event && event.id) || '?') +
          ' (' +
          ((event && event.type) || '') +
          '): ' +
          String((err && err.message) || err).slice(0, 300),
        'group'
      );
      return json({ error: 'processing_failed' }, 500, corsHeaders);
    }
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

  // Funnel events – only the known names are counted (bounded KV keys).
  const KNOWN_EVENTS = [
    'visit',
    'package_click',
    'wizard_start',
    'pay_click',
    'order_whatsapp',
    'product_view',
    'store_checkout',
    'js_error'
  ];
  const eventMatch = path.match(/^\/api\/event\/([A-Za-z0-9_-]+)$/);
  if (eventMatch && method === 'POST') {
    const name = eventMatch[1];
    if (!KNOWN_EVENTS.includes(name)) return json({ ok: false, ignored: true }, 200, corsHeaders);
    const key = 'stat:' + name;
    const current = parseInt((await env.ORDERS.get(key)) || '0', 10);
    await env.ORDERS.put(key, String(current + 1));
    // Client-side exceptions are also raised to the ops channel, throttled to
    // one alert per hour so a bad deploy cannot flood the inbox.
    if (name === 'js_error') {
      try {
        const body = await readBody(request);
        const stamp = 'alert:js_error:' + new Date().toISOString().slice(0, 13);
        if (!(await env.ORDERS.get(stamp))) {
          await env.ORDERS.put(stamp, '1', { expirationTtl: 7200 });
          await opsAlert(
            env,
            env.ORDERS,
            'Client JS error on the website',
            String(body.message || 'unknown error').slice(0, 200) +
              ' @ ' +
              String(body.filename || '').slice(0, 200),
            'group'
          );
        }
      } catch {
        /* alerting is best effort */
      }
    }
    return json({ ok: true }, 200, corsHeaders);
  }

  // Lead capture
  if (path === '/api/lead' && method === 'POST') {
    try {
      const body = await readBody(request);
      const text = (value, max) =>
        String(value || '')
          .trim()
          .slice(0, max);
      const leadBusiness = ['travel', 'ecommerce', 'ventures', 'group'].includes(body.business)
        ? body.business
        : 'travel';
      const record = {
        name: text(body.name, 120),
        phone: text(body.phone, 40),
        email: text(body.email, 160),
        dest: text(body.dest, 120),
        notes: text(body.notes, 2000),
        marketing: !!body.marketing,
        business: leadBusiness,
        // Server-side timestamp – clients must not control report ordering.
        at: new Date().toISOString(),
        source:
          leadBusiness === 'travel' ? 'website-quote-form' : 'website-' + leadBusiness + '-form'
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
        'استفسار جديد (' + leadBusiness + ') – ' + (record.name || 'زائر'),
        [
          'استفسار جديد من الموقع (' + leadBusiness + ')',
          'الاسم: ' + record.name,
          'الجوال: ' + record.phone,
          'البريد: ' + record.email,
          'الوجهة: ' + record.dest,
          record.notes ? 'ملاحظات: ' + record.notes : '',
          'موافق على العروض: ' + (record.marketing ? 'نعم' : 'لا')
        ]
          .filter(Boolean)
          .join(NL),
        [businessEmail(leadBusiness, 'sales')],
        { business: leadBusiness, kind: 'sales' }
      );
      // Customer acknowledgement – never let it fail the lead.
      let ack = { sent: false };
      try {
        ack = await sendLeadAcknowledgement(env, env.ORDERS, record, leadBusiness);
      } catch {
        /* best effort */
      }
      return json({ ok: true, email: mail.sent, ack: ack.sent }, 200, corsHeaders);
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }
  }

  // Stats
  if (path === '/api/stats' && method === 'GET') {
    const list = await listAll(env.ORDERS, 'stat:');
    const stats = {};
    for (const k of list.keys) {
      stats[k.name.replace('stat:', '')] = parseInt((await env.ORDERS.get(k.name)) || '0', 10);
    }
    return json(stats, 200, corsHeaders);
  }

  // Public store catalogue – the storefront reads this at runtime, so a
  // product added in the admin panel appears without a redeploy.
  if (
    (path === '/api/products' || /^\/api\/products\/[A-Za-z0-9_-]+$/.test(path)) &&
    method === 'GET'
  ) {
    if (!env.ADMIN_DB) return json({ products: [] }, 200, corsHeaders);
    const slugMatch = path.match(/^\/api\/products\/([A-Za-z0-9_-]+)$/);
    // Push the text/category filters into D1 so only matching products load
    // (tag/price/rating filters still run on the payload afterwards).
    const initialSearch = String(url.searchParams.get('q') || '')
      .trim()
      .toLowerCase()
      .slice(0, 80);
    const initialCategory = String(url.searchParams.get('category') || '')
      .trim()
      .slice(0, 40);
    let productSql = "SELECT * FROM products WHERE status = 'active'";
    const productBinds = [];
    if (slugMatch) {
      productSql += ' AND slug = ?';
      productBinds.push(slugMatch[1]);
    } else {
      if (initialSearch) {
        const like = '%' + initialSearch + '%';
        productSql +=
          ' AND (lower(name_ar) LIKE ? OR lower(name_en) LIKE ? OR lower(name_ms) LIKE ?' +
          ' OR lower(description_ar) LIKE ? OR lower(description_en) LIKE ? OR lower(description_ms) LIKE ?)';
        productBinds.push(like, like, like, like, like, like);
      }
      if (initialCategory) {
        productSql += ' AND category = ?';
        productBinds.push(initialCategory);
      }
    }
    productSql += ' ORDER BY sort_order, name_en';
    const productRows = await env.ADMIN_DB.prepare(productSql)
      .bind(...productBinds)
      .all();
    const variantRows = await env.ADMIN_DB.prepare(
      `SELECT pv.*, si.name AS stock_name, si.quantity AS stock_quantity,
                si.reserved AS stock_reserved, si.low_stock_threshold AS stock_threshold
         FROM product_variants pv
         LEFT JOIN stock_items si ON si.id = pv.stock_item_id
         WHERE pv.status = 'active'
         ORDER BY pv.sort_order, pv.price_cents`
    ).all();
    const imageRows = await env.ADMIN_DB.prepare(
      'SELECT * FROM product_images ORDER BY sort_order'
    ).all();
    const reviewRows = await env.ADMIN_DB.prepare(
      "SELECT * FROM product_reviews WHERE status = 'approved' ORDER BY created_at DESC"
    ).all();
    const catalogue = productPayload(
      productRows.results,
      variantRows.results,
      imageRows.results,
      reviewRows.results
    );
    if (slugMatch) return json({ products: catalogue }, 200, corsHeaders);
    // Search terms feed the store dashboard (what people look for).
    const searchTerm = String(url.searchParams.get('q') || '')
      .trim()
      .toLowerCase()
      .slice(0, 80);
    if (searchTerm.length >= 2) await logSearchTerm(env.ORDERS, searchTerm);
    const payload = {
      ...queryProducts(catalogue, url),
      shipping: await storeShippingConfig(env.ORDERS)
    };
    const bodyText = JSON.stringify(payload);
    const etag = 'W/"' + hashText(bodyText) + '"';
    const cacheHeaders = {
      ETag: etag,
      'Cache-Control': 'public, max-age=60'
    };
    if (request.headers.get('if-none-match') === etag) {
      return new Response(null, { status: 304, headers: { ...corsHeaders, ...cacheHeaders } });
    }
    return json(payload, 200, { ...corsHeaders, ...cacheHeaders });
  }

  // Product media served from R2 (the Worker owns /api/*, so images live
  // under /api/media/). 503 until the STORE_MEDIA bucket is bound.
  if (path.startsWith('/api/media/') && method === 'GET') {
    if (!env.STORE_MEDIA) return json({ error: 'media_not_configured' }, 503, corsHeaders);
    let key;
    try {
      key = decodeURIComponent(path.slice('/api/media/'.length)).slice(0, 300);
    } catch {
      return json({ error: 'invalid_key' }, 400, corsHeaders);
    }
    if (!key || key.includes('..')) return json({ error: 'invalid_key' }, 400, corsHeaders);
    const object = await env.STORE_MEDIA.get(key);
    if (!object) return json({ error: 'not_found' }, 404, corsHeaders);
    // Only image types are ever served: a text/html or SVG object in the
    // bucket must not become same-origin script.
    const stored = (object.httpMetadata && object.httpMetadata.contentType) || '';
    const contentType = /^image\/(jpeg|png|webp|avif|gif)$/i.test(stored)
      ? stored
      : 'application/octet-stream';
    const filename = String(key.split('/').pop() || 'image').replace(/[^A-Za-z0-9._-]/g, '_');
    const headers = {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline; filename="' + filename + '"',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'Cache-Control': 'public, max-age=31536000, immutable',
      ETag: object.httpEtag || '"' + hashText(key) + '"'
    };
    if (request.headers.get('if-none-match') === headers.ETag) {
      return new Response(null, { status: 304, headers });
    }
    return object.body
      ? new Response(object.body, { status: 200, headers })
      : new Response(null, { status: 200, headers });
  }

  // Public runtime config for the static site (analytics ids only – never secrets).
  if (path === '/api/site-config' && method === 'GET') {
    const ga4 = await env.ORDERS.get('config:analytics_ga4');
    const metaPixel = await env.ORDERS.get('config:analytics_meta_pixel');
    let venturesVideos = [];
    try {
      const parsed = JSON.parse((await env.ORDERS.get('config:ventures_videos')) || '[]');
      if (Array.isArray(parsed)) venturesVideos = parsed.filter((item) => typeof item === 'string');
    } catch {
      /* malformed config – no videos */
    }
    return json({ ga4: ga4 || '', metaPixel: metaPixel || '', venturesVideos }, 200, {
      ...corsHeaders,
      'Cache-Control': 'public, max-age=300'
    });
  }

  // Store checkout – multi-item cart, server-side pricing, stock reservation.
  // Inline page content overrides – public read for one page scope.
  if (path === '/api/content' && method === 'GET') {
    if (!env.ADMIN_DB) return json({ overrides: {} }, 200, corsHeaders);
    const scope = String(url.searchParams.get('scope') || '/')
      .trim()
      .slice(0, 180);
    if (!scope.startsWith('/') || scope.includes('..')) {
      return json({ error: 'invalid_scope' }, 400, corsHeaders);
    }
    const rows = await env.ADMIN_DB.prepare(
      'SELECT selector, kind, value FROM content_overrides WHERE scope = ?'
    )
      .bind(scope)
      .all();
    const overrides = {};
    for (const row of rows.results || []) overrides[row.selector] = row.value;
    return json({ scope, overrides }, 200, { ...corsHeaders, 'Cache-Control': 'no-store' });
  }

  // Travel content reviews (hotels, attractions, restaurants, malls, cities,
  // destinations). Public read returns approved reviews only; submissions are
  // rate-limited, validated and stored as pending for admin moderation.
  const TRAVEL_REVIEW_TYPES = ['destination', 'city', 'hotel', 'attraction', 'restaurant', 'mall'];
  if (path === '/api/reviews' && method === 'GET') {
    if (!env.ADMIN_DB) return json({ reviews: [] }, 200, corsHeaders);
    const entityType = String(url.searchParams.get('entity_type') || '').trim();
    const entityId = String(url.searchParams.get('entity_id') || '')
      .trim()
      .slice(0, 80);
    if (!TRAVEL_REVIEW_TYPES.includes(entityType) || !/^[a-z0-9-]{1,80}$/.test(entityId)) {
      return json({ error: 'invalid_entity' }, 400, corsHeaders);
    }
    const rows = await env.ADMIN_DB.prepare(
      "SELECT id, name, rating, comment, created_at FROM travel_reviews WHERE entity_type = ? AND entity_id = ? AND status = 'approved' ORDER BY created_at DESC LIMIT 50"
    )
      .bind(entityType, entityId)
      .all();
    return json({ reviews: rows.results || [] }, 200, {
      ...corsHeaders,
      'Cache-Control': 'no-store'
    });
  }

  if (path === '/api/reviews' && method === 'POST') {
    if (!env.ADMIN_DB) return json({ error: 'reviews_not_configured' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      // Honeypot: silently accept bot submissions without storing them.
      if (body.website) return json({ ok: true }, 200, corsHeaders);
      const entityType = String(body.entity_type || '').trim();
      const entityId = String(body.entity_id || '')
        .trim()
        .slice(0, 80);
      const name = String(body.name || '')
        .trim()
        .slice(0, 80);
      const comment = String(body.comment || '')
        .trim()
        .slice(0, 1200);
      const rating = parseInt(body.rating, 10);
      const locale = ['ar', 'en', 'ms'].includes(body.locale) ? body.locale : 'ar';
      if (
        !TRAVEL_REVIEW_TYPES.includes(entityType) ||
        !/^[a-z0-9-]{1,80}$/.test(entityId) ||
        name.length < 2 ||
        comment.length < 2 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
      ) {
        return json({ error: 'invalid_review' }, 400, corsHeaders);
      }
      const id = makeId();
      await env.ADMIN_DB.prepare(
        `INSERT INTO travel_reviews (id, entity_type, entity_id, name, rating, comment, locale, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
      )
        .bind(id, entityType, entityId, name, rating, comment, locale)
        .run();
      return json({ ok: true, id }, 200, corsHeaders);
    } catch {
      return json({ error: 'invalid_payload' }, 400, corsHeaders);
    }
  }

  if (path === '/api/store/checkout' && method === 'POST') {
    if (!env.ADMIN_DB) return json({ error: 'store_not_configured' }, 503, corsHeaders);
    const body = await readBody(request);
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
    const merged = new Map();
    for (const raw of rawItems) {
      const variantId = String((raw && raw.variantId) || '')
        .trim()
        .slice(0, 40);
      const quantity = parseInt((raw && raw.quantity) || '1', 10);
      if (!variantId || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        return json({ error: 'invalid_item' }, 400, corsHeaders);
      }
      // The cap is per variant across the whole cart – checking each line
      // before merging would let 20 lines of 10 through.
      const total = (merged.get(variantId) || 0) + quantity;
      if (total > 10) return json({ error: 'invalid_item' }, 400, corsHeaders);
      merged.set(variantId, total);
    }
    if (!merged.size) return json({ error: 'empty_cart' }, 400, corsHeaders);
    const email = String(body.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 160);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: 'invalid_email' }, 400, corsHeaders);
    }
    const phone = String(body.phone || '')
      .trim()
      .slice(0, 40);
    // Blocked customers cannot start a checkout.
    if (email) {
      const customerFlag = await env.ADMIN_DB.prepare(
        'SELECT blocked FROM customer_flags WHERE email = ?'
      )
        .bind(email)
        .first();
      if (customerFlag && customerFlag.blocked) {
        return json({ error: 'customer_blocked' }, 403, corsHeaders);
      }
    }
    const discountCode = normalizeDiscountCode(body.discountCode);
    const marketingConsent = body.marketing === true;

    // Expired holds from abandoned checkouts are released first.
    await releaseExpiredReservations(env.ADMIN_DB);

    // Prices and names always come from D1 – never from the browser.
    const picked = [];
    for (const [variantId, quantity] of merged) {
      const row = await env.ADMIN_DB.prepare(
        `SELECT pv.id, pv.product_id, pv.name_ar, pv.name_en, pv.price_cents, pv.stock_item_id,
                  p.name_ar AS product_name_ar, p.name_en AS product_name_en, p.sample
           FROM product_variants pv JOIN products p ON p.id = pv.product_id
           WHERE pv.id = ? AND pv.status = 'active' AND p.status = 'active'`
      )
        .bind(variantId)
        .first();
      if (!row) return json({ error: 'unknown_item', item: variantId }, 400, corsHeaders);
      // Demo items (and anything flagged unavailable) never reach payment.
      if (row.sample) return json({ error: 'item_unavailable', item: variantId }, 409, corsHeaders);
      picked.push({ ...row, quantity });
    }
    const subtotal = picked.reduce((sum, p) => sum + p.price_cents * p.quantity, 0);
    if (subtotal <= 0) return json({ error: 'invalid_amount' }, 400, corsHeaders);
    const shippingConfig = await storeShippingConfig(env.ORDERS);

    // Discount: validated against D1, then one use is claimed atomically so
    // two concurrent checkouts cannot overuse a code.
    let discountRow = null;
    let discountAmount = 0;
    if (discountCode) {
      const applied = await findValidDiscount(env.ADMIN_DB, discountCode, subtotal);
      if (applied.error) return json({ error: applied.error }, 400, corsHeaders);
      discountRow = applied.discount;
      discountAmount = applied.amount;
      const claim = await env.ADMIN_DB.prepare(
        'UPDATE discounts SET used_count = used_count + 1 WHERE id = ? AND (max_uses IS NULL OR used_count < max_uses)'
      )
        .bind(discountRow.id)
        .run();
      if (!claim || !claim.meta || claim.meta.changes === 0) {
        return json({ error: 'discount_exhausted' }, 409, corsHeaders);
      }
    }
    const taxedAmount = Math.max(subtotal - discountAmount, 0);
    // Optional SST: a rate set in the admin adds a tax line (0 = none).
    const taxRate = Math.min(
      Math.max(parseFloat((await env.ORDERS.get('config:store_tax_rate')) || '0') || 0, 0),
      100
    );
    const taxAmount = taxRate > 0 ? Math.round((taxedAmount * taxRate) / 100) : 0;
    const payable = taxedAmount + taxAmount;

    // Order row first (pending) – the webhook moves it to paid.
    let ref = newOrderRef();
    let orderId = makeId();
    let inserted = false;
    for (let attempt = 0; attempt < 3 && !inserted; attempt++) {
      try {
        await env.ADMIN_DB.prepare(
          `INSERT INTO orders (id, ref, business, status, payment_status, subtotal_cents, discount_cents, tax_cents, total_cents, discount_code, consent_marketing, customer_email, customer_phone)
             VALUES (?, ?, 'ecommerce', 'pending', 'unpaid', ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            orderId,
            ref,
            subtotal,
            discountAmount,
            taxAmount,
            payable,
            discountCode || null,
            marketingConsent ? 1 : 0,
            email || null,
            phone || null
          )
          .run();
        inserted = true;
      } catch {
        ref = newOrderRef();
        orderId = makeId();
      }
    }
    if (!inserted) {
      if (discountRow) {
        await env.ADMIN_DB.prepare(
          'UPDATE discounts SET used_count = MAX(0, used_count - 1) WHERE id = ?'
        )
          .bind(discountRow.id)
          .run();
      }
      return json({ error: 'order_create_failed' }, 500, corsHeaders);
    }
    for (const p of picked) {
      await env.ADMIN_DB.prepare(
        `INSERT INTO order_items (id, order_id, product_id, variant_id, stock_item_id, name_snapshot, sku_snapshot, unit_price_cents, quantity, line_total_cents)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          makeId(),
          orderId,
          p.product_id,
          p.id,
          p.stock_item_id,
          [p.product_name_ar, p.name_ar].filter(Boolean).join(' – ') || p.id,
          p.id,
          p.price_cents,
          p.quantity,
          p.price_cents * p.quantity
        )
        .run();
    }

    // Reserve stock atomically per line; any failure rolls everything back.
    const held = [];
    // Undo everything a failed checkout did: holds, discount use, order row.
    const rollback = async () => {
      for (const h of held) {
        await env.ADMIN_DB.prepare(
          'UPDATE stock_items SET reserved = MAX(0, reserved - ?) WHERE id = ?'
        )
          .bind(h.quantity, h.stockItemId)
          .run();
        await env.ADMIN_DB.prepare("UPDATE stock_reservations SET status = 'released' WHERE id = ?")
          .bind(h.id)
          .run();
      }
      if (discountRow) {
        await env.ADMIN_DB.prepare(
          'UPDATE discounts SET used_count = MAX(0, used_count - 1) WHERE id = ?'
        )
          .bind(discountRow.id)
          .run();
      }
      await env.ADMIN_DB.prepare(
        "UPDATE orders SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?"
      )
        .bind(orderId)
        .run();
    };
    let failedItem = '';
    for (const p of picked) {
      if (!p.stock_item_id) continue;
      const upd = await env.ADMIN_DB.prepare(
        "UPDATE stock_items SET reserved = reserved + ?, updated_at = datetime('now') WHERE id = ? AND quantity - reserved >= ?"
      )
        .bind(p.quantity, p.stock_item_id, p.quantity)
        .run();
      if (!upd || !upd.meta || upd.meta.changes === 0) {
        failedItem = p.id;
        break;
      }
      const reservationId = makeId();
      await env.ADMIN_DB.prepare(
        "INSERT INTO stock_reservations (id, stock_item_id, order_ref, quantity, status, expires_at) VALUES (?, ?, ?, ?, 'held', datetime('now', '+35 minutes'))"
      )
        .bind(reservationId, p.stock_item_id, ref, p.quantity)
        .run();
      held.push({ id: reservationId, stockItemId: p.stock_item_id, quantity: p.quantity });
    }
    if (failedItem) {
      await rollback();
      return json({ error: 'out_of_stock', item: failedItem }, 409, corsHeaders);
    }

    let stripeKey = await stripeKeyForBusiness(env, env.ORDERS, 'ecommerce');
    if (!stripeKey) {
      // No payment provider – undo the order and its holds.
      await rollback();
      return json({ error: 'checkout_not_configured' }, 503, corsHeaders);
    }

    const form = new URLSearchParams();
    form.set('mode', 'payment');
    form.set(
      'success_url',
      'https://northstars.my/ecommerce/order/?session_id={CHECKOUT_SESSION_ID}'
    );
    form.set('cancel_url', 'https://northstars.my/ecommerce/');
    form.set('client_reference_id', ref);
    if (email) form.set('customer_email', email);
    form.set('phone_number_collection[enabled]', 'true');
    form.set('metadata[order_ref]', ref);
    form.set('metadata[business]', 'ecommerce');
    form.set('expires_at', String(Math.floor(Date.now() / 1000) + 31 * 60));
    const shipCountries = [
      'MY',
      'SA',
      'AE',
      'QA',
      'KW',
      'BH',
      'OM',
      'JO',
      'EG',
      'TR',
      'SG',
      'ID',
      'TH',
      'BN',
      'PK',
      'BD',
      'IN',
      'LK',
      'CN',
      'JP',
      'KR',
      'AU',
      'NZ',
      'GB',
      'US',
      'CA',
      'DE',
      'FR',
      'NL',
      'BE',
      'IT',
      'ES',
      'SE',
      'NO',
      'DK',
      'CH',
      'AT',
      'IE',
      'PT',
      'PL',
      'ZA',
      'BR',
      'MX',
      'PH',
      'VN',
      'HK',
      'TW',
      'KZ',
      'UZ',
      'MA',
      'TN',
      'DZ',
      'LB',
      'IQ',
      'YE',
      'SD',
      'NG',
      'KE',
      'ET'
    ];
    shipCountries.forEach((code, i) => {
      form.set(`shipping_address_collection[allowed_countries][${i}]`, code);
    });
    const shippingOptions =
      subtotal >= shippingConfig.freeOver
        ? [{ name: 'شحن مجاني / Free shipping', amount: 0 }]
        : [
            { name: 'توصيل ماليزيا / Malaysia delivery', amount: shippingConfig.my },
            { name: 'شحن دولي / International shipping', amount: shippingConfig.intl }
          ];
    shippingOptions.forEach((option, i) => {
      form.set(`shipping_options[${i}][shipping_rate_data][type]`, 'fixed_amount');
      form.set(
        `shipping_options[${i}][shipping_rate_data][fixed_amount][amount]`,
        String(option.amount)
      );
      form.set(`shipping_options[${i}][shipping_rate_data][fixed_amount][currency]`, 'myr');
      form.set(`shipping_options[${i}][shipping_rate_data][display_name]`, option.name);
    });
    picked.forEach((p, i) => {
      form.set(`line_items[${i}][quantity]`, String(p.quantity));
      form.set(`line_items[${i}][price_data][currency]`, 'myr');
      form.set(`line_items[${i}][price_data][unit_amount]`, String(p.price_cents));
      form.set(
        `line_items[${i}][price_data][product_data][name]`,
        ([p.product_name_ar, p.name_ar].filter(Boolean).join(' – ') || p.id).slice(0, 250)
      );
    });
    if (taxAmount > 0) {
      const taxIndex = picked.length;
      form.set(`line_items[${taxIndex}][quantity]`, '1');
      form.set(`line_items[${taxIndex}][price_data][currency]`, 'myr');
      form.set(`line_items[${taxIndex}][price_data][unit_amount]`, String(taxAmount));
      form.set(`line_items[${taxIndex}][price_data][product_data][name]`, 'SST (' + taxRate + '%)');
    }

    // A discount becomes a one-off Stripe coupon so the session total
    // matches our payable amount exactly.
    if (discountAmount > 0) {
      const couponForm = new URLSearchParams();
      couponForm.set('amount_off', String(discountAmount));
      couponForm.set('currency', 'myr');
      couponForm.set('duration', 'once');
      couponForm.set('name', 'Discount ' + discountCode);
      let couponData = {};
      let couponOk = false;
      try {
        const couponRes = await fetchT('https://api.stripe.com/v1/coupons', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + stripeKey,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: couponForm.toString()
        });
        couponData = await couponRes.json().catch(() => ({}));
        couponOk = couponRes.ok;
      } catch {
        /* network error – couponOk stays false */
      }
      if (!couponOk || !couponData.id) {
        await rollback();
        return json({ error: 'stripe_error', detail: 'coupon_failed' }, 502, corsHeaders);
      }
      form.set('discounts[0][coupon]', couponData.id);
    }

    let data = {};
    let ok = false;
    try {
      const res = await fetchT('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + stripeKey,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: form.toString()
      });
      data = await res.json().catch(() => ({}));
      ok = res.ok;
    } catch {
      /* network error – treated as an unsuccessful session */
    }
    if (!ok || !data.url) {
      await rollback();
      return json(
        { error: 'stripe_error', detail: (data.error && data.error.message) || '' },
        502,
        corsHeaders
      );
    }
    await env.ADMIN_DB.prepare(
      "UPDATE orders SET stripe_session_id = ?, updated_at = datetime('now') WHERE id = ?"
    )
      .bind(data.id, orderId)
      .run();
    await env.ADMIN_DB.prepare(
      "UPDATE stock_reservations SET stripe_session_id = ? WHERE order_ref = ? AND status = 'held'"
    )
      .bind(data.id, ref)
      .run();
    await env.ADMIN_DB.prepare(
      "INSERT INTO order_events (id, order_id, type, detail) VALUES (?, ?, 'created', ?)"
    )
      .bind(makeId(), orderId, 'Checkout session ' + data.id)
      .run();
    await bump(env.ORDERS, 'stat:store_checkout');
    return json(
      {
        url: data.url,
        id: data.id,
        ref,
        subtotal,
        discount: discountAmount,
        total: payable,
        currency: 'myr'
      },
      200,
      corsHeaders
    );
  }

  // Buyer order tracking: by Stripe session id (the post-payment redirect)
  // or by order reference + email.
  const storeSessionMatch = path.match(/^\/api\/store\/order\/session\/([A-Za-z0-9_-]+)$/);
  const storeOrderMatch = path.match(/^\/api\/store\/order\/([A-Za-z0-9_-]+)$/);
  if ((storeSessionMatch || storeOrderMatch) && method === 'GET') {
    if (!env.ADMIN_DB) return json({ error: 'not_found' }, 404, corsHeaders);
    let order;
    if (storeSessionMatch) {
      order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE stripe_session_id = ?')
        .bind(storeSessionMatch[1])
        .first();
    } else {
      const email = String(url.searchParams.get('email') || '')
        .trim()
        .toLowerCase();
      order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE ref = ?')
        .bind(storeOrderMatch[1])
        .first();
      if (order && (!email || email !== String(order.customer_email || '').toLowerCase())) {
        return json({ error: 'email_mismatch' }, 403, corsHeaders);
      }
    }
    if (!order) return json({ error: 'not_found' }, 404, corsHeaders);
    const items = await env.ADMIN_DB.prepare(
      'SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid'
    )
      .bind(order.id)
      .all();
    const shipments = await env.ADMIN_DB.prepare(
      'SELECT * FROM shipments WHERE order_id = ? ORDER BY created_at DESC'
    )
      .bind(order.id)
      .all();
    const returnRows = await env.ADMIN_DB.prepare(
      `SELECT r.id, r.status, r.quantity, r.reason_code, r.created_at, oi.name_snapshot
         FROM returns r LEFT JOIN order_items oi ON oi.id = r.order_item_id
         WHERE r.order_id = ? ORDER BY r.created_at DESC`
    )
      .bind(order.id)
      .all();
    // Buyer view: internal staff notes and Stripe refund ids stay in the
    // admin API. The session id sits in the success URL, so it is treated as
    // a bearer secret and must not expose staff-only data.
    const buyer = orderPayload(order, items.results, [], shipments.results);
    delete buyer.notes;
    delete buyer.refundId;
    return json(
      {
        order: {
          ...buyer,
          returns: (returnRows.results || []).map((r) => ({
            id: r.id,
            status: r.status,
            quantity: r.quantity,
            reasonCode: r.reason_code,
            itemName: r.name_snapshot || '',
            at: isoTime(r.created_at)
          }))
        }
      },
      200,
      corsHeaders
    );
  }

  // Buyer-initiated return request (verified by order ref + email).
  const storeReturnMatch = path.match(/^\/api\/store\/order\/([A-Za-z0-9_-]+)\/return$/);
  if (storeReturnMatch && method === 'POST') {
    if (!env.ADMIN_DB) return json({ error: 'not_found' }, 404, corsHeaders);
    const body = await readBody(request);
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE ref = ?')
      .bind(storeReturnMatch[1])
      .first();
    if (!order) return json({ error: 'not_found' }, 404, corsHeaders);
    if (!email || email !== String(order.customer_email || '').toLowerCase()) {
      return json({ error: 'email_mismatch' }, 403, corsHeaders);
    }
    if (order.payment_status !== 'paid') return json({ error: 'order_not_paid' }, 409, corsHeaders);
    const itemId = String(body.itemId || '').trim();
    const item = await env.ADMIN_DB.prepare(
      'SELECT * FROM order_items WHERE id = ? AND order_id = ?'
    )
      .bind(itemId, order.id)
      .first();
    if (!item) return json({ error: 'item_not_found' }, 404, corsHeaders);
    const quantity = Math.min(Math.max(parseInt(body.quantity || '1', 10) || 1, 1), item.quantity);
    const reasonCode = ['damaged', 'wrong_item', 'not_received', 'changed_mind', 'other'].includes(
      String(body.reasonCode)
    )
      ? String(body.reasonCode)
      : 'other';
    const already = await env.ADMIN_DB.prepare(
      "SELECT COALESCE(SUM(quantity), 0) AS q FROM returns WHERE order_item_id = ? AND status != 'rejected'"
    )
      .bind(itemId)
      .first();
    if (already && Number(already.q) + quantity > item.quantity) {
      return json({ error: 'return_quantity_exceeded' }, 409, corsHeaders);
    }
    const returnId = makeId();
    await env.ADMIN_DB.prepare(
      `INSERT INTO returns (id, order_id, order_item_id, reason_code, reason, quantity, requested_by_email)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        returnId,
        order.id,
        itemId,
        reasonCode,
        String(body.reason || '').slice(0, 500),
        quantity,
        email
      )
      .run();
    await env.ADMIN_DB.prepare(
      "INSERT INTO order_events (id, order_id, type, detail) VALUES (?, ?, 'return_requested', ?)"
    )
      .bind(makeId(), order.id, quantity + ' × ' + item.name_snapshot + ' (' + reasonCode + ')')
      .run();
    await opsAlert(
      env,
      env.ORDERS,
      'Return requested – ' + order.ref,
      'Customer ' +
        email +
        ' requested a return: ' +
        quantity +
        ' × ' +
        item.name_snapshot +
        ' (' +
        reasonCode +
        ')'
    );
    return json({ ok: true, id: returnId }, 200, corsHeaders);
  }

  // Customer review – only for a paid order that contains the product.
  const reviewMatch = path.match(/^\/api\/products\/([A-Za-z0-9_-]+)\/reviews$/);
  if (reviewMatch && method === 'POST') {
    if (!env.ADMIN_DB) return json({ error: 'not_found' }, 404, corsHeaders);
    const body = await readBody(request);
    const orderRef = String(body.orderRef || '')
      .trim()
      .slice(0, 40);
    const email = String(body.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 160);
    const rating = parseInt(body.rating, 10);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return json({ error: 'invalid_rating' }, 400, corsHeaders);
    }
    const product = await env.ADMIN_DB.prepare(
      "SELECT id FROM products WHERE id = ? AND status = 'active'"
    )
      .bind(reviewMatch[1])
      .first();
    if (!product) return json({ error: 'product_not_found' }, 404, corsHeaders);
    const order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE ref = ?')
      .bind(orderRef)
      .first();
    if (!order || !email || String(order.customer_email || '').toLowerCase() !== email) {
      return json({ error: 'order_not_found' }, 404, corsHeaders);
    }
    if (order.payment_status !== 'paid') return json({ error: 'order_not_paid' }, 409, corsHeaders);
    const bought = await env.ADMIN_DB.prepare(
      'SELECT id FROM order_items WHERE order_id = ? AND product_id = ?'
    )
      .bind(order.id, product.id)
      .first();
    if (!bought) return json({ error: 'not_purchased' }, 403, corsHeaders);
    const existing = await env.ADMIN_DB.prepare(
      'SELECT id FROM product_reviews WHERE order_id = ? AND product_id = ?'
    )
      .bind(order.id, product.id)
      .first();
    if (existing) return json({ error: 'already_reviewed' }, 409, corsHeaders);
    await env.ADMIN_DB.prepare(
      `INSERT INTO product_reviews (id, product_id, order_id, customer_email, rating, title, body)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        makeId(),
        product.id,
        order.id,
        email,
        rating,
        String(body.title || '').slice(0, 120),
        String(body.body || '').slice(0, 2000)
      )
      .run();
    return json({ ok: true, pending: true }, 200, corsHeaders);
  }

  // Magic-link access to past orders: no passwords, no accounts. The answer
  // never reveals whether the email has orders (no account enumeration).
  if (path === '/api/store/account/magic-link' && method === 'POST') {
    const body = await readBody(request);
    const email = String(body.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 160);
    if (env.ADMIN_DB && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      try {
        const hasOrders = await env.ADMIN_DB.prepare(
          'SELECT id FROM orders WHERE lower(customer_email) = ? LIMIT 1'
        )
          .bind(email)
          .first();
        if (hasOrders) {
          // One magic link per address per two minutes (inbox flooding).
          const cooldownKey = 'ml_cd:' + email;
          if (await env.ORDERS.get(cooldownKey)) return json({ ok: true }, 200, corsHeaders);
          const token = crypto.randomUUID() + crypto.randomUUID();
          const tokenHash = await sha256Hex(token);
          const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
          await env.ADMIN_DB.prepare(
            'INSERT INTO account_tokens (id, email, token_hash, expires_at) VALUES (?, ?, ?, ?)'
          )
            .bind(makeId(), email, tokenHash, expires)
            .run();
          const link =
            'https://alyafie.my/ecommerce/account/?token=' + encodeURIComponent(token);
          const NL = String.fromCharCode(10);
          await sendEmail(
            env,
            env.ORDERS,
            'رابط الدخول إلى طلباتكم – Alyafie eCommerce / Sign-in link',
            [
              'مرحبًا،',
              '',
              'اضغطوا على الرابط لعرض طلباتكم (صالح ١٥ دقيقة، ولمرة واحدة):',
              link,
              '',
              'Hello,',
              '',
              'Use this link to see your orders (valid 15 minutes, single use):',
              link,
              '',
              'إن لم تطلبوا هذا الرابط، تجاهلوا هذه الرسالة.',
              'If you did not request this link, ignore this email.'
            ].join(NL),
            [email],
            {
              business: 'ecommerce',
              kind: 'info',
              channel: 'resend',
              replyTo: businessEmail('ecommerce', 'sales')
            }
          );
          await env.ORDERS.put(cooldownKey, '1', { expirationTtl: 120 });
        }
      } catch {
        /* the email is best effort – the answer stays identical */
      }
    }
    return json({ ok: true }, 200, corsHeaders);
  }

  // Exchanges a magic-link token (single use, 15 min) for the order list.
  if (path === '/api/store/account/orders' && method === 'GET') {
    if (!env.ADMIN_DB) return json({ error: 'invalid_token' }, 401, corsHeaders);
    const token = String(url.searchParams.get('token') || '')
      .trim()
      .slice(0, 200);
    if (!token) return json({ error: 'invalid_token' }, 401, corsHeaders);
    const tokenHash = await sha256Hex(token);
    const row = await env.ADMIN_DB.prepare(
      "SELECT * FROM account_tokens WHERE token_hash = ? AND used_at IS NULL AND datetime(expires_at) > datetime('now')"
    )
      .bind(tokenHash)
      .first();
    if (!row) return json({ error: 'invalid_token' }, 401, corsHeaders);
    const claim = await env.ADMIN_DB.prepare(
      "UPDATE account_tokens SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL"
    )
      .bind(row.id)
      .run();
    if (!claim.meta || claim.meta.changes === 0) {
      return json({ error: 'invalid_token' }, 401, corsHeaders);
    }
    const orderList = await env.ADMIN_DB.prepare(
      `SELECT ref, status, payment_status, fulfillment_status, total_cents, currency, created_at
         FROM orders WHERE lower(customer_email) = ? ORDER BY created_at DESC LIMIT 50`
    )
      .bind(row.email)
      .all();
    return json({ email: row.email, orders: orderList.results }, 200, corsHeaders);
  }

  // "Notify me when it is back in stock" – stored here, emailed by the cron.
  if (path === '/api/store/notify-me' && method === 'POST') {
    const body = await readBody(request);
    const variantId = String(body.variantId || '')
      .trim()
      .slice(0, 40);
    const email = String(body.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 160);
    if (env.ADMIN_DB && variantId && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      try {
        // Only a real, active variant may be watched – otherwise anything
        // could be stored and later mailed ("in stock" notifications).
        const variant = await env.ADMIN_DB.prepare(
          'SELECT id FROM product_variants WHERE id = ? AND status = ?'
        )
          .bind(variantId, 'active')
          .first();
        if (!variant) return json({ ok: true }, 200, corsHeaders);
        await env.ADMIN_DB.prepare(
          'INSERT OR IGNORE INTO stock_notifications (id, variant_id, email) VALUES (?, ?, ?)'
        )
          .bind(makeId(), variantId, email)
          .run();
      } catch {
        /* the answer is the same either way */
      }
    }
    return json({ ok: true }, 200, corsHeaders);
  }

  // Newsletter opt-in – stored once, an unsubscribed address stays out.
  if (path === '/api/store/newsletter' && method === 'POST') {
    const body = await readBody(request);
    const email = String(body.email || '')
      .trim()
      .toLowerCase()
      .slice(0, 160);
    const locale = ['ar', 'en', 'ms'].includes(body.locale) ? body.locale : '';
    if (env.ADMIN_DB && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      try {
        await env.ADMIN_DB.prepare(
          'INSERT OR IGNORE INTO newsletter_subscribers (email, locale, source) VALUES (?, ?, ?)'
        )
          .bind(email, locale || null, 'store')
          .run();
      } catch {
        /* the answer is the same either way */
      }
    }
    return json({ ok: true }, 200, corsHeaders);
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

  // First-party analytics collector: accepts one event or a small batch,
  // stores it in D1 (events + session upsert) and mirrors the legacy daily
  // funnel counters in KV. No IP address or personal data is stored.
  if (path === '/api/collect' && method === 'POST') {
    // Batches of 20 events are a few KB; anything bigger is abuse.
    const declaredSize = parseInt(request.headers.get('content-length') || '0', 10);
    if (declaredSize > 65536) return json({ error: 'payload_too_large' }, 413, corsHeaders);
    let body;
    try {
      body = await readBody(request);
    } catch {
      body = {};
    }
    const list = Array.isArray(body.events)
      ? body.events.slice(0, ANALYTICS_BATCH_MAX)
      : body && body.event
        ? [body]
        : [];
    if (!list.length) return json({ error: 'missing event' }, 400, corsHeaders);
    if (!env.ADMIN_DB) return json({ ok: true, stored: 0 }, 200, corsHeaders);
    const result = await collectAnalyticsEvents(env, request, list);
    return json({ ok: true, stored: result.stored }, 200, corsHeaders);
  }

  // Dynamic Stripe Checkout
  if (path === '/api/checkout' && method === 'POST') {
    let body = {};
    try {
      body = await readBody(request);
    } catch {
      /* ignore */
    }

    // Cloudflare Turnstile verification for checkout (strict when a token is present).
    const turnstileToken = String(body.turnstile_token || '').trim();
    const turnstileSecret =
      typeof env.TURNSTILE_SECRET_KEY !== 'undefined' ? env.TURNSTILE_SECRET_KEY : '';
    if (turnstileSecret && turnstileToken) {
      let verifyData;
      try {
        const verifyRes = await fetchT('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body:
            'secret=' +
            encodeURIComponent(turnstileSecret) +
            '&response=' +
            encodeURIComponent(turnstileToken) +
            '&remoteip=' +
            encodeURIComponent(clientIP(request))
        });
        verifyData = await verifyRes.json();
      } catch {
        return json({ error: 'turnstile_failed' }, 403, corsHeaders);
      }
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
    } else if (turnstileSecret && env.TURNSTILE_REQUIRED === '1') {
      return json({ error: 'turnstile_required' }, 403, corsHeaders);
    }

    const pkgId = String(body.pkgId || '').slice(0, 40);
    const ref = String(body.ref || '').slice(0, 40);
    const mode = body.mode === 'deposit' ? 'deposit' : 'full';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || '')) ? String(body.date) : '';
    const addons = Array.isArray(body.addons)
      ? body.addons.slice(0, 10).map((a) => String(a).slice(0, 40))
      : [];

    const stripeKey = await stripeKeyFor(env, env.ORDERS, pkgId);
    const priceRaw = await env.ORDERS.get('config:price_map');
    if (!stripeKey || !priceRaw)
      return json({ error: 'checkout_not_configured' }, 503, corsHeaders);
    const map = JSON.parse(priceRaw);
    const base =
      map.packages && Object.prototype.hasOwnProperty.call(map.packages, pkgId)
        ? map.packages[pkgId]
        : undefined;
    if (!base) return json({ error: 'unknown_package' }, 400, corsHeaders);

    // Stock check via D1 – one booking consumes one unit of the package.
    if (env.ADMIN_DB) {
      try {
        const stock = await env.ADMIN_DB.prepare(
          'SELECT quantity, reserved FROM stock_items WHERE id = ?'
        )
          .bind(pkgId)
          .first();
        if (stock && stock.quantity - stock.reserved < 1) {
          return json({ error: 'out_of_stock' }, 409, corsHeaders);
        }
      } catch {
        /* stock check failure – allow checkout */
      }
    }

    let mult = 1;
    // Standalone services are never seasonal (same rule as the client);
    // only travel packages get the seasonal multiplier.
    if (base >= 50 && !pkgId.startsWith('services-')) {
      const season = (map.seasons || []).find(function (s) {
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
      if (season && Number(season.multiplier) > 0) mult = Number(season.multiplier);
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
    // Collect the customer's phone at checkout so orders can be matched
    // to customers by phone number as well as email.
    form.set('phone_number_collection[enabled]', 'true');
    if (body.phone) form.set('metadata[phone]', String(body.phone).slice(0, 40));
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', 'myr');
    form.set('line_items[0][price_data][unit_amount]', String(Math.round(amount * 100)));
    form.set(
      'line_items[0][price_data][product_data][name]',
      name_ + (mode === 'deposit' ? ' (دفعة حجز)' : '')
    );
    form.set('metadata[package_id]', pkgId + ':' + mode);
    form.set('metadata[travel_date]', date);
    if (addons.length) form.set('metadata[addons]', addons.join(',').slice(0, 500));

    const res = await fetchT('https://api.stripe.com/v1/checkout/sessions', {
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
      const destination = String(body.destination || '')
        .trim()
        .slice(0, 100);
      const days = Math.min(Math.max(parseInt(body.days || '0', 10) || 0, 0), 30);
      const budget = Math.min(Math.max(parseInt(body.budget || '0', 10) || 0, 0), 1000000);
      const interests = (
        Array.isArray(body.interests)
          ? body.interests
              .slice(0, 12)
              .map((s) => String(s).slice(0, 40))
              .join(', ')
          : String(body.interests || '')
      ).slice(0, 200);
      const travelers = Math.min(Math.max(parseInt(body.travelers || '1', 10) || 1, 1), 30);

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

      try {
        await bump(env.ORDERS, 'stat:ai_itinerary_request');
      } catch {
        /* counter optional */
      }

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

  // ---------- Chin-Chao server fallback (Workers AI) ----------
  // Used only when the in-browser WebGPU model is unavailable or stalls.
  // No external API key: the Workers AI binding is used directly.
  if (path === '/api/chin-chao' && method === 'POST') {
    if (!env.AI) return json({ error: 'ai_not_configured' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      const raw = Array.isArray(body.messages) ? body.messages : [];
      const clean = raw
        .filter((m) => m && typeof m.content === 'string')
        .map((m) => ({
          role: ['system', 'assistant', 'user'].includes(m.role) ? m.role : 'user',
          content: String(m.content).slice(0, 4000)
        }));
      // Keep the system prompt even in long conversations; only the turns are
      // trimmed (the old code dropped the system message after 12 messages).
      const system = clean
        .filter((m) => m.role === 'system')
        .map((m) => m.content)
        .join('\n\n')
        .slice(0, 8000);
      const turns = clean.filter((m) => m.role !== 'system').slice(-10);
      if (!turns.length) return json({ error: 'missing_messages' }, 400, corsHeaders);
      const messages = system ? [{ role: 'system', content: system }, ...turns] : turns;
      const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages,
        max_tokens: 300,
        temperature: 0.2
      });
      // Counting is best-effort: never fail a valid reply because KV is down.
      try {
        await bump(env.ORDERS, 'stat:ai_chin_chao');
      } catch {
        /* counter optional */
      }
      return json(
        { ok: true, reply: String((response && response.response) || '').trim() },
        200,
        corsHeaders
      );
    } catch (err) {
      return json({ error: 'ai_error', detail: String(err).slice(0, 200) }, 502, corsHeaders);
    }
  }

  // ---------- Customer accounts (email + password, optional) ----------
  // Cookie-based sessions (HttpOnly, Secure, SameSite=Lax, 30 days).
  // Browsing and checkout stay open to guests; accounts are optional.

  /** Parse Cookie header into a dict. */
  function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;
    for (const part of String(cookieHeader).split(';')) {
      const eq = part.indexOf('=');
      if (eq > 0) {
        cookies[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
      }
    }
    return cookies;
  }

  /** Session cookie name. */
  function customerSessionCookieName() {
    return CUSTOMER_SESSION_COOKIE;
  }

  // Bounds on credential input: keeps PBKDF2 work and D1 rows predictable.
  const MAX_PASSWORD_LENGTH = 200;
  const MAX_EMAIL_LENGTH = 254;
  function validCustomerEmail(email) {
    return (
      typeof email === 'string' &&
      email.length <= MAX_EMAIL_LENGTH &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    );
  }
  function customerPasswordError(password) {
    if (!password || password.length < 8) return 'password_too_short';
    if (password.length > MAX_PASSWORD_LENGTH) return 'password_too_long';
    return '';
  }

  /** Rate-limit failed customer logins per email (reuse rate_limits table). */
  async function checkCustomerLoginRateLimit(DB, email) {
    const id = 'clogin:' + String(email || '').toLowerCase();
    const row = await DB.prepare('SELECT quantity, expires_at FROM rate_limits WHERE id = ?')
      .bind(id)
      .first();
    const now = Date.now();
    if (row && row.expires_at > now && row.quantity >= MAX_FAILED_LOGINS_PER_EMAIL) {
      return { allowed: false, resetAt: Number(row.expires_at) };
    }
    return { allowed: true };
  }

  async function recordCustomerLoginFailure(DB, email) {
    const id = 'clogin:' + String(email || '').toLowerCase();
    const now = Date.now();
    const row = await DB.prepare('SELECT quantity, expires_at FROM rate_limits WHERE id = ?')
      .bind(id)
      .first();
    let quantity = 1;
    let expires = now + LOGIN_COOLDOWN_MS;
    if (row && row.expires_at > now) {
      quantity = Number(row.quantity) + 1;
      expires = Number(row.expires_at);
    }
    await DB.prepare(
      'INSERT INTO rate_limits (id, quantity, expires_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET quantity = ?, expires_at = ?'
    )
      .bind(id, quantity, expires, quantity, expires)
      .run();
    return quantity;
  }

  async function clearCustomerLoginFailures(DB, email) {
    await DB.prepare('DELETE FROM rate_limits WHERE id = ?')
      .bind('clogin:' + String(email || '').toLowerCase())
      .run();
  }

  /** Resolve the logged-in customer from the session cookie, or null. */
  async function getCustomerSessionUser(DB, request) {
    const cookies = parseCookies(request.headers.get('cookie') || '');
    const token = String(cookies[customerSessionCookieName()] || '').trim();
    if (!token) return null;
    const tokenHash = await sha256Hex(token);
    const row = await DB.prepare(
      `SELECT u.id, u.email, u.profile_json, u.pw_change_day, u.pw_change_count
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`
    )
      .bind(tokenHash, Date.now())
      .first();
    if (!row) return null;
    let profile = {};
    try {
      profile = JSON.parse(row.profile_json || '{}') || {};
    } catch {
      /* keep empty profile */
    }
    return {
      id: row.id,
      email: row.email,
      profile: typeof profile === 'object' && profile ? profile : {},
      pw_change_day: row.pw_change_day || null,
      pw_change_count: Number(row.pw_change_count || 0)
    };
  }

  if (path === '/api/auth/register' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      const email = String(body.email || '')
        .toLowerCase()
        .trim();
      const password = String(body.password || '');
      if (!validCustomerEmail(email)) {
        return json({ error: 'invalid_email' }, 400, corsHeaders);
      }
      const passwordError = customerPasswordError(password);
      if (passwordError) {
        return json({ error: passwordError }, 400, corsHeaders);
      }
      const existing = await DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (existing) {
        return json({ error: 'email_in_use' }, 409, corsHeaders);
      }
      const id = 'cust_' + crypto.randomUUID().replace(/-/g, '');
      const passwordHash = await hashPassword(password);
      // One-time recovery code shown once at signup (we send no email on free plan).
      const recoveryCode = crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();
      const recoveryCodeHash = await sha256Hex(recoveryCode);
      const now = Date.now();
      const today = new Date().toISOString().slice(0, 10);
      await DB.prepare(
        `INSERT INTO users (id, email, password_hash, recovery_code_hash, profile_json, pw_change_day, pw_change_count, created_at, updated_at)
           VALUES (?, ?, ?, ?, '{}', ?, 0, ?, ?)`
      )
        .bind(id, email, passwordHash, recoveryCodeHash, today, now, now)
        .run();
      return json({ ok: true, user: { id, email }, recoveryCode }, 201, corsHeaders);
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }
  }

  if (path === '/api/auth/login' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      const email = String(body.email || '')
        .toLowerCase()
        .trim();
      const password = String(body.password || '');
      if (!email || !password || email.length > MAX_EMAIL_LENGTH) {
        return json({ error: 'missing_credentials' }, 400, corsHeaders);
      }
      if (password.length > MAX_PASSWORD_LENGTH) {
        return json({ error: 'invalid_credentials' }, 401, corsHeaders);
      }
      const limited = await checkCustomerLoginRateLimit(DB, email);
      if (!limited.allowed) {
        return json(
          {
            error: 'too_many_attempts',
            retry_after: Math.ceil((limited.resetAt - Date.now()) / 1000)
          },
          429,
          corsHeaders
        );
      }
      const user = await DB.prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
        .bind(email)
        .first();
      if (!user || !(await verifyPassword(password, user.password_hash))) {
        await recordCustomerLoginFailure(DB, email);
        return json({ error: 'invalid_credentials' }, 401, corsHeaders);
      }
      await clearCustomerLoginFailures(DB, email);
      const token = randomTokenHex();
      const tokenHash = await sha256Hex(token);
      const expiresAt = Date.now() + CUSTOMER_SESSION_TTL_MS;
      await DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
        .bind(tokenHash, user.id, expiresAt)
        .run();
      const cookie =
        customerSessionCookieName() +
        '=' +
        token +
        '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=' +
        CUSTOMER_SESSION_MAX_AGE;
      return json(
        { ok: true, user: { id: user.id, email: user.email } },
        200,
        Object.assign({}, corsHeaders, { 'Set-Cookie': cookie })
      );
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }
  }

  // Password reset with the one-time recovery code shown at signup. A
  // successful reset rotates the code, clears the login lockout and revokes
  // every existing customer session.
  if (path === '/api/auth/recover' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      const email = String(body.email || '')
        .toLowerCase()
        .trim();
      const recoveryCode = String(body.recoveryCode || '')
        .trim()
        .toUpperCase();
      const newPassword = String(body.newPassword || '');
      if (!validCustomerEmail(email) || !recoveryCode) {
        return json({ error: 'missing_fields' }, 400, corsHeaders);
      }
      const passwordError = customerPasswordError(newPassword);
      if (passwordError) {
        return json({ error: passwordError }, 400, corsHeaders);
      }
      const limited = await checkCustomerLoginRateLimit(DB, email);
      if (!limited.allowed) {
        return json(
          {
            error: 'too_many_attempts',
            retry_after: Math.ceil((limited.resetAt - Date.now()) / 1000)
          },
          429,
          corsHeaders
        );
      }
      const user = await DB.prepare('SELECT id, recovery_code_hash FROM users WHERE email = ?')
        .bind(email)
        .first();
      const codeHash = await sha256Hex(recoveryCode);
      if (
        !user ||
        !user.recovery_code_hash ||
        !timingSafeEqualHex(user.recovery_code_hash, codeHash)
      ) {
        await recordCustomerLoginFailure(DB, email);
        return json({ error: 'invalid_recovery_code' }, 401, corsHeaders);
      }
      const passwordHash = await hashPassword(newPassword);
      const nextRecoveryCode = crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();
      const nextRecoveryHash = await sha256Hex(nextRecoveryCode);
      await DB.prepare(
        'UPDATE users SET password_hash = ?, recovery_code_hash = ?, pw_change_day = NULL, pw_change_count = 0, updated_at = ? WHERE id = ?'
      )
        .bind(passwordHash, nextRecoveryHash, Date.now(), user.id)
        .run();
      await clearCustomerLoginFailures(DB, email);
      await DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run();
      return json({ ok: true, recoveryCode: nextRecoveryCode }, 200, corsHeaders);
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    const cookies = parseCookies(request.headers.get('cookie') || '');
    const token = String(cookies[customerSessionCookieName()] || '').trim();
    if (token) {
      const tokenHash = await sha256Hex(token);
      await DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    }
    const cookie =
      customerSessionCookieName() + '=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0';
    return json({ ok: true }, 200, Object.assign({}, corsHeaders, { 'Set-Cookie': cookie }));
  }

  // ---------- Customer password-reset OTP (Brevo) ----------
  // Always answers HTTP 200 with the same generic message so the response
  // never reveals whether an email is registered, on cooldown, or valid.

  const RESET_GENERIC = { ok: true, message: 'If that account exists, a reset code was sent.' };

  if (path === '/api/auth/forgot-password' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      const email = String(body.email || '').trim().toLowerCase();
      const generic = () => json(RESET_GENERIC, 200, corsHeaders);
      if (!email || !email.includes('@')) return generic();
      const now = Math.floor(Date.now() / 1000);
      // Cooldowns: max 1 request per email per 120s, max 3 per email per 86400s.
      const recent = await DB.prepare(
        'SELECT COUNT(*) AS c FROM password_resets WHERE email = ? AND created_at >= ?'
      )
        .bind(email, now - 120)
        .first();
      if (Number(recent && recent.c || 0) >= 1) return generic();
      const daily = await DB.prepare(
        'SELECT COUNT(*) AS c FROM password_resets WHERE email = ? AND created_at >= ?'
      )
        .bind(email, now - 86400)
        .first();
      if (Number(daily && daily.c || 0) >= 3) return generic();
      const user = await DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (!user) return generic();
      const bo = await brevoOtp();
      const otp = bo.generateOtp();
      const codeHash = await bo.hashOtp(email, otp, env.OTP_SECRET || '');
      const expiresAt = now + 900;
      const insert = await DB.prepare(
        `INSERT INTO password_resets (email, code_hash, expires_at, attempts, created_at)
         VALUES (?, ?, ?, 0, ?)`
      )
        .bind(email, codeHash, expiresAt, now)
        .run();
      const resetId = Number(insert && insert.meta && insert.meta.last_rowid);
      const sent = await bo.sendOtpEmail(env, email, otp);
      if (!sent.ok) {
        // Brevo failed: expire the row we just created, log only the status code.
        if (resetId) {
          await DB.prepare('DELETE FROM password_resets WHERE id = ?').bind(resetId).run();
        }
        console.log('[password-reset] brevo status', String(sent.status || 0));
      }
      return generic();
    } catch {
      return json(RESET_GENERIC, 200, corsHeaders);
    }
  }

  if (path === '/api/auth/reset-password' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      const email = String(body.email || '').trim().toLowerCase();
      const otp = String(body.otp || '');
      const newPassword = String(body.newPassword || '');
      if (
        !validCustomerEmail(email) ||
        !/^\d{6}$/.test(otp) ||
        customerPasswordError(newPassword)
      ) {
        return json({ error: 'invalid_or_expired' }, 400, corsHeaders);
      }
      const now = Math.floor(Date.now() / 1000);
      const row = await DB.prepare(
        `SELECT id, code_hash FROM password_resets
         WHERE email = ? AND used_at IS NULL AND expires_at > ? AND attempts < 5
         ORDER BY created_at DESC LIMIT 1`
      )
        .bind(email, now)
        .first();
      if (!row) {
        return json({ error: 'invalid_or_expired' }, 400, corsHeaders);
      }
      // Increment attempts before comparing hashes (failed attempts still count).
      await DB.prepare('UPDATE password_resets SET attempts = attempts + 1 WHERE id = ?')
        .bind(row.id)
        .run();
      const bo = await brevoOtp();
      const expected = await bo.hashOtp(email, otp, env.OTP_SECRET || '');
      if (!bo.timingSafeEqualHex(row.code_hash, expected)) {
        return json({ error: 'invalid_or_expired' }, 400, corsHeaders);
      }
      // Match: rotate the password, mark all unused reset rows used, revoke sessions.
      const user = await DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
      if (!user) {
        return json({ error: 'invalid_or_expired' }, 400, corsHeaders);
      }
      const newHash = await hashPassword(newPassword);
      await DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
        .bind(newHash, Date.now(), user.id)
        .run();
      await DB.prepare(
        'UPDATE password_resets SET used_at = ? WHERE email = ? AND used_at IS NULL'
      )
        .bind(now, email)
        .run();
      await DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run();
      return json({ ok: true }, 200, corsHeaders);
    } catch {
      return json({ error: 'invalid_or_expired' }, 400, corsHeaders);
    }
  }

  if (path === '/api/profile' && method === 'GET') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    const sessionUser = await getCustomerSessionUser(DB, request);
    if (!sessionUser) return json({ error: 'not_authenticated' }, 401, corsHeaders);
    const today = new Date().toISOString().slice(0, 10);
    let count = sessionUser.pw_change_count || 0;
    const day = sessionUser.pw_change_day;
    if (day !== today) {
      count = 0;
    }
    return json(
      {
        ok: true,
        email: sessionUser.email,
        profile: sessionUser.profile || {},
        pwChangesRemainingToday: Math.max(0, MAX_PW_CHANGES_PER_DAY - count)
      },
      200,
      corsHeaders
    );
  }

  if (path === '/api/profile' && method === 'PATCH') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    const sessionUser = await getCustomerSessionUser(DB, request);
    if (!sessionUser) return json({ error: 'not_authenticated' }, 401, corsHeaders);
    try {
      const body = await readBody(request);
      const allowedFields = [
        'fullName', 'name', 'phone', 'address', 'notes',
        'countryOfOrigin', 'familySize',
        'interestedInSecondHome', 'interestedInVenture',
        'investmentAmountRange', 'investmentDomain',
        'profilePhotoUrl'
      ];
      const profile = { ...(sessionUser.profile || {}) };
      for (const f of allowedFields) {
        if (f in body) {
          const value =
            body[f] === null || body[f] === undefined ? '' : String(body[f] || '').trim();
          profile[f] = value;
        }
      }
      await DB.prepare('UPDATE users SET profile_json = ?, updated_at = ? WHERE id = ?')
        .bind(JSON.stringify(profile), Date.now(), sessionUser.id)
        .run();
      return json({ ok: true, email: sessionUser.email, profile }, 200, corsHeaders);
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }
  }

  if (path === '/api/profile/password' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    const sessionUser = await getCustomerSessionUser(DB, request);
    if (!sessionUser) return json({ error: 'not_authenticated' }, 401, corsHeaders);
    try {
      const body = await readBody(request);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (!currentPassword || !newPassword) {
        return json({ error: 'missing_password' }, 400, corsHeaders);
      }
      const passwordError = customerPasswordError(newPassword);
      if (passwordError) {
        return json({ error: passwordError }, 400, corsHeaders);
      }
      if (currentPassword.length > MAX_PASSWORD_LENGTH) {
        return json({ error: 'invalid_current_password' }, 401, corsHeaders);
      }
      const today = new Date().toISOString().slice(0, 10);
      let day = sessionUser.pw_change_day;
      let count = sessionUser.pw_change_count || 0;
      if (day !== today) {
        day = today;
        count = 0;
      }
      if (count >= MAX_PW_CHANGES_PER_DAY) {
        return json(
          {
            error: 'password_change_limit_reached',
            message: 'Maximum 5 password changes per UTC day'
          },
          429,
          corsHeaders
        );
      }
      const row = await DB.prepare('SELECT password_hash FROM users WHERE id = ?')
        .bind(sessionUser.id)
        .first();
      if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
        return json({ error: 'invalid_current_password' }, 401, corsHeaders);
      }
      const newHash = await hashPassword(newPassword);
      await DB.prepare(
        'UPDATE users SET password_hash = ?, pw_change_day = ?, pw_change_count = ?, updated_at = ? WHERE id = ?'
      )
        .bind(newHash, day, count + 1, Date.now(), sessionUser.id)
        .run();
      return json(
        { ok: true, pwChangesRemainingToday: Math.max(0, MAX_PW_CHANGES_PER_DAY - (count + 1)) },
        200,
        corsHeaders
      );
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }
  }

  // ---------- Customer profile photo upload ----------
  // Client pre-compresses via Canvas to a 256x256 square under 50 KB.
  // The Worker enforces: Content-Length <= 51200, actual bytes <= 51200,
  // and only image/webp or image/jpeg. Rejects anything larger with 413.
  if (path === '/api/profile/photo' && method === 'POST') {
    if (!DB) return json({ error: 'auth_unavailable' }, 503, corsHeaders);
    if (!env.STORE_MEDIA) return json({ error: 'media_not_configured' }, 503, corsHeaders);
    const sessionUser = await getCustomerSessionUser(DB, request);
    if (!sessionUser) return json({ error: 'not_authenticated' }, 401, corsHeaders);

    const contentLength = Number(request.headers.get('content-length') || '0');
    if (!contentLength || contentLength > 51200) {
      return json({ error: 'photo_too_large' }, 413, corsHeaders);
    }
    const allowedTypes = ['image/webp', 'image/jpeg'];
    const contentType = String(request.headers.get('content-type') || '');
    if (!allowedTypes.includes(contentType.toLowerCase())) {
      return json({ error: 'invalid_image_type' }, 400, corsHeaders);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return json({ error: 'invalid_upload' }, 400, corsHeaders);
    }
    const file = form.get('file');
    if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') {
      return json({ error: 'invalid_upload' }, 400, corsHeaders);
    }
    const fileType = String(file.type || '').toLowerCase();
    if (!allowedTypes.includes(fileType)) {
      return json({ error: 'invalid_image_type' }, 400, corsHeaders);
    }
    const buffer = await file.arrayBuffer();
    if (!buffer || buffer.byteLength === 0 || buffer.byteLength > 51200) {
      return json({ error: 'photo_too_large' }, 413, corsHeaders);
    }
    // Verify the bytes match the claimed image format (EXIF already stripped client-side).
    const head = new Uint8Array(buffer.slice(0, 12));
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isWebp =
      head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
      head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
    const magicOk = (fileType === 'image/jpeg' && isJpeg) || (fileType === 'image/webp' && isWebp);
    if (!magicOk) return json({ error: 'invalid_image_content' }, 400, corsHeaders);

    const ext = fileType === 'image/webp' ? 'webp' : 'jpg';
    const key = 'profiles/' + sessionUser.id + '-' + crypto.randomUUID().slice(0, 8) + '.' + ext;
    await env.STORE_MEDIA.put(key, buffer, { httpMetadata: { contentType: fileType } });
    await env.ORDERS.delete('media:usage'); // invalidate cached total
    const mediaBase = (
      (await env.ORDERS.get('config:media_base_url')) || 'https://alyafie.my/api/media'
    ).replace(/\/+$/, '');
    const photoUrl = mediaBase + '/' + key;

    // Store the URL in the customer profile JSON.
    const profile = { ...(sessionUser.profile || {}), profilePhotoUrl: photoUrl };
    await DB.prepare('UPDATE users SET profile_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(profile), Date.now(), sessionUser.id)
      .run();

    await audit(
      env.ADMIN_DB,
      { id: sessionUser.id, email: sessionUser.email, role: 'customer' },
      'upload_profile_photo',
      'profile_photo',
      sessionUser.id,
      'Uploaded ' + key,
      clientIP(request)
    );
    return json({ ok: true, photoUrl, profile }, 200, corsHeaders);
  }

  if (path === '/api/inquiries' && method === 'POST') {
    if (!DB) return json({ error: 'inquiries_unavailable' }, 503, corsHeaders);
    try {
      const body = await readBody(request);
      const sessionUser = await getCustomerSessionUser(DB, request);
      let userId = null;
      let contactEmail = String(body.contact_email || '')
        .trim()
        .toLowerCase();
      if (sessionUser) {
        userId = sessionUser.id;
        if (!contactEmail) contactEmail = sessionUser.email;
      }
      if (!contactEmail || !contactEmail.includes('@')) {
        return json({ error: 'invalid_email' }, 400, corsHeaders);
      }
      const id = 'inq_' + crypto.randomUUID().replace(/-/g, '');
      await DB.prepare(
        `INSERT INTO inquiries (id, user_id, contact_email, package_slug, message, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          userId,
          contactEmail,
          String(body.package_slug || ''),
          String(body.message || ''),
          Date.now()
        )
        .run();
      return json({ ok: true, id }, 201, corsHeaders);
    } catch {
      return json({ error: 'invalid payload' }, 400, corsHeaders);
    }
  }

  // ---------- ADMIN ROUTES (D1 + RBAC) ----------

  if (path.startsWith(ADMIN_PATH_PREFIX) && env.ADMIN_DB) {
    // Optional admin IP allowlist (opt-in; empty config = allow all).
    // Enforced for every admin route, including login.
    const allowlistRaw = await env.ORDERS.get('config:admin_ip_allowlist');
    if (allowlistRaw && allowlistRaw.trim() && !ipAllowed(clientIP(request), allowlistRaw)) {
      return json({ error: 'ip_not_allowed', ip: clientIP(request) }, 403, corsHeaders);
    }

    // ----- Auth routes (no session required) -----
    if (path === '/api/admin/auth/request-otp' && method === 'POST') {
      const body = await readBody(request);
      const email = String(body.email || '')
        .toLowerCase()
        .trim();
      if (!email || !email.includes('@')) {
        return json({ error: 'invalid_email' }, 400, corsHeaders);
      }

      // Cloudflare Turnstile verification (strict when a token is present).
      const turnstileToken = String(body.turnstile_token || '').trim();
      const turnstileSecret =
        typeof env.TURNSTILE_SECRET_KEY !== 'undefined' ? env.TURNSTILE_SECRET_KEY : '';
      if (turnstileSecret && turnstileToken) {
        let verifyData;
        try {
          const verifyRes = await fetchT(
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
          verifyData = await verifyRes.json();
        } catch {
          return json({ error: 'turnstile_failed' }, 403, corsHeaders);
        }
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
      } else if (turnstileSecret && env.TURNSTILE_REQUIRED === '1') {
        return json({ error: 'turnstile_required' }, 403, corsHeaders);
      }

      const user = await env.ADMIN_DB.prepare(
        'SELECT id, role FROM admin_users WHERE email = ? AND is_active = 1'
      )
        .bind(email)
        .first();
      if (!user) {
        // Same shape as a successful send – do not reveal registered emails.
        return json(
          { ok: true, email_sent: true, message: 'If the email exists, an OTP has been sent.' },
          200,
          corsHeaders
        );
      }
      const lockedUntil = await checkLockout(env.ADMIN_DB, user.id);
      if (lockedUntil) {
        return json({ error: 'account_locked', locked_until: lockedUntil }, 429, corsHeaders);
      }
      // Per-account cooldown so one address cannot be flooded with OTP mail.
      const cooldownKey = 'otp_cd:' + user.id;
      if (await env.ORDERS.get(cooldownKey)) {
        return json(
          { ok: true, email_sent: true, message: 'If the email exists, an OTP has been sent.' },
          200,
          corsHeaders
        );
      }
      const otp = generateOtp();
      const otpHash = await hashSecret(env, 'otp', user.id, otp);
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
      if (emailResult.sent) {
        try {
          await env.ORDERS.put(cooldownKey, '1', { expirationTtl: 60 });
        } catch {
          /* cooldown is best-effort */
        }
      }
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
          message: emailResult.sent
            ? 'If the email exists, an OTP has been sent.'
            : 'Email service not configured.'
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
        'SELECT id, email, role, business, is_active FROM admin_users WHERE email = ? AND is_active = 1'
      )
        .bind(email)
        .first();
      if (!user) return json({ error: 'invalid_otp' }, 401, corsHeaders);
      let viaBackupCode = false;
      const lockedUntil = await checkLockout(env.ADMIN_DB, user.id);
      if (lockedUntil) {
        // High-entropy backup codes still work while the account is OTP-locked.
        viaBackupCode = await consumeBackupCode(env, user.id, otp);
        if (!viaBackupCode) {
          return json({ error: 'account_locked', locked_until: lockedUntil }, 429, corsHeaders);
        }
      }
      const session = await env.ADMIN_DB.prepare(
        'SELECT token_hash, expires_at FROM admin_sessions WHERE id = ? AND user_id = ?'
      )
        .bind('otp_' + user.id, user.id)
        .first();
      const otpHash = await hashSecret(env, 'otp', user.id, otp);
      const otpMatches =
        !viaBackupCode &&
        session &&
        new Date(session.expires_at) > new Date() &&
        timingSafeEqualHex(session.token_hash, otpHash);
      if (!otpMatches && !viaBackupCode) {
        // Fallback: a one-time backup code works even without an OTP session.
        viaBackupCode = await consumeBackupCode(env, user.id, otp);
      }
      if (!otpMatches && !viaBackupCode) {
        if (session && new Date(session.expires_at) <= new Date()) {
          await env.ADMIN_DB.prepare('DELETE FROM admin_sessions WHERE id = ?')
            .bind('otp_' + user.id)
            .run();
          await recordOtpFailure(env.ADMIN_DB, user.id);
          return json({ error: 'otp_expired' }, 401, corsHeaders);
        }
        await recordOtpFailure(env.ADMIN_DB, user.id);
        return json({ error: 'invalid_otp' }, 401, corsHeaders);
      }
      await clearOtpFailures(env.ADMIN_DB, user.id);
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
        viaBackupCode ? 'Backup-code login' : 'OTP login',
        clientIP(request)
      );
      const loginUser = {
        id: user.id,
        email: user.email,
        role: user.role,
        business: user.business || 'group'
      };
      loginUser.permissions = await permissionsFor(env.ADMIN_DB, loginUser);
      // The session token lives in an HttpOnly cookie only – page scripts
      // never receive it, so an XSS cannot exfiltrate the session.
      return json(
        {
          ok: true,
          user: loginUser,
          expires_at: sessionExpires
        },
        200,
        Object.assign({}, corsHeaders, {
          'Set-Cookie': adminSessionCookie(token, SESSION_TTL_HOURS * 3600)
        })
      );
    }

    if (path === '/api/admin/auth/logout' && method === 'POST') {
      const token = adminTokenFromRequest(request);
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
      return json(
        { ok: true },
        200,
        Object.assign({}, corsHeaders, { 'Set-Cookie': adminSessionCookie('', 0) })
      );
    }

    if (path === '/api/admin/auth/me' && method === 'GET') {
      const accessUser = await getAccessUser(request, env);
      if (accessUser) {
        const accessSession = Object.assign({}, accessUser, {
          business: accessUser.business || 'group'
        });
        accessSession.permissions = await permissionsFor(env.ADMIN_DB, accessSession);
        return json({ ok: true, user: accessSession }, 200, corsHeaders);
      }
      const user = await getSessionUser(env.ADMIN_DB, adminTokenFromRequest(request));
      if (!user) return json({ error: 'unauthenticated' }, 401, corsHeaders);
      const profile = await env.ADMIN_DB.prepare(
        'SELECT id, email, alias_email, name, role, business, profile_photo_url FROM admin_users WHERE id = ?'
      )
        .bind(user.id)
        .first();
      return json(
        {
          ok: true,
          user: Object.assign({}, profile || user, { permissions: user.permissions })
        },
        200,
        corsHeaders
      );
    }

    if (path === '/api/admin/auth/me' && method === 'PUT') {
      const user = await getSessionUser(env.ADMIN_DB, adminTokenFromRequest(request));
      if (!user) return json({ error: 'unauthenticated' }, 401, corsHeaders);
      const body = await readBody(request);
      const fields = [];
      const values = [];
      if (body.name !== undefined) {
        fields.push('name = ?');
        values.push(String(body.name).trim().slice(0, 120));
      }
      if (body.profile_photo_url !== undefined) {
        const photoUrl = String(body.profile_photo_url || '').trim();
        if (photoUrl && !validPhotoUrl(photoUrl)) {
          return json({ error: 'invalid_photo_url' }, 400, corsHeaders);
        }
        fields.push('profile_photo_url = ?');
        values.push(photoUrl || null);
      }
      let emailChanged = '';
      if (body.email !== undefined) {
        const newEmail = String(body.email).trim().toLowerCase().slice(0, 160);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail))
          return json({ error: 'invalid_email' }, 400, corsHeaders);
        if (newEmail !== String(user.email).toLowerCase()) {
          const taken = await env.ADMIN_DB.prepare(
            'SELECT id FROM admin_users WHERE email = ? AND id != ?'
          )
            .bind(newEmail, user.id)
            .first();
          if (taken) return json({ error: 'email_taken' }, 409, corsHeaders);
          fields.push('email = ?');
          values.push(newEmail);
          emailChanged = user.email + ' -> ' + newEmail;
        }
      }
      if (!fields.length) return json({ error: 'nothing_to_update' }, 400, corsHeaders);
      values.push(user.id);
      await env.ADMIN_DB.prepare(
        `UPDATE admin_users SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(...values)
        .run();
      await audit(
        env.ADMIN_DB,
        user,
        'update_own_profile',
        'admin_user',
        user.id,
        emailChanged ? 'Updated own profile (email: ' + emailChanged + ')' : 'Updated own profile',
        clientIP(request)
      );
      const updated = await env.ADMIN_DB.prepare(
        'SELECT id, email, alias_email, name, role, profile_photo_url FROM admin_users WHERE id = ?'
      )
        .bind(user.id)
        .first();
      return json({ ok: true, user: updated }, 200, corsHeaders);
    }

    // Sliding session: extend the current session by another full TTL.
    if (path === '/api/admin/auth/refresh' && method === 'POST') {
      const token = adminTokenFromRequest(request);
      const user = await getSessionUser(env.ADMIN_DB, token);
      if (!user) return json({ error: 'unauthenticated' }, 401, corsHeaders);
      const newExpiry = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000).toISOString();
      await env.ADMIN_DB.prepare('UPDATE admin_sessions SET expires_at = ? WHERE id = ?')
        .bind(newExpiry, user.sessionId)
        .run();
      await audit(
        env.ADMIN_DB,
        user,
        'refresh_session',
        'admin_session',
        user.sessionId,
        'Extended session',
        clientIP(request)
      );
      return json(
        { ok: true, expires_at: newExpiry },
        200,
        // Keep the cookie in step with the sliding session.
        Object.assign({}, corsHeaders, {
          'Set-Cookie': adminSessionCookie(token, SESSION_TTL_HOURS * 3600)
        })
      );
    }

    // ----- RBAC middleware -----
    // Priority: Cloudflare Zero Trust Access headers > session cookie / Bearer
    let sessionUser;
    const accessUser = await getAccessUser(request, env);
    if (accessUser) {
      sessionUser = {
        id: accessUser.id,
        email: accessUser.email,
        role: accessUser.role,
        business: accessUser.business || 'group',
        sessionId: 'access_' + accessUser.id
      };
      sessionUser.permissions = await permissionsFor(env.ADMIN_DB, sessionUser);
    } else {
      sessionUser = await getSessionUser(env.ADMIN_DB, adminTokenFromRequest(request));
      if (!sessionUser) return json({ error: 'unauthenticated' }, 401, corsHeaders);
    }

    // ----- Store products (catalogue management) -----
    // D1 is the source of truth for the store; the public /api/products route
    // above serves the same rows to the storefront.
    const productVariantMatch = path.match(/^\/api\/admin\/products\/([^/]+)\/variants\/([^/]+)$/);
    const productVariantsMatch = path.match(/^\/api\/admin\/products\/([^/]+)\/variants$/);
    const productItemMatch = path.match(/^\/api\/admin\/products\/([^/]+)$/);

    if (path === '/api/admin/products' && method === 'GET') {
      if (!can(sessionUser, 'products.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const productRows = await env.ADMIN_DB.prepare(
        'SELECT * FROM products ORDER BY status, sort_order, name_en'
      ).all();
      const variantRows = await env.ADMIN_DB.prepare(
        `SELECT pv.*, si.name AS stock_name, si.quantity AS stock_quantity,
                  si.reserved AS stock_reserved, si.low_stock_threshold AS stock_threshold
           FROM product_variants pv
           LEFT JOIN stock_items si ON si.id = pv.stock_item_id
           ORDER BY pv.sort_order, pv.price_cents`
      ).all();
      const imageRows = await env.ADMIN_DB.prepare(
        'SELECT * FROM product_images ORDER BY sort_order'
      ).all();
      const reviewRows = await env.ADMIN_DB.prepare(
        'SELECT * FROM product_reviews ORDER BY created_at DESC'
      ).all();
      return json(
        {
          products: productPayload(
            productRows.results,
            variantRows.results,
            imageRows.results,
            reviewRows.results
          )
        },
        200,
        corsHeaders
      );
    }

    if (path === '/api/admin/products' && method === 'POST') {
      if (!can(sessionUser, 'products.create'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const id = String(body.id || '')
        .trim()
        .toLowerCase()
        .slice(0, 40);
      const slug = String(body.slug || '')
        .trim()
        .toLowerCase()
        .slice(0, 60);
      const nameAr = String(body.nameAr || '')
        .trim()
        .slice(0, 200);
      const nameEn = String(body.nameEn || '')
        .trim()
        .slice(0, 200);
      if (
        !/^[a-z0-9][a-z0-9-]{1,39}$/.test(id) ||
        !/^[a-z0-9][a-z0-9-]{1,59}$/.test(slug) ||
        !nameAr ||
        !nameEn
      ) {
        return json({ error: 'invalid_product' }, 400, corsHeaders);
      }
      const status = ['draft', 'active', 'archived'].includes(body.status) ? body.status : 'draft';
      const existing = await env.ADMIN_DB.prepare(
        'SELECT id FROM products WHERE id = ? OR slug = ?'
      )
        .bind(id, slug)
        .first();
      if (existing) return json({ error: 'product_exists' }, 409, corsHeaders);
      await env.ADMIN_DB.prepare(
        `INSERT INTO products (id, slug, name_ar, name_en, name_ms, description_ar, description_en, description_ms, tags, free_shipping, category, status, sort_order, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          slug,
          nameAr,
          nameEn,
          String(body.nameMs || '').slice(0, 200),
          String(body.descriptionAr || '').slice(0, 2000),
          String(body.descriptionEn || '').slice(0, 2000),
          String(body.descriptionMs || '').slice(0, 2000),
          JSON.stringify(normalizeTags(body.tags)),
          body.freeShipping ? 1 : 0,
          String(body.category || '').slice(0, 40),
          status,
          parseInt(body.sortOrder ?? '0', 10) || 0,
          sessionUser.id
        )
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'create_product',
        'product',
        id,
        'Created product: ' + nameEn,
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true, id }, 200, corsHeaders);
    }

    if (productItemMatch && method === 'PUT') {
      if (!can(sessionUser, 'products.update'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const productId = decodeURIComponent(productItemMatch[1]);
      const item = await env.ADMIN_DB.prepare('SELECT id FROM products WHERE id = ?')
        .bind(productId)
        .first();
      if (!item) return json({ error: 'product_not_found' }, 404, corsHeaders);
      const body = await readBody(request);
      const fields = [];
      const values = [];
      const set = (column, value) => {
        fields.push(column + ' = ?');
        values.push(value);
      };
      if (body.nameAr !== undefined) set('name_ar', String(body.nameAr).trim().slice(0, 200));
      if (body.nameEn !== undefined) set('name_en', String(body.nameEn).trim().slice(0, 200));
      if (body.nameMs !== undefined) set('name_ms', String(body.nameMs).slice(0, 200));
      if (body.descriptionAr !== undefined)
        set('description_ar', String(body.descriptionAr).slice(0, 2000));
      if (body.descriptionEn !== undefined)
        set('description_en', String(body.descriptionEn).slice(0, 2000));
      if (body.descriptionMs !== undefined)
        set('description_ms', String(body.descriptionMs).slice(0, 2000));
      if (body.tags !== undefined) set('tags', JSON.stringify(normalizeTags(body.tags)));
      if (body.freeShipping !== undefined) set('free_shipping', body.freeShipping ? 1 : 0);
      if (body.storefront !== undefined)
        set(
          'storefront',
          ['northstar', 'grocery', 'restaurant', 'dropship'].includes(body.storefront)
            ? body.storefront
            : 'northstar'
        );
      if (body.sample !== undefined) set('sample', body.sample ? 1 : 0);
      if (body.originCountry !== undefined)
        set(
          'origin_country',
          String(body.originCountry || '')
            .slice(0, 2)
            .toUpperCase() || null
        );
      if (body.category !== undefined) set('category', String(body.category).slice(0, 40));
      if (body.seoTitle !== undefined) set('seo_title', String(body.seoTitle).slice(0, 200));
      if (body.seoDescription !== undefined)
        set('seo_description', String(body.seoDescription).slice(0, 300));
      if (body.sortOrder !== undefined) set('sort_order', parseInt(body.sortOrder, 10) || 0);
      if (body.status !== undefined) {
        if (!['draft', 'active', 'archived'].includes(body.status))
          return json({ error: 'invalid_status' }, 400, corsHeaders);
        set('status', body.status);
      }
      if (body.slug !== undefined) {
        const newSlug = String(body.slug).trim().toLowerCase().slice(0, 60);
        if (!/^[a-z0-9][a-z0-9-]{1,59}$/.test(newSlug))
          return json({ error: 'invalid_slug' }, 400, corsHeaders);
        const taken = await env.ADMIN_DB.prepare(
          'SELECT id FROM products WHERE slug = ? AND id != ?'
        )
          .bind(newSlug, productId)
          .first();
        if (taken) return json({ error: 'slug_taken' }, 409, corsHeaders);
        set('slug', newSlug);
      }
      if (!fields.length && !Array.isArray(body.images)) {
        return json({ error: 'nothing_to_update' }, 400, corsHeaders);
      }
      if (fields.length) {
        values.push(productId);
        await env.ADMIN_DB.prepare(
          `UPDATE products SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`
        )
          .bind(...values)
          .run();
      }
      // Images are replaced as a whole list (simplest to reason about).
      if (Array.isArray(body.images)) {
        await env.ADMIN_DB.prepare('DELETE FROM product_images WHERE product_id = ?')
          .bind(productId)
          .run();
        const images = body.images.slice(0, 8);
        for (let i = 0; i < images.length; i++) {
          const img = images[i];
          const imgUrl = String(typeof img === 'string' ? img : (img && img.url) || '')
            .trim()
            .slice(0, 500);
          if (!imgUrl) continue;
          await env.ADMIN_DB.prepare(
            'INSERT INTO product_images (id, product_id, url, alt_ar, alt_en, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
          )
            .bind(
              makeId(),
              productId,
              imgUrl,
              String((img && img.altAr) || ''),
              String((img && img.altEn) || ''),
              i
            )
            .run();
        }
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_product',
        'product',
        productId,
        'Updated product (' + fields.length + ' fields)',
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true }, 200, corsHeaders);
    }

    if (productItemMatch && method === 'DELETE') {
      if (!can(sessionUser, 'products.delete'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const productId = decodeURIComponent(productItemMatch[1]);
      const item = await env.ADMIN_DB.prepare('SELECT id FROM products WHERE id = ?')
        .bind(productId)
        .first();
      if (!item) return json({ error: 'product_not_found' }, 404, corsHeaders);
      // Archive, never delete: orders and stock history keep referring to it.
      await env.ADMIN_DB.prepare(
        "UPDATE products SET status = 'archived', updated_at = datetime('now') WHERE id = ?"
      )
        .bind(productId)
        .run();
      await env.ADMIN_DB.prepare(
        "UPDATE product_variants SET status = 'archived', updated_at = datetime('now') WHERE product_id = ?"
      )
        .bind(productId)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'archive_product',
        'product',
        productId,
        'Archived product and its variants',
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true }, 200, corsHeaders);
    }

    if (productVariantsMatch && method === 'POST') {
      if (!can(sessionUser, 'products.update'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const productId = decodeURIComponent(productVariantsMatch[1]);
      const product = await env.ADMIN_DB.prepare('SELECT id FROM products WHERE id = ?')
        .bind(productId)
        .first();
      if (!product) return json({ error: 'product_not_found' }, 404, corsHeaders);
      const body = await readBody(request);
      const variantId = String(body.id || '')
        .trim()
        .toLowerCase()
        .slice(0, 40);
      if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(variantId))
        return json({ error: 'invalid_variant' }, 400, corsHeaders);
      const priceCents = parseInt(body.priceCents ?? '0', 10);
      if (!Number.isInteger(priceCents) || priceCents < 0)
        return json({ error: 'invalid_price' }, 400, corsHeaders);
      const link = String(body.link || '')
        .trim()
        .slice(0, 500);
      if (link && !/^https:\/\//.test(link))
        return json({ error: 'invalid_link' }, 400, corsHeaders);
      const stockItemId = String(body.stockItemId || '').trim() || null;
      if (stockItemId) {
        const stockRow = await env.ADMIN_DB.prepare('SELECT id FROM stock_items WHERE id = ?')
          .bind(stockItemId)
          .first();
        if (!stockRow) return json({ error: 'stock_item_not_found' }, 404, corsHeaders);
      }
      const existing = await env.ADMIN_DB.prepare('SELECT id FROM product_variants WHERE id = ?')
        .bind(variantId)
        .first();
      if (existing) return json({ error: 'variant_exists' }, 409, corsHeaders);
      await env.ADMIN_DB.prepare(
        `INSERT INTO product_variants
             (id, product_id, name_ar, name_en, sku, price_cents, compare_at_price_cents,
              stripe_payment_link, stock_item_id, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          variantId,
          productId,
          String(body.nameAr || '').slice(0, 120),
          String(body.nameEn || '').slice(0, 120),
          String(body.sku || variantId).slice(0, 60),
          priceCents,
          body.compareAtPriceCents == null ? null : parseInt(body.compareAtPriceCents, 10) || null,
          link || null,
          stockItemId,
          parseInt(body.sortOrder ?? '0', 10) || 0
        )
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'create_product_variant',
        'product_variant',
        variantId,
        'Added variant to ' + productId,
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true, id: variantId }, 200, corsHeaders);
    }

    if (productVariantMatch && method === 'PUT') {
      if (!can(sessionUser, 'products.update'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const productId = decodeURIComponent(productVariantMatch[1]);
      const variantId = decodeURIComponent(productVariantMatch[2]);
      const variant = await env.ADMIN_DB.prepare(
        'SELECT id FROM product_variants WHERE id = ? AND product_id = ?'
      )
        .bind(variantId, productId)
        .first();
      if (!variant) return json({ error: 'variant_not_found' }, 404, corsHeaders);
      const body = await readBody(request);
      const fields = [];
      const values = [];
      const set = (column, value) => {
        fields.push(column + ' = ?');
        values.push(value);
      };
      if (body.nameAr !== undefined) set('name_ar', String(body.nameAr).slice(0, 120));
      if (body.nameEn !== undefined) set('name_en', String(body.nameEn).slice(0, 120));
      if (body.priceCents !== undefined) {
        const price = parseInt(body.priceCents, 10);
        if (!Number.isInteger(price) || price < 0)
          return json({ error: 'invalid_price' }, 400, corsHeaders);
        set('price_cents', price);
      }
      if (body.compareAtPriceCents !== undefined)
        set(
          'compare_at_price_cents',
          body.compareAtPriceCents == null ? null : parseInt(body.compareAtPriceCents, 10) || null
        );
      if (body.link !== undefined) {
        const link = String(body.link || '')
          .trim()
          .slice(0, 500);
        if (link && !/^https:\/\//.test(link))
          return json({ error: 'invalid_link' }, 400, corsHeaders);
        set('stripe_payment_link', link || null);
      }
      if (body.stockItemId !== undefined) {
        const stockItemId = String(body.stockItemId || '').trim() || null;
        if (stockItemId) {
          const stockRow = await env.ADMIN_DB.prepare('SELECT id FROM stock_items WHERE id = ?')
            .bind(stockItemId)
            .first();
          if (!stockRow) return json({ error: 'stock_item_not_found' }, 404, corsHeaders);
        }
        set('stock_item_id', stockItemId);
      }
      if (body.status !== undefined) {
        if (!['active', 'archived'].includes(body.status))
          return json({ error: 'invalid_status' }, 400, corsHeaders);
        set('status', body.status);
      }
      if (body.sortOrder !== undefined) set('sort_order', parseInt(body.sortOrder, 10) || 0);
      if (!fields.length) return json({ error: 'nothing_to_update' }, 400, corsHeaders);
      values.push(variantId);
      await env.ADMIN_DB.prepare(
        `UPDATE product_variants SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(...values)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_product_variant',
        'product_variant',
        variantId,
        'Updated variant of ' + productId,
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true }, 200, corsHeaders);
    }

    if (productVariantMatch && method === 'DELETE') {
      if (!can(sessionUser, 'products.delete'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const variantId = decodeURIComponent(productVariantMatch[2]);
      const variant = await env.ADMIN_DB.prepare('SELECT id FROM product_variants WHERE id = ?')
        .bind(variantId)
        .first();
      if (!variant) return json({ error: 'variant_not_found' }, 404, corsHeaders);
      await env.ADMIN_DB.prepare(
        "UPDATE product_variants SET status = 'archived', updated_at = datetime('now') WHERE id = ?"
      )
        .bind(variantId)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'archive_product_variant',
        'product_variant',
        variantId,
        'Archived variant',
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Product images (R2) -----
    // Storage usage for the dashboard (cached 10 minutes, ?fresh=1 forces).
    if (path === '/api/admin/media/usage' && method === 'GET') {
      if (!can(sessionUser, 'products.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const usage = await mediaUsage(env, { fresh: url.searchParams.get('fresh') === '1' });
      return json(
        {
          ...usage,
          percent: usage.limitBytes
            ? Math.round((usage.usedBytes / usage.limitBytes) * 1000) / 10
            : 0
        },
        200,
        corsHeaders
      );
    }

    // Removes orphaned photos (no product image row references them).
    if (path === '/api/admin/media/cleanup' && method === 'POST') {
      if (!can(sessionUser, 'products.update'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      if (!env.STORE_MEDIA) return json({ error: 'media_not_configured' }, 503, corsHeaders);
      const result = await sweepOrphanMedia(env);
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'cleanup_media',
        'product_image',
        'orphans',
        'Removed ' + result.removed + ', kept ' + result.kept,
        clientIP(request)
      );
      return json({ ok: true, ...result }, 200, corsHeaders);
    }

    const productImageMatch = path.match(/^\/api\/admin\/products\/([^/]+)\/images$/);
    const productImageItemMatch = path.match(/^\/api\/admin\/products\/([^/]+)\/images\/([^/]+)$/);

    if (productImageMatch && method === 'POST') {
      if (!can(sessionUser, 'products.update'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      if (!env.STORE_MEDIA) return json({ error: 'media_not_configured' }, 503, corsHeaders);
      const productId = decodeURIComponent(productImageMatch[1]);
      const product = await env.ADMIN_DB.prepare('SELECT id FROM products WHERE id = ?')
        .bind(productId)
        .first();
      if (!product) return json({ error: 'product_not_found' }, 404, corsHeaders);
      let form;
      try {
        form = await request.formData();
      } catch {
        return json({ error: 'invalid_upload' }, 400, corsHeaders);
      }
      const file = form.get('file');
      if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') {
        return json({ error: 'invalid_upload' }, 400, corsHeaders);
      }
      const contentType = String(file.type || '');
      // Video is never stored – only linked (YouTube, Drive, …).
      if (contentType.startsWith('video/')) {
        return json({ error: 'videos_must_be_links' }, 400, corsHeaders);
      }
      const ext =
        contentType === 'image/png'
          ? 'png'
          : contentType === 'image/webp'
            ? 'webp'
            : contentType === 'image/jpeg'
              ? 'jpg'
              : '';
      if (!ext) return json({ error: 'invalid_image_type' }, 400, corsHeaders);
      const buffer = await file.arrayBuffer();
      if (!buffer || buffer.byteLength === 0 || buffer.byteLength > 2 * 1024 * 1024) {
        return json({ error: 'invalid_image_size' }, 400, corsHeaders);
      }
      // The bytes must really be the claimed format – raw junk is never stored.
      const head = new Uint8Array(buffer.slice(0, 12));
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isWebp =
        head[0] === 0x52 &&
        head[1] === 0x49 &&
        head[2] === 0x46 &&
        head[3] === 0x46 &&
        head[8] === 0x57 &&
        head[9] === 0x45 &&
        head[10] === 0x42 &&
        head[11] === 0x50;
      const magicOk =
        (ext === 'jpg' && isJpeg) || (ext === 'png' && isPng) || (ext === 'webp' && isWebp);
      if (!magicOk) return json({ error: 'invalid_image_content' }, 400, corsHeaders);

      // Storage rules – keep the bucket well under the R2 free tier (10 GB).
      const existingImages = await env.ADMIN_DB.prepare(
        'SELECT COUNT(*) AS c FROM product_images WHERE product_id = ?'
      )
        .bind(productId)
        .first();
      if (existingImages && Number(existingImages.c) >= 8) {
        return json({ error: 'too_many_images' }, 400, corsHeaders);
      }
      const usage = await mediaUsage(env);
      if (usage.configured && usage.usedBytes + buffer.byteLength > usage.limitBytes) {
        return json(
          { error: 'storage_limit', usedBytes: usage.usedBytes, limitBytes: usage.limitBytes },
          507,
          corsHeaders
        );
      }
      const key = 'products/' + productId + '-' + crypto.randomUUID().slice(0, 8) + '.' + ext;
      await env.STORE_MEDIA.put(key, buffer, { httpMetadata: { contentType } });
      await env.ORDERS.delete('media:usage'); // the cached total changed
      const mediaBase = (
        (await env.ORDERS.get('config:media_base_url')) || 'https://alyafie.my/api/media'
      ).replace(/\/+$/, '');
      const imageUrl = mediaBase + '/' + key;
      const imageId = makeId();
      await env.ADMIN_DB.prepare(
        `INSERT INTO product_images (id, product_id, url, storage_key, sort_order)
           SELECT ?, ?, ?, ?, COALESCE(MAX(sort_order), -1) + 1 FROM product_images WHERE product_id = ?`
      )
        .bind(imageId, productId, imageUrl, key, productId)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'upload_product_image',
        'product_image',
        imageId,
        'Uploaded ' + key,
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true, id: imageId, url: imageUrl }, 200, corsHeaders);
    }

    if (productImageItemMatch && method === 'DELETE') {
      if (!can(sessionUser, 'products.update'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const productId = decodeURIComponent(productImageItemMatch[1]);
      const imageId = decodeURIComponent(productImageItemMatch[2]);
      const image = await env.ADMIN_DB.prepare(
        'SELECT id, storage_key FROM product_images WHERE id = ? AND product_id = ?'
      )
        .bind(imageId, productId)
        .first();
      if (!image) return json({ error: 'image_not_found' }, 404, corsHeaders);
      if (image.storage_key && env.STORE_MEDIA) {
        try {
          await env.STORE_MEDIA.delete(image.storage_key);
          await env.ORDERS.delete('media:usage');
        } catch {
          /* R2 deletion is best effort – the row is removed anyway */
        }
      }
      await env.ADMIN_DB.prepare('DELETE FROM product_images WHERE id = ?').bind(imageId).run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'delete_product_image',
        'product_image',
        imageId,
        'Deleted image',
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Catalogue CSV export / import (also used for stocktake) -----
    if (path === '/api/admin/products/export' && method === 'GET') {
      if (!can(sessionUser, 'products.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const rows = await env.ADMIN_DB.prepare(
        `SELECT pv.id AS variant_id, pv.product_id, pv.name_ar, pv.name_en, pv.price_cents,
                  pv.status, pv.stock_item_id, pv.stripe_payment_link,
                  si.quantity AS stock_quantity, si.low_stock_threshold
           FROM product_variants pv
           LEFT JOIN stock_items si ON si.id = pv.stock_item_id
           ORDER BY pv.product_id, pv.sort_order, pv.price_cents`
      ).all();
      // Spreadsheet formula injection: a cell starting with = + - @ (or a
      // control char) is prefixed with an apostrophe so Excel/Sheets keep it
      // as text instead of executing it.
      const esc = (value) => {
        const text = String(value == null ? '' : value);
        const safe = /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
        return '"' + safe.replace(/"/g, '""') + '"';
      };
      const header = [
        'variant_id',
        'product_id',
        'name_ar',
        'name_en',
        'price_myr',
        'status',
        'stock_item_id',
        'stock_quantity',
        'low_stock_threshold',
        'stripe_payment_link'
      ];
      const lines = [header.join(',')];
      for (const r of rows.results || []) {
        lines.push(
          [
            r.variant_id,
            r.product_id,
            r.name_ar,
            r.name_en,
            ((Number(r.price_cents) || 0) / 100).toFixed(2),
            r.status,
            r.stock_item_id || '',
            r.stock_quantity ?? '',
            r.low_stock_threshold ?? '',
            r.stripe_payment_link || ''
          ]
            .map(esc)
            .join(',')
        );
      }
      return json({ csv: lines.join('\r\n') }, 200, corsHeaders);
    }

    if (path === '/api/admin/products/import' && method === 'POST') {
      if (!can(sessionUser, 'products.update'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const csv = String(body.csv || '');
      if (!csv.trim()) return json({ error: 'empty_csv' }, 400, corsHeaders);
      if (csv.length > 200000) return json({ error: 'csv_too_large' }, 400, corsHeaders);
      const parsed = parseCsv(csv);
      if (parsed.length < 2) return json({ error: 'empty_csv' }, 400, corsHeaders);
      if (parsed.length > 501) return json({ error: 'csv_too_many_rows' }, 400, corsHeaders);
      const header = parsed[0].map((h) => h.trim().toLowerCase());
      const col = (name) => header.indexOf(name);
      if (col('variant_id') === -1) return json({ error: 'missing_variant_id' }, 400, corsHeaders);
      let updated = 0;
      let skipped = 0;
      const errors = [];
      for (const row of parsed.slice(1)) {
        const cell = (name) => {
          const index = col(name);
          return index === -1 ? '' : String(row[index] == null ? '' : row[index]).trim();
        };
        const variantId = cell('variant_id');
        if (!variantId) {
          skipped++;
          continue;
        }
        const variant = await env.ADMIN_DB.prepare(
          'SELECT id, stock_item_id FROM product_variants WHERE id = ?'
        )
          .bind(variantId)
          .first();
        if (!variant) {
          skipped++;
          errors.push(variantId + ': unknown');
          continue;
        }
        if (cell('price_myr')) {
          const price = Math.round(parseFloat(cell('price_myr')) * 100);
          if (!Number.isFinite(price) || price < 0) {
            errors.push(variantId + ': bad price');
            continue;
          }
          await env.ADMIN_DB.prepare(
            "UPDATE product_variants SET price_cents = ?, updated_at = datetime('now') WHERE id = ?"
          )
            .bind(price, variantId)
            .run();
        }
        const status = cell('status');
        if (['active', 'archived'].includes(status)) {
          await env.ADMIN_DB.prepare(
            "UPDATE product_variants SET status = ?, updated_at = datetime('now') WHERE id = ?"
          )
            .bind(status, variantId)
            .run();
        }
        // Absolute counted stock (stocktake) → delta + adjustment trail.
        if (cell('stock_quantity') !== '' && variant.stock_item_id) {
          const target = Math.max(parseInt(cell('stock_quantity'), 10) || 0, 0);
          const current = await env.ADMIN_DB.prepare(
            'SELECT quantity FROM stock_items WHERE id = ?'
          )
            .bind(variant.stock_item_id)
            .first();
          const delta = target - (current ? Number(current.quantity) : 0);
          if (delta !== 0) {
            const upd = await env.ADMIN_DB.prepare(
              "UPDATE stock_items SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ? AND quantity + ? >= 0"
            )
              .bind(delta, variant.stock_item_id, delta)
              .run();
            if (upd.meta && upd.meta.changes > 0) {
              await env.ADMIN_DB.prepare(
                `INSERT INTO stock_adjustments (id, stock_item_id, change_type, quantity_change, reason, performed_by)
                   VALUES (?, ?, 'adjustment', ?, 'CSV import / stocktake', ?)`
              )
                .bind(makeId(), variant.stock_item_id, delta, sessionUser.id)
                .run();
            }
          }
        }
        updated++;
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'import_products_csv',
        'products',
        'csv',
        'Updated ' + updated + ', skipped ' + skipped,
        clientIP(request)
      );
      await notifyCatalogueChanged(env, _ctx);
      return json({ updated, skipped, errors: errors.slice(0, 20) }, 200, corsHeaders);
    }

    // ----- Site settings (analytics ids, deploy hook, media base) -----
    if (path === '/api/admin/settings' && method === 'GET') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      let videosText = '';
      try {
        const parsed = JSON.parse((await env.ORDERS.get('config:ventures_videos')) || '[]');
        if (Array.isArray(parsed)) videosText = parsed.join('\n');
      } catch {
        /* malformed config – empty field */
      }
      return json(
        {
          ga4: (await env.ORDERS.get('config:analytics_ga4')) || '',
          metaPixel: (await env.ORDERS.get('config:analytics_meta_pixel')) || '',
          deployHook: (await env.ORDERS.get('config:pages_deploy_hook')) || '',
          mediaBase: (await env.ORDERS.get('config:media_base_url')) || '',
          taxRate: (await env.ORDERS.get('config:store_tax_rate')) || '',
          venturesVideos: videosText,
          localLlmModel: (await env.ORDERS.get('config:local_llm_model')) || '',
          localLlmFallbackHost: (await env.ORDERS.get('config:local_llm_fallback_host')) || '',
          socialApiEndpoint: (await env.ORDERS.get('config:social_api_endpoint')) || '',
          socialPlatforms: (await env.ORDERS.get('config:social_platforms')) || '',
          socialApiConfigured: Boolean(await env.ORDERS.get('config:social_api_key'))
        },
        200,
        corsHeaders
      );
    }

    if (path === '/api/admin/settings' && method === 'PUT') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const changed = [];
      const save = async (kvKey, value) => {
        if (value) await env.ORDERS.put(kvKey, value);
        else await env.ORDERS.delete(kvKey);
        changed.push(kvKey);
      };
      // A pasted snippet or a bare id is accepted – the id is extracted.
      if (body.ga4 !== undefined) {
        const raw = String(body.ga4 || '').trim();
        const match = raw.match(/G-[A-Z0-9]{4,}/i);
        if (raw && !match) return json({ error: 'invalid_ga4_id' }, 400, corsHeaders);
        await save('config:analytics_ga4', match ? match[0].toUpperCase() : '');
      }
      if (body.metaPixel !== undefined) {
        const raw = String(body.metaPixel || '').trim();
        const match = raw.match(/(\d{10,})/);
        if (raw && !match) return json({ error: 'invalid_meta_pixel' }, 400, corsHeaders);
        await save('config:analytics_meta_pixel', match ? match[1] : '');
      }
      if (body.deployHook !== undefined) {
        const hook = String(body.deployHook || '')
          .trim()
          .slice(0, 500);
        if (hook && !/^https:\/\//.test(hook)) {
          return json({ error: 'invalid_deploy_hook' }, 400, corsHeaders);
        }
        await save('config:pages_deploy_hook', hook);
      }
      if (body.mediaBase !== undefined) {
        const base = String(body.mediaBase || '')
          .trim()
          .slice(0, 300);
        if (base && !/^https:\/\//.test(base)) {
          return json({ error: 'invalid_media_base' }, 400, corsHeaders);
        }
        await save('config:media_base_url', base);
      }
      if (body.taxRate !== undefined) {
        const rate = body.taxRate === '' || body.taxRate == null ? 0 : parseFloat(body.taxRate);
        if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
          return json({ error: 'invalid_tax_rate' }, 400, corsHeaders);
        }
        await save('config:store_tax_rate', rate > 0 ? String(rate) : '');
      }
      if (body.venturesVideos !== undefined) {
        const lines = String(body.venturesVideos || '')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, 5);
        for (const line of lines) {
          if (!/^https:\/\//.test(line))
            return json({ error: 'invalid_video_url' }, 400, corsHeaders);
        }
        await save('config:ventures_videos', lines.length ? JSON.stringify(lines) : '');
      }
      if (body.localLlmModel !== undefined) {
        const model = String(body.localLlmModel || '')
          .trim()
          .slice(0, 200);
        if (model && !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(model)) {
          return json({ error: 'invalid_model_id' }, 400, corsHeaders);
        }
        await save('config:local_llm_model', model);
      }
      // Mirror host used when huggingface.co is unreachable (same layout).
      if (body.localLlmFallbackHost !== undefined) {
        const host = String(body.localLlmFallbackHost || '')
          .trim()
          .replace(/\/+$/, '')
          .slice(0, 300);
        if (host && !/^https:\/\//.test(host)) {
          return json({ error: 'invalid_fallback_host' }, 400, corsHeaders);
        }
        await save('config:local_llm_fallback_host', host);
      }
      // Unified social publisher (e.g. Ayrshare) – the key is write-only.
      if (body.socialApiEndpoint !== undefined) {
        const endpoint = String(body.socialApiEndpoint || '')
          .trim()
          .slice(0, 300);
        if (endpoint && !/^https:\/\//.test(endpoint)) {
          return json({ error: 'invalid_social_endpoint' }, 400, corsHeaders);
        }
        await save('config:social_api_endpoint', endpoint);
      }
      if (body.socialApiKey !== undefined && String(body.socialApiKey || '').trim()) {
        await save('config:social_api_key', String(body.socialApiKey).trim().slice(0, 300));
      }
      if (body.socialApiClear === true) {
        await save('config:social_api_key', '');
      }
      if (body.socialPlatforms !== undefined) {
        const list = String(body.socialPlatforms || '')
          .split(',')
          .map((item) => item.trim().toLowerCase())
          .filter((item) => SOCIAL_PLATFORMS.includes(item));
        await save('config:social_platforms', [...new Set(list)].join(','));
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_site_settings',
        'settings',
        'site',
        'Updated: ' + (changed.join(', ') || 'nothing'),
        clientIP(request)
      );
      return json({ ok: true, changed }, 200, corsHeaders);
    }

    // Fire the deploy hook once on demand so the owner can verify it.
    if (path === '/api/admin/settings/test-deploy' && method === 'POST') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const hook = await env.ORDERS.get('config:pages_deploy_hook');
      if (!hook) return json({ error: 'deploy_hook_not_set' }, 400, corsHeaders);
      try {
        const res = await fetchT(hook, { method: 'POST' });
        return json({ ok: res.ok, status: res.status }, 200, corsHeaders);
      } catch {
        return json({ ok: false, status: 0 }, 200, corsHeaders);
      }
    }

    // ----- Inline page content overrides (visual editor on public pages) -----
    if (path === '/api/admin/content' && method === 'GET') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const scopeFilter = String(url.searchParams.get('scope') || '')
        .trim()
        .slice(0, 180);
      const rows = scopeFilter
        ? await env.ADMIN_DB.prepare(
            'SELECT scope, selector, kind, value, updated_at FROM content_overrides WHERE scope = ? ORDER BY selector'
          )
            .bind(scopeFilter)
            .all()
        : await env.ADMIN_DB.prepare(
            'SELECT scope, selector, kind, value, updated_at FROM content_overrides ORDER BY scope, selector LIMIT 1000'
          ).all();
      return json({ overrides: rows.results || [] }, 200, corsHeaders);
    }

    if (path === '/api/admin/content' && method === 'PUT') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const scope = String(body.scope || '')
        .trim()
        .slice(0, 180);
      const selector = String(body.selector || '').trim();
      const kind = body.kind === 'image' ? 'image' : 'text';
      if (
        !/^\/(?!\/)[^\s]*$/.test(scope) ||
        /^\/(admin|api)(\/|$)/.test(scope) ||
        scope.includes('..')
      ) {
        return json({ error: 'invalid_scope' }, 400, corsHeaders);
      }
      if (!/^[ti]:\d{1,4}$/.test(selector) || selector[0] !== kind[0]) {
        return json({ error: 'invalid_selector' }, 400, corsHeaders);
      }
      const value =
        kind === 'image'
          ? String(body.value || '')
              .trim()
              .slice(0, 800)
          : String(body.value ?? '')
              .trim()
              .slice(0, 4000);
      if (kind === 'image' && value && !/^https:\/\//.test(value) && !/^\/(?!\/)/.test(value)) {
        return json({ error: 'invalid_url' }, 400, corsHeaders);
      }
      const id = scope + '::' + selector;
      if (!value) {
        await env.ADMIN_DB.prepare('DELETE FROM content_overrides WHERE id = ?').bind(id).run();
      } else {
        await env.ADMIN_DB.prepare(
          `INSERT INTO content_overrides (id, scope, selector, kind, value, updated_at, updated_by)
           VALUES (?, ?, ?, ?, ?, datetime('now'), ?)
           ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, value = excluded.value,
             updated_at = datetime('now'), updated_by = excluded.updated_by`
        )
          .bind(id, scope, selector, kind, value, sessionUser.id)
          .run();
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        value ? 'update_page_content' : 'reset_page_content',
        'content_override',
        id,
        (kind === 'image' ? 'Image' : 'Text') + ' on ' + scope + ' #' + selector,
        clientIP(request)
      );
      return json({ ok: true, reset: !value }, 200, corsHeaders);
    }

    if (path === '/api/admin/content/image' && method === 'POST') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      if (!env.STORE_MEDIA) return json({ error: 'media_not_configured' }, 503, corsHeaders);
      let form;
      try {
        form = await request.formData();
      } catch {
        return json({ error: 'invalid_upload' }, 400, corsHeaders);
      }
      const file = form.get('file');
      if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') {
        return json({ error: 'invalid_upload' }, 400, corsHeaders);
      }
      const contentType = String(file.type || '');
      const ext =
        contentType === 'image/png'
          ? 'png'
          : contentType === 'image/webp'
            ? 'webp'
            : contentType === 'image/jpeg'
              ? 'jpg'
              : '';
      if (!ext) return json({ error: 'invalid_image_type' }, 400, corsHeaders);
      const buffer = await file.arrayBuffer();
      if (!buffer || buffer.byteLength === 0 || buffer.byteLength > 2 * 1024 * 1024) {
        return json({ error: 'invalid_image_size' }, 400, corsHeaders);
      }
      const head = new Uint8Array(buffer.slice(0, 12));
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isWebp =
        head[0] === 0x52 &&
        head[1] === 0x49 &&
        head[2] === 0x46 &&
        head[3] === 0x46 &&
        head[8] === 0x57 &&
        head[9] === 0x45 &&
        head[10] === 0x42 &&
        head[11] === 0x50;
      const magicOk =
        (ext === 'jpg' && isJpeg) || (ext === 'png' && isPng) || (ext === 'webp' && isWebp);
      if (!magicOk) return json({ error: 'invalid_image_content' }, 400, corsHeaders);
      const usage = await mediaUsage(env);
      if (usage.configured && usage.usedBytes + buffer.byteLength > usage.limitBytes) {
        return json({ error: 'storage_limit' }, 507, corsHeaders);
      }
      const key = 'content/' + crypto.randomUUID().slice(0, 12) + '.' + ext;
      await env.STORE_MEDIA.put(key, buffer, { httpMetadata: { contentType } });
      await env.ORDERS.delete('media:usage');
      const mediaBase = (
        (await env.ORDERS.get('config:media_base_url')) || 'https://alyafie.my/api/media'
      ).replace(/\/+$/, '');
      const imageUrl = mediaBase + '/' + key;
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'upload_page_image',
        'content_override',
        key,
        'Uploaded content image ' + key,
        clientIP(request)
      );
      return json({ ok: true, url: imageUrl }, 200, corsHeaders);
    }

    // ----- Social sharing (links always; publishing when a unified API is set) -----
    if (path === '/api/admin/share' && method === 'POST') {
      if (!can(sessionUser, 'products.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const shareUrl = String(body.url || '')
        .trim()
        .slice(0, 500);
      if (!/^https:\/\//.test(shareUrl)) return json({ error: 'invalid_url' }, 400, corsHeaders);
      const caption = String(body.caption || '')
        .trim()
        .slice(0, 500);
      const text = caption ? caption + ' ' + shareUrl : shareUrl;
      const enc = encodeURIComponent;
      const links = {
        whatsapp: 'https://wa.me/?text=' + enc(text),
        facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + enc(shareUrl),
        telegram: 'https://t.me/share/url?url=' + enc(shareUrl) + '&text=' + enc(caption),
        x: 'https://twitter.com/intent/tweet?text=' + enc(caption) + '&url=' + enc(shareUrl),
        linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(shareUrl)
      };
      const allowedSharePlatforms = await allowedSocialPlatforms(env);
      const platforms = Array.isArray(body.platforms)
        ? [
            ...new Set(
              body.platforms
                .map((item) => String(item || '').toLowerCase())
                .filter((item) => allowedSharePlatforms.includes(item))
            )
          ].slice(0, 10)
        : [];
      let published = null;
      if (platforms.length) {
        // One unified publisher (e.g. Ayrshare) instead of five OAuth apps.
        const endpoint = await env.ORDERS.get('config:social_api_endpoint');
        const apiKey = await env.ORDERS.get('config:social_api_key');
        if (!endpoint || !apiKey) {
          return json({ links, error: 'social_not_configured' }, 409, corsHeaders);
        }
        const mediaUrl = String(body.mediaUrl || '')
          .trim()
          .slice(0, 500);
        try {
          const res = await fetchT(endpoint, {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              post: text,
              platforms: providerPlatforms(platforms, endpoint),
              ...(mediaUrl && /^https:\/\//.test(mediaUrl) ? { mediaUrls: [mediaUrl] } : {})
            })
          });
          const detail = await res.json().catch(() => ({}));
          published = {
            ok: res.ok,
            status: res.status,
            detail: JSON.stringify(detail).slice(0, 300)
          };
        } catch {
          published = { ok: false, status: 0, detail: 'network' };
        }
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'share_product',
        'marketing',
        shareUrl.slice(0, 60),
        platforms.length ? 'Published: ' + platforms.join(',') : 'Share links',
        clientIP(request)
      );
      return json({ links, published }, 200, corsHeaders);
    }

    // ----- Store discounts (Phase 3) -----
    if (path === '/api/admin/discounts' && method === 'GET') {
      if (!can(sessionUser, 'discounts.view'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const rows = await env.ADMIN_DB.prepare(
        'SELECT * FROM discounts ORDER BY created_at DESC LIMIT 200'
      ).all();
      return json({ discounts: rows.results }, 200, corsHeaders);
    }

    if (path === '/api/admin/discounts' && method === 'POST') {
      if (!can(sessionUser, 'discounts.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const code = normalizeDiscountCode(body.code);
      const kind = body.kind === 'fixed' ? 'fixed' : 'percent';
      const value = parseInt(body.value, 10);
      if (!/^[A-Z0-9_-]{3,40}$/.test(code))
        return json({ error: 'invalid_code' }, 400, corsHeaders);
      if (!Number.isInteger(value) || value <= 0 || (kind === 'percent' && value > 100)) {
        return json({ error: 'invalid_value' }, 400, corsHeaders);
      }
      const minSubtotal = Math.max(parseInt(body.minSubtotalCents ?? '0', 10) || 0, 0);
      const maxUses =
        body.maxUses == null || body.maxUses === ''
          ? null
          : Math.max(parseInt(body.maxUses, 10) || 0, 1);
      const startsAt = body.startsAt ? String(body.startsAt).slice(0, 30) : null;
      const endsAt = body.endsAt ? String(body.endsAt).slice(0, 30) : null;
      const existing = await env.ADMIN_DB.prepare(
        'SELECT id FROM discounts WHERE code = ? COLLATE NOCASE'
      )
        .bind(code)
        .first();
      if (existing) return json({ error: 'code_exists' }, 409, corsHeaders);
      const id = makeId();
      await env.ADMIN_DB.prepare(
        `INSERT INTO discounts (id, code, kind, value, min_subtotal_cents, starts_at, ends_at, max_uses, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(id, code, kind, value, minSubtotal, startsAt, endsAt, maxUses, sessionUser.id)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'create_discount',
        'discount',
        code,
        kind + ' ' + value,
        clientIP(request)
      );
      return json({ ok: true, id, code }, 200, corsHeaders);
    }

    const discountMatch = path.match(/^\/api\/admin\/discounts\/([^/]+)$/);
    if (discountMatch && method === 'PUT') {
      if (!can(sessionUser, 'discounts.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const discountId = decodeURIComponent(discountMatch[1]);
      const row = await env.ADMIN_DB.prepare('SELECT id, kind FROM discounts WHERE id = ?')
        .bind(discountId)
        .first();
      if (!row) return json({ error: 'discount_not_found' }, 404, corsHeaders);
      const body = await readBody(request);
      const fields = [];
      const values = [];
      if (body.active !== undefined) {
        fields.push('active = ?');
        values.push(body.active ? 1 : 0);
      }
      if (body.value !== undefined) {
        const value = parseInt(body.value, 10);
        if (!Number.isInteger(value) || value <= 0) {
          return json({ error: 'invalid_value' }, 400, corsHeaders);
        }
        // A percentage can never exceed 100 (same rule as creation); more
        // would produce a negative checkout total.
        if (row.kind === 'percent' && value > 100) {
          return json({ error: 'invalid_value' }, 400, corsHeaders);
        }
        fields.push('value = ?');
        values.push(value);
      }
      if (body.maxUses !== undefined) {
        fields.push('max_uses = ?');
        values.push(
          body.maxUses == null || body.maxUses === ''
            ? null
            : Math.max(parseInt(body.maxUses, 10) || 0, 1)
        );
      }
      if (body.endsAt !== undefined) {
        fields.push('ends_at = ?');
        values.push(body.endsAt ? String(body.endsAt).slice(0, 30) : null);
      }
      if (!fields.length) return json({ error: 'nothing_to_update' }, 400, corsHeaders);
      values.push(discountId);
      await env.ADMIN_DB.prepare(`UPDATE discounts SET ${fields.join(', ')} WHERE id = ?`)
        .bind(...values)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_discount',
        'discount',
        discountId,
        'Updated ' + fields.length + ' field(s)',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    if (discountMatch && method === 'DELETE') {
      if (!can(sessionUser, 'discounts.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const discountId = decodeURIComponent(discountMatch[1]);
      // Deactivate – past orders keep referring to the code.
      const upd = await env.ADMIN_DB.prepare('UPDATE discounts SET active = 0 WHERE id = ?')
        .bind(discountId)
        .run();
      if (!upd.meta || upd.meta.changes === 0) {
        return json({ error: 'discount_not_found' }, 404, corsHeaders);
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'deactivate_discount',
        'discount',
        discountId,
        'Deactivated',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Returns / RMA (Phase 3) -----
    if (path === '/api/admin/returns' && method === 'GET') {
      if (!can(sessionUser, 'returns.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const rows = await env.ADMIN_DB.prepare(
        `SELECT r.*, o.ref AS order_ref, o.customer_email, oi.name_snapshot,
                  oi.unit_price_cents
           FROM returns r
           LEFT JOIN orders o ON o.id = r.order_id
           LEFT JOIN order_items oi ON oi.id = r.order_item_id
           ORDER BY r.created_at DESC LIMIT 200`
      ).all();
      return json({ returns: rows.results }, 200, corsHeaders);
    }

    const returnMatch = path.match(/^\/api\/admin\/returns\/([^/]+)$/);
    if (returnMatch && method === 'PUT') {
      if (!can(sessionUser, 'returns.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const returnId = decodeURIComponent(returnMatch[1]);
      const body = await readBody(request);
      const action = String(body.action || '');
      const row = await env.ADMIN_DB.prepare('SELECT * FROM returns WHERE id = ?')
        .bind(returnId)
        .first();
      if (!row) return json({ error: 'return_not_found' }, 404, corsHeaders);
      if (action === 'approve' || action === 'reject') {
        const next = action === 'approve' ? 'approved' : 'rejected';
        const upd = await env.ADMIN_DB.prepare(
          "UPDATE returns SET status = ?, handled_by = ?, updated_at = datetime('now') WHERE id = ? AND status = 'requested'"
        )
          .bind(next, sessionUser.id, returnId)
          .run();
        if (!upd.meta || upd.meta.changes === 0) {
          return json({ error: 'invalid_transition' }, 409, corsHeaders);
        }
      } else if (action === 'receive') {
        // Restock exactly once: the guarded UPDATE is the lock.
        const claim = await env.ADMIN_DB.prepare(
          "UPDATE returns SET status = 'received', restocked = 1, handled_by = ?, updated_at = datetime('now') WHERE id = ? AND status IN ('requested', 'approved') AND restocked = 0"
        )
          .bind(sessionUser.id, returnId)
          .run();
        if (!claim.meta || claim.meta.changes === 0) {
          return json({ error: 'invalid_transition' }, 409, corsHeaders);
        }
        const item = await env.ADMIN_DB.prepare(
          'SELECT stock_item_id FROM order_items WHERE id = ?'
        )
          .bind(row.order_item_id)
          .first();
        if (item && item.stock_item_id) {
          await env.ADMIN_DB.prepare(
            "UPDATE stock_items SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ?"
          )
            .bind(row.quantity, item.stock_item_id)
            .run();
          await env.ADMIN_DB.prepare(
            `INSERT INTO stock_adjustments (id, stock_item_id, change_type, quantity_change, reason)
               VALUES (?, ?, 'refund', ?, ?)`
          )
            .bind(makeId(), item.stock_item_id, row.quantity, 'Return ' + returnId)
            .run();
        }
      } else {
        return json({ error: 'invalid_action' }, 400, corsHeaders);
      }
      await env.ADMIN_DB.prepare(
        "INSERT INTO order_events (id, order_id, type, actor_id, detail) VALUES (?, ?, 'return', ?, ?)"
      )
        .bind(makeId(), row.order_id, sessionUser.id, action + ' · return ' + returnId)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'return_' + action,
        'return',
        returnId,
        'Return ' + action,
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Review moderation (Phase 3) -----
    if (path === '/api/admin/reviews' && method === 'GET') {
      if (!can(sessionUser, 'reviews.moderate'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const status = url.searchParams.get('status') || '';
      const query = `SELECT r.*, p.name_en AS product_name FROM product_reviews r
                       LEFT JOIN products p ON p.id = r.product_id`;
      const rows = status
        ? await env.ADMIN_DB.prepare(
            query + ' WHERE r.status = ? ORDER BY r.created_at DESC LIMIT 200'
          )
            .bind(status)
            .all()
        : await env.ADMIN_DB.prepare(query + ' ORDER BY r.created_at DESC LIMIT 200').all();
      return json({ reviews: rows.results }, 200, corsHeaders);
    }

    const reviewModerateMatch = path.match(/^\/api\/admin\/reviews\/([^/]+)$/);
    if (reviewModerateMatch && method === 'PUT') {
      if (!can(sessionUser, 'reviews.moderate'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const status = String(body.status || '');
      if (!['approved', 'rejected', 'pending'].includes(status)) {
        return json({ error: 'invalid_status' }, 400, corsHeaders);
      }
      const reviewId = decodeURIComponent(reviewModerateMatch[1]);
      const upd = await env.ADMIN_DB.prepare(
        "UPDATE product_reviews SET status = ?, moderated_by = ?, moderated_at = datetime('now') WHERE id = ?"
      )
        .bind(status, sessionUser.id, reviewId)
        .run();
      if (!upd.meta || upd.meta.changes === 0) {
        return json({ error: 'review_not_found' }, 404, corsHeaders);
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'moderate_review',
        'product_review',
        reviewId,
        'Review ' + status,
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Travel content reviews (hotels, places, cities, destinations) -----
    if (path === '/api/admin/travel-reviews' && method === 'GET') {
      if (!can(sessionUser, 'reviews.moderate'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const status = String(url.searchParams.get('status') || '');
      const allowed = ['pending', 'approved', 'rejected'];
      const rows = allowed.includes(status)
        ? await env.ADMIN_DB.prepare(
            'SELECT * FROM travel_reviews WHERE status = ? ORDER BY created_at DESC LIMIT 200'
          )
            .bind(status)
            .all()
        : await env.ADMIN_DB.prepare(
            'SELECT * FROM travel_reviews ORDER BY created_at DESC LIMIT 200'
          ).all();
      return json({ reviews: rows.results || [] }, 200, corsHeaders);
    }

    const travelReviewMatch = path.match(/^\/api\/admin\/travel-reviews\/([^/]+)$/);
    if (travelReviewMatch && method === 'PUT') {
      if (!can(sessionUser, 'reviews.moderate'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const status = String(body.status || '');
      if (!['approved', 'rejected', 'pending'].includes(status)) {
        return json({ error: 'invalid_status' }, 400, corsHeaders);
      }
      const reviewId = decodeURIComponent(travelReviewMatch[1]);
      const upd = await env.ADMIN_DB.prepare(
        "UPDATE travel_reviews SET status = ?, moderated_by = ?, moderated_at = datetime('now') WHERE id = ?"
      )
        .bind(status, sessionUser.id, reviewId)
        .run();
      if (!upd.meta || upd.meta.changes === 0) {
        return json({ error: 'review_not_found' }, 404, corsHeaders);
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'moderate_travel_review',
        'travel_review',
        reviewId,
        'Travel review ' + status,
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    if (travelReviewMatch && method === 'DELETE') {
      if (!can(sessionUser, 'reviews.moderate'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const reviewId = decodeURIComponent(travelReviewMatch[1]);
      const del = await env.ADMIN_DB.prepare('DELETE FROM travel_reviews WHERE id = ?')
        .bind(reviewId)
        .run();
      if (!del.meta || del.meta.changes === 0) {
        return json({ error: 'review_not_found' }, 404, corsHeaders);
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'delete_travel_review',
        'travel_review',
        reviewId,
        'Deleted travel review',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- First-party site analytics overview (GA4-style dashboard) -----
    if (path === '/api/admin/analytics/overview' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const days = Math.min(
        Math.max(parseInt(url.searchParams.get('days') || '28', 10) || 28, 1),
        365
      );
      const overview = await buildAnalyticsOverview(env, days);
      return json(overview, 200, corsHeaders);
    }

    // ----- eCommerce analytics (Phase 3) -----
    if (path === '/api/admin/analytics/ecommerce' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const days = Math.min(
        Math.max(parseInt(url.searchParams.get('days') || '30', 10) || 30, 1),
        365
      );
      const since = '-' + days + ' days';
      const paidFilter =
        "o.business = 'ecommerce' AND o.payment_status IN ('paid', 'refunded', 'partially_refunded') AND o.created_at >= datetime('now', ?)";
      const totals = await env.ADMIN_DB.prepare(
        `SELECT COUNT(*) AS orders, COALESCE(SUM(total_cents), 0) AS revenue
           FROM orders o WHERE ${paidFilter}`
      )
        .bind(since)
        .first();
      const refunds = await env.ADMIN_DB.prepare(
        `SELECT COALESCE(SUM(refund_amount_cents), 0) AS refunded FROM orders
           WHERE business = 'ecommerce' AND refund_id IS NOT NULL AND created_at >= datetime('now', ?)`
      )
        .bind(since)
        .first();
      const units = await env.ADMIN_DB.prepare(
        `SELECT COALESCE(SUM(oi.quantity), 0) AS units FROM order_items oi
           JOIN orders o ON o.id = oi.order_id WHERE ${paidFilter}`
      )
        .bind(since)
        .first();
      const top = await env.ADMIN_DB.prepare(
        `SELECT oi.variant_id, oi.name_snapshot, SUM(oi.quantity) AS units,
                  SUM(oi.line_total_cents) AS revenue
           FROM order_items oi JOIN orders o ON o.id = oi.order_id
           WHERE ${paidFilter}
           GROUP BY oi.variant_id ORDER BY units DESC LIMIT 10`
      )
        .bind(since)
        .all();
      const series = await env.ADMIN_DB.prepare(
        `SELECT substr(o.created_at, 1, 10) AS date, COUNT(*) AS orders,
                  COALESCE(SUM(o.total_cents), 0) AS amount
           FROM orders o WHERE ${paidFilter}
           GROUP BY substr(o.created_at, 1, 10) ORDER BY date`
      )
        .bind(since)
        .all();
      const stock = await env.ADMIN_DB.prepare(
        `SELECT COALESCE(SUM(quantity * COALESCE(unit_cost, 0)), 0) AS value,
                  COALESCE(SUM(quantity), 0) AS units,
                  COALESCE(SUM(CASE WHEN (quantity - reserved) <= low_stock_threshold THEN 1 ELSE 0 END), 0) AS low
           FROM stock_items`
      ).first();
      const openReturns = await env.ADMIN_DB.prepare(
        "SELECT COUNT(*) AS c FROM returns WHERE status IN ('requested', 'approved', 'received')"
      ).first();
      const pendingReviews = await env.ADMIN_DB.prepare(
        "SELECT COUNT(*) AS c FROM product_reviews WHERE status = 'pending'"
      ).first();
      const unfulfilled = await env.ADMIN_DB.prepare(
        "SELECT COUNT(*) AS c FROM orders WHERE business = 'ecommerce' AND payment_status = 'paid' AND fulfillment_status IN ('unfulfilled', 'processing')"
      ).first();
      // Top searches live in one bounded KV entry (see logSearchTerm).
      let topSearches = [];
      try {
        const raw = await env.ORDERS.get('search:top');
        const map = raw ? JSON.parse(raw) : {};
        topSearches = Object.entries(map)
          .map(([query, count]) => ({ query, count: Number(count) || 0 }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10);
      } catch {
        /* malformed analytics – ignore */
      }
      const subscribers = await env.ADMIN_DB.prepare(
        'SELECT COUNT(*) AS c FROM newsletter_subscribers WHERE unsubscribed_at IS NULL'
      ).first();
      const paidOrders = Number(totals.orders) || 0;
      const revenue = Number(totals.revenue) || 0;
      return json(
        {
          days,
          orders: paidOrders,
          revenue,
          averageOrderValue: paidOrders ? Math.round(revenue / paidOrders) : 0,
          units: Number(units.units) || 0,
          refunded: Number(refunds.refunded) || 0,
          topProducts: top.results || [],
          series: series.results || [],
          stock: {
            value: Number(stock.value) || 0,
            units: Number(stock.units) || 0,
            low: Number(stock.low) || 0
          },
          pending: {
            returns: Number(openReturns.c) || 0,
            reviews: Number(pendingReviews.c) || 0,
            unfulfilled: Number(unfulfilled.c) || 0
          },
          subscribers: subscribers ? Number(subscribers.c) || 0 : 0,
          funnel: {
            productViews: parseInt((await env.ORDERS.get('stat:product_view')) || '0', 10),
            checkouts: parseInt((await env.ORDERS.get('stat:store_checkout')) || '0', 10),
            paid: paidOrders
          },
          topSearches: topSearches.slice(0, 10)
        },
        200,
        corsHeaders
      );
    }

    // Stripe vs D1 reconciliation: re-check every recent store order against
    // its Stripe Checkout Session (paid status and amount).
    if (path === '/api/admin/analytics/reconciliation' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const days = Math.min(
        Math.max(parseInt(url.searchParams.get('days') || '30', 10) || 30, 1),
        365
      );
      const stripeKey = await stripeKeyForBusiness(env, env.ORDERS, 'ecommerce');
      if (!stripeKey) return json({ configured: false, issues: [] }, 200, corsHeaders);
      const localOrders = await env.ADMIN_DB.prepare(
        `SELECT ref, stripe_session_id, total_cents, payment_status FROM orders
           WHERE business = 'ecommerce' AND stripe_session_id IS NOT NULL
             AND created_at >= datetime('now', ?)
           ORDER BY created_at DESC LIMIT 50`
      )
        .bind('-' + days + ' days')
        .all();
      const issues = [];
      let checked = 0;
      for (const order of localOrders.results || []) {
        const res = await fetchT(
          'https://api.stripe.com/v1/checkout/sessions/' +
            encodeURIComponent(order.stripe_session_id),
          { headers: { Authorization: 'Bearer ' + stripeKey } }
        );
        if (!res.ok) {
          issues.push({ ref: order.ref, issue: 'stripe_lookup_failed' });
          continue;
        }
        checked++;
        const sessionData = await res.json().catch(() => ({}));
        const stripePaid = sessionData.payment_status === 'paid';
        const stripeAmount = Number(sessionData.amount_total) || 0;
        const localPaid = order.payment_status === 'paid';
        if (stripePaid && !localPaid) {
          issues.push({ ref: order.ref, issue: 'paid_in_stripe_not_locally' });
        } else if (!stripePaid && localPaid) {
          issues.push({ ref: order.ref, issue: 'paid_locally_not_in_stripe' });
        } else if (stripePaid && stripeAmount !== Number(order.total_cents)) {
          issues.push({
            ref: order.ref,
            issue: 'amount_mismatch',
            stripe: stripeAmount,
            local: Number(order.total_cents)
          });
        }
      }
      return json({ configured: true, checked, issues }, 200, corsHeaders);
    }

    // Day-by-day money comparison: Stripe balance transactions vs D1.
    // Only meaningful when the store has its own Stripe account.
    if (path === '/api/admin/analytics/payouts' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const days = Math.min(
        Math.max(parseInt(url.searchParams.get('days') || '30', 10) || 30, 1),
        90
      );
      const stripeKey = await stripeKeyForBusiness(env, env.ORDERS, 'ecommerce');
      if (!stripeKey) return json({ configured: false, days: [] }, 200, corsHeaders);
      const buckets = {};
      const bucket = (date) => {
        if (!buckets[date]) {
          buckets[date] = {
            date,
            stripePaid: 0,
            stripeRefunds: 0,
            localPaid: 0,
            localRefunds: 0,
            orders: 0
          };
        }
        return buckets[date];
      };
      const since = Math.floor(Date.now() / 1000) - days * 86400;
      let startingAfter = '';
      for (let page = 0; page < 5; page++) {
        const stripeUrl =
          'https://api.stripe.com/v1/balance_transactions?limit=100&created[gte]=' +
          since +
          (startingAfter ? '&starting_after=' + encodeURIComponent(startingAfter) : '');
        const res = await fetchT(stripeUrl, { headers: { Authorization: 'Bearer ' + stripeKey } });
        if (!res.ok) return json({ error: 'stripe_error' }, 502, corsHeaders);
        const data = await res.json().catch(() => ({}));
        for (const tx of data.data || []) {
          const date = new Date((Number(tx.created) || 0) * 1000).toISOString().slice(0, 10);
          const entry = bucket(date);
          if (tx.type === 'payment') entry.stripePaid += Number(tx.amount) || 0;
          else if (tx.type === 'refund') entry.stripeRefunds += Math.abs(Number(tx.amount) || 0);
        }
        if (!data.has_more || !data.data || data.data.length === 0) break;
        startingAfter = data.data[data.data.length - 1].id;
      }
      const local = await env.ADMIN_DB.prepare(
        `SELECT substr(created_at, 1, 10) AS date, COUNT(*) AS orders,
                  COALESCE(SUM(total_cents), 0) AS paid,
                  COALESCE(SUM(refund_amount_cents), 0) AS refunded
           FROM orders WHERE business = 'ecommerce' AND created_at >= datetime('now', ?)
           GROUP BY substr(created_at, 1, 10)`
      )
        .bind('-' + days + ' days')
        .all();
      for (const row of local.results || []) {
        const entry = bucket(row.date);
        entry.localPaid += Number(row.paid) || 0;
        entry.localRefunds += Number(row.refunded) || 0;
        entry.orders += Number(row.orders) || 0;
      }
      const rows = Object.values(buckets)
        .map((entry) => ({
          ...entry,
          diffPaid: entry.stripePaid - entry.localPaid,
          diffRefunds: entry.stripeRefunds - entry.localRefunds
        }))
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      return json({ configured: true, days, rows }, 200, corsHeaders);
    }

    // PDPA: everything stored about one customer, as JSON (super_admin).
    if (path === '/api/admin/customers/export' && method === 'GET') {
      if (sessionUser.role !== 'super_admin') {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const email = String(url.searchParams.get('email') || '')
        .trim()
        .toLowerCase();
      if (!email) return json({ error: 'missing_email' }, 400, corsHeaders);
      const orders = await env.ADMIN_DB.prepare(
        'SELECT * FROM orders WHERE lower(customer_email) = ?'
      )
        .bind(email)
        .all();
      const orderIds = (orders.results || []).map((o) => o.id);
      let items = [];
      let returnsRows = [];
      let events = [];
      let shipments = [];
      if (orderIds.length) {
        const placeholders = orderIds.map(() => '?').join(', ');
        const query = async (sql) =>
          (
            await env.ADMIN_DB.prepare(sql)
              .bind(...orderIds)
              .all()
          ).results || [];
        items = await query('SELECT * FROM order_items WHERE order_id IN (' + placeholders + ')');
        returnsRows = await query('SELECT * FROM returns WHERE order_id IN (' + placeholders + ')');
        events = await query('SELECT * FROM order_events WHERE order_id IN (' + placeholders + ')');
        shipments = await query('SELECT * FROM shipments WHERE order_id IN (' + placeholders + ')');
      }
      const reviews = await env.ADMIN_DB.prepare(
        'SELECT id, product_id, rating, title, body, status, created_at FROM product_reviews WHERE lower(customer_email) = ?'
      )
        .bind(email)
        .all();
      const notifications = await env.ADMIN_DB.prepare(
        'SELECT variant_id, created_at FROM stock_notifications WHERE lower(email) = ?'
      )
        .bind(email)
        .all();
      const tokens = await env.ADMIN_DB.prepare(
        'SELECT id, expires_at, used_at, created_at FROM account_tokens WHERE lower(email) = ?'
      )
        .bind(email)
        .all();
      // Quote-form leads live in KV.
      const leads = [];
      const leadList = await listAll(env.ORDERS, 'lead:');
      for (const key of leadList.keys) {
        const raw = await env.ORDERS.get(key.name);
        if (!raw) continue;
        const lead = JSON.parse(raw);
        if (String(lead.email || '').toLowerCase() === email) leads.push(lead);
      }
      const exported = {
        email,
        exportedAt: new Date().toISOString(),
        orders: orders.results || [],
        orderItems: items,
        returns: returnsRows,
        orderEvents: events,
        shipments,
        reviews: reviews.results || [],
        stockNotifications: notifications.results || [],
        accountTokens: tokens.results || [],
        leads
      };
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'export_customer_data',
        'customer',
        email,
        'PDPA data export',
        clientIP(request)
      );
      return json({ export: exported }, 200, corsHeaders);
    }

    // PDPA deletion: anonymise a customer while keeping the financial record.
    if (path === '/api/admin/customers/anonymize' && method === 'POST') {
      if (sessionUser.role !== 'super_admin') {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const body = await readBody(request);
      const email = String(body.email || '')
        .trim()
        .toLowerCase();
      const confirmEmail = String(body.confirmEmail || '')
        .trim()
        .toLowerCase();
      if (!email || email !== confirmEmail) {
        return json({ error: 'email_mismatch' }, 400, corsHeaders);
      }
      const placeholder = '[deleted]';
      let scrubbed = 0;
      const orderRows = await env.ADMIN_DB.prepare(
        'SELECT id FROM orders WHERE lower(customer_email) = ?'
      )
        .bind(email)
        .all();
      for (const row of orderRows.results || []) {
        await env.ADMIN_DB.prepare(
          `UPDATE orders SET customer_email = ?, customer_name = ?, customer_phone = ?,
               shipping_name = NULL, shipping_phone = NULL, shipping_address_1 = NULL, shipping_address_2 = NULL,
               shipping_city = NULL, shipping_state = NULL, shipping_postcode = NULL, notes = NULL,
               updated_at = datetime('now')
             WHERE id = ?`
        )
          .bind(placeholder, placeholder, placeholder, row.id)
          .run();
        await env.ADMIN_DB.prepare(
          "INSERT INTO order_events (id, order_id, type, detail) VALUES (?, ?, 'anonymised', 'Personal data removed (PDPA)')"
        )
          .bind(makeId(), row.id)
          .run();
        scrubbed++;
      }
      await env.ADMIN_DB.prepare(
        'UPDATE returns SET requested_by_email = ? WHERE lower(requested_by_email) = ?'
      )
        .bind(placeholder, email)
        .run();
      await env.ADMIN_DB.prepare(
        'UPDATE product_reviews SET customer_email = ? WHERE lower(customer_email) = ?'
      )
        .bind(placeholder, email)
        .run();
      await env.ADMIN_DB.prepare('DELETE FROM stock_notifications WHERE lower(email) = ?')
        .bind(email)
        .run();
      await env.ADMIN_DB.prepare('DELETE FROM account_tokens WHERE lower(email) = ?')
        .bind(email)
        .run();
      // KV copies: the order mirror and the quote-form leads.
      for (const prefix of ['order:', 'lead:']) {
        const list = await listAll(env.ORDERS, prefix);
        for (const key of list.keys) {
          const raw = await env.ORDERS.get(key.name);
          if (!raw) continue;
          let record;
          try {
            record = JSON.parse(raw);
          } catch {
            continue;
          }
          if (String(record.email || '').toLowerCase() !== email) continue;
          record.email = placeholder;
          if ('customerName' in record) record.customerName = placeholder;
          if ('name' in record) record.name = placeholder;
          if ('phone' in record) record.phone = placeholder;
          await env.ORDERS.put(key.name, JSON.stringify(record));
          scrubbed++;
        }
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'anonymise_customer',
        'customer',
        'sha:' + (await sha256Hex(email)).slice(0, 16),
        'PDPA deletion request processed (' + scrubbed + ' records)',
        clientIP(request)
      );
      return json({ ok: true, scrubbed }, 200, corsHeaders);
    }

    // Customer notes / block list (CRM-lite; a blocked email cannot check out).
    if (path === '/api/admin/customer-flags' && method === 'GET') {
      if (!can(sessionUser, 'orders.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const rows = await env.ADMIN_DB.prepare(
        'SELECT * FROM customer_flags ORDER BY updated_at DESC LIMIT 500'
      ).all();
      return json({ flags: rows.results }, 200, corsHeaders);
    }

    const customerFlagMatch = path.match(/^\/api\/admin\/customer-flags\/([^/]+)$/);
    if (customerFlagMatch && method === 'PUT') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const flagEmail = decodeURIComponent(customerFlagMatch[1]).trim().toLowerCase().slice(0, 160);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(flagEmail)) {
        return json({ error: 'invalid_email' }, 400, corsHeaders);
      }
      const body = await readBody(request);
      const existing = await env.ADMIN_DB.prepare(
        'SELECT notes, blocked FROM customer_flags WHERE email = ?'
      )
        .bind(flagEmail)
        .first();
      const notes =
        body.notes === undefined
          ? existing
            ? existing.notes
            : null
          : String(body.notes).slice(0, 2000);
      const blocked =
        body.blocked === undefined ? (existing ? existing.blocked : 0) : body.blocked ? 1 : 0;
      await env.ADMIN_DB.prepare(
        `INSERT INTO customer_flags (email, notes, blocked, updated_by) VALUES (?, ?, ?, ?)
           ON CONFLICT(email) DO UPDATE SET notes = excluded.notes, blocked = excluded.blocked,
             updated_by = excluded.updated_by, updated_at = datetime('now')`
      )
        .bind(flagEmail, notes, blocked, sessionUser.id)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_customer_flag',
        'customer',
        flagEmail,
        'Blocked: ' + blocked,
        clientIP(request)
      );
      return json({ ok: true, blocked: Boolean(blocked) }, 200, corsHeaders);
    }

    // ----- Social media queue (compose → schedule → publish) -----
    if (path === '/api/admin/social/posts' && method === 'GET') {
      if (!can(sessionUser, 'products.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const rows = await env.ADMIN_DB.prepare(
        'SELECT * FROM social_posts ORDER BY scheduled_at DESC LIMIT 100'
      ).all();
      return json({ posts: rows.results }, 200, corsHeaders);
    }

    if (path === '/api/admin/social/posts' && method === 'POST') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const caption = String(body.caption || '')
        .trim()
        .slice(0, 500);
      const shareUrl = String(body.url || '')
        .trim()
        .slice(0, 500);
      if (shareUrl && !/^https:\/\//.test(shareUrl)) {
        return json({ error: 'invalid_url' }, 400, corsHeaders);
      }
      if (!caption && !shareUrl) return json({ error: 'empty_post' }, 400, corsHeaders);
      const allowedPostPlatforms = await allowedSocialPlatforms(env);
      const platforms = Array.isArray(body.platforms)
        ? [
            ...new Set(
              body.platforms
                .map((item) => String(item || '').toLowerCase())
                .filter((item) => allowedPostPlatforms.includes(item))
            )
          ]
        : [];
      if (!platforms.length) return json({ error: 'no_platforms' }, 400, corsHeaders);
      const scheduledAt = /^\d{4}-\d{2}-\d{2}/.test(String(body.scheduledAt || ''))
        ? String(body.scheduledAt).slice(0, 30)
        : new Date().toISOString();
      const id = makeId();
      await env.ADMIN_DB.prepare(
        `INSERT INTO social_posts (id, caption, url, media_url, platforms, scheduled_at, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          caption,
          shareUrl || null,
          String(body.mediaUrl || '').slice(0, 500) || null,
          platforms.join(','),
          scheduledAt,
          sessionUser.id
        )
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'create_social_post',
        'social_post',
        id,
        platforms.join(',') + ' @ ' + scheduledAt,
        clientIP(request)
      );
      return json({ ok: true, id }, 200, corsHeaders);
    }

    const socialPostMatch = path.match(/^\/api\/admin\/social\/posts\/([^/]+)(\/publish)?$/);
    if (socialPostMatch && socialPostMatch[2] && method === 'POST') {
      // Publishing to the company's public accounts is a settings-level action.
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const postId = decodeURIComponent(socialPostMatch[1]);
      const post = await env.ADMIN_DB.prepare(
        "SELECT * FROM social_posts WHERE id = ? AND status = 'pending'"
      )
        .bind(postId)
        .first();
      if (!post) return json({ error: 'post_not_found' }, 404, corsHeaders);
      const result = await publishSocialPost(env, post);
      await env.ADMIN_DB.prepare(
        "UPDATE social_posts SET status = ?, published_at = datetime('now'), result = ? WHERE id = ? AND status = 'pending'"
      )
        .bind(result.ok ? 'sent' : 'failed', String(result.reason || '').slice(0, 300), postId)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'publish_social_post',
        'social_post',
        postId,
        result.ok ? 'Published' : 'Failed: ' + result.reason,
        clientIP(request)
      );
      return json({ ok: result.ok, reason: result.reason }, result.ok ? 200 : 502, corsHeaders);
    }

    if (socialPostMatch && method === 'DELETE') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const postId = decodeURIComponent(socialPostMatch[1]);
      const upd = await env.ADMIN_DB.prepare(
        "UPDATE social_posts SET status = 'cancelled' WHERE id = ? AND status = 'pending'"
      )
        .bind(postId)
        .run();
      if (!upd.meta || upd.meta.changes === 0) {
        return json({ error: 'post_not_found' }, 404, corsHeaders);
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'cancel_social_post',
        'social_post',
        postId,
        'Cancelled',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Orders endpoint -----
    // D1 store orders merged with legacy KV records and travel quote leads,
    // scoped to the caller's business unit (leaders and group see all).
    if (path === '/api/admin/orders' && method === 'GET') {
      if (!can(sessionUser, 'orders.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const isLeader = sessionUser.role === 'super_admin';
      const scope = sessionUser.business || 'group';
      const seesAll = isLeader || scope === 'group';

      // Business-unit staff only ever receive their own unit's orders, so the
      // scope filter is pushed into D1 (and the child tables follow it via a
      // subquery) instead of loading every unit's rows and discarding them.
      const scopeWhere = seesAll ? '' : ' WHERE business = ?';
      const scopeBinds = seesAll ? [] : [scope];
      const d1Rows = await env.ADMIN_DB.prepare(
        // Ceiling for one request; the list is paginated server-side below.
        'SELECT * FROM orders' + scopeWhere + ' ORDER BY created_at DESC LIMIT 2000'
      )
        .bind(...scopeBinds)
        .all();
      const allD1 = d1Rows.results || [];
      const d1Refs = new Set(allD1.map((o) => o.ref));
      const orderIdSubquery = 'SELECT id FROM orders' + scopeWhere;
      const itemRows = await env.ADMIN_DB.prepare(
        'SELECT * FROM order_items WHERE order_id IN (' + orderIdSubquery + ') ORDER BY rowid'
      )
        .bind(...scopeBinds)
        .all();
      const shipmentRows = await env.ADMIN_DB.prepare(
        'SELECT * FROM shipments WHERE order_id IN (' +
          orderIdSubquery +
          ') ORDER BY created_at DESC'
      )
        .bind(...scopeBinds)
        .all();
      const eventRows = await env.ADMIN_DB.prepare(
        'SELECT * FROM order_events WHERE order_id IN (' +
          orderIdSubquery +
          ') ORDER BY created_at DESC LIMIT 500'
      )
        .bind(...scopeBinds)
        .all();
      const itemsByOrder = {};
      for (const item of itemRows.results || []) {
        if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
        itemsByOrder[item.order_id].push(item);
      }
      const shipmentsByOrder = {};
      for (const shipment of shipmentRows.results || []) {
        if (!shipmentsByOrder[shipment.order_id]) shipmentsByOrder[shipment.order_id] = [];
        shipmentsByOrder[shipment.order_id].push(shipment);
      }
      const eventsByOrder = {};
      for (const ev of eventRows.results || []) {
        if (!eventsByOrder[ev.order_id]) eventsByOrder[ev.order_id] = [];
        eventsByOrder[ev.order_id].push(ev);
      }
      // Unit costs for the internal margin (never part of the buyer API).
      const stockCosts = await env.ADMIN_DB.prepare('SELECT id, unit_cost FROM stock_items').all();
      const costByStock = {};
      for (const stockRow of stockCosts.results || []) {
        if (stockRow.unit_cost != null) costByStock[stockRow.id] = Number(stockRow.unit_cost);
      }

      const orders = [];
      for (const o of allD1) {
        if (!seesAll && o.business !== scope) continue;
        const payload = orderPayload(
          o,
          itemsByOrder[o.id],
          eventsByOrder[o.id],
          shipmentsByOrder[o.id]
        );
        const rawItems = itemsByOrder[o.id] || [];
        payload.items = payload.items.map((item, index) => {
          const raw = rawItems[index];
          const unitCost = raw && raw.stock_item_id ? costByStock[raw.stock_item_id] : undefined;
          return unitCost == null
            ? item
            : { ...item, costCents: Math.round(unitCost * 100) * item.quantity };
        });
        const costCents = payload.items.reduce((sum, item) => sum + (item.costCents || 0), 0);
        orders.push({
          ...payload,
          type: 'order',
          source: 'store',
          amount: o.total_cents,
          total: o.total_cents / 100,
          at: o.created_at,
          packageId: (itemsByOrder[o.id] || []).map((i) => i.name_snapshot).join(' · '),
          shippingCost: o.shipping_cents,
          costCents,
          refund_id: o.refund_id,
          refund_amount: o.refund_amount_cents,
          updated_at: o.updated_at
        });
      }

      const variants = await env.ADMIN_DB.prepare('SELECT id FROM product_variants').all();
      const variantIds = new Set((variants.results || []).map((v) => v.id));
      const orderList = await listAll(env.ORDERS, 'order:');
      for (const key of orderList.keys) {
        const raw = await env.ORDERS.get(key.name);
        if (!raw) continue;
        const r = JSON.parse(raw);
        if (r.ref && d1Refs.has(r.ref)) continue;
        const baseId = String(r.packageId || '').split(':')[0];
        const business = r.business || (variantIds.has(baseId) ? 'ecommerce' : 'travel');
        if (!seesAll && business !== scope) continue;
        orders.push({
          ref: r.ref,
          sessionId: r.sessionId,
          amount: r.amount,
          total: r.total,
          currency: r.currency,
          email: r.email,
          customerName: r.customerName,
          phone: r.phone,
          packageId: r.packageId,
          mode: r.mode,
          travelDate: r.travelDate,
          addons: r.addons || [],
          shipping: r.shipping || null,
          shippingCost: r.shippingCost ?? null,
          refund_id: r.refund_id,
          refund_amount: r.refund_amount,
          refunded_at: r.refunded_at,
          at: r.at,
          status: r.status || 'paid',
          notes: r.notes || '',
          updated_at: r.updated_at || '',
          updated_by: r.updated_by || '',
          business,
          source: 'legacy',
          type: 'order'
        });
      }

      const leads = [];
      if (seesAll || scope === 'travel') {
        const leadList = await listAll(env.ORDERS, 'lead:');
        for (const key of leadList.keys) {
          const raw = await env.ORDERS.get(key.name);
          if (!raw) continue;
          const r = JSON.parse(raw);
          leads.push({
            name: r.name,
            phone: r.phone,
            email: r.email,
            dest: r.dest,
            notes: r.notes,
            marketing: r.marketing,
            business: r.business || 'travel',
            at: r.at,
            type: 'lead'
          });
        }
      }
      orders.sort((a, b) => new Date(b.at) - new Date(a.at));
      leads.sort((a, b) => new Date(b.at) - new Date(a.at));

      // ---- Server-side search / filter / sort / pagination ----
      const q = String(url.searchParams.get('q') || '')
        .trim()
        .toLowerCase()
        .slice(0, 80);
      const typeFilter = ['order', 'lead'].includes(url.searchParams.get('type') || '')
        ? url.searchParams.get('type')
        : '';
      const statusFilter = String(url.searchParams.get('status') || '')
        .trim()
        .slice(0, 20);
      const from = String(url.searchParams.get('from') || '')
        .trim()
        .slice(0, 10);
      const to = String(url.searchParams.get('to') || '')
        .trim()
        .slice(0, 10);
      const sortKey = ['date', 'amount', 'status', 'type'].includes(
        url.searchParams.get('sort') || ''
      )
        ? url.searchParams.get('sort')
        : 'date';
      const sortDir = url.searchParams.get('dir') === 'asc' ? 'asc' : 'desc';
      const limit = Math.min(
        Math.max(parseInt(url.searchParams.get('limit') || '20', 10) || 20, 1),
        100
      );
      const offset = Math.max(parseInt(url.searchParams.get('offset') || '0', 10) || 0, 0);

      const rows = [];
      for (const order of orders) rows.push({ type: 'order', at: order.at, order });
      for (const lead of leads) rows.push({ type: 'lead', at: lead.at, lead });
      const timeOf = (value) => {
        const parsed = new Date(String(value || '').replace(' ', 'T'));
        return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
      };
      const filteredRows = rows.filter((row) => {
        if (typeFilter && row.type !== typeFilter) return false;
        if (statusFilter) {
          if (row.type !== 'order') return false;
          if ((row.order.status || 'paid') !== statusFilter) return false;
        }
        const at = timeOf(row.at);
        if (from && at < new Date(from + 'T00:00:00').getTime()) return false;
        if (to && at > new Date(to + 'T23:59:59').getTime()) return false;
        if (!q) return true;
        const haystack = [
          row.order?.ref,
          row.order?.email,
          row.order?.phone,
          row.order?.customerName,
          row.order?.packageId,
          row.lead?.email,
          row.lead?.phone,
          row.lead?.name
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });
      const sortValue = (row) =>
        sortKey === 'amount'
          ? (row.order?.amount ?? 0)
          : sortKey === 'status'
            ? row.order?.status || (row.type === 'lead' ? 'new' : 'paid')
            : sortKey === 'type'
              ? row.type
              : timeOf(row.at);
      filteredRows.sort((a, b) => {
        const av = sortValue(a);
        const bv = sortValue(b);
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });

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
        {
          // Paginated unified list (orders + leads) for the admin table.
          rows: filteredRows.slice(offset, offset + limit),
          total: filteredRows.length,
          limit,
          offset,
          // Full lists stay for the existing exports / older clients.
          orders,
          leads,
          counts: { orders: orders.length, leads: leads.length }
        },
        200,
        corsHeaders
      );
    }

    // ----- Stock endpoints -----
    if (path === '/api/admin/stock' && method === 'GET') {
      if (!can(sessionUser, 'stock.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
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
      if (!can(sessionUser, 'stock.adjust')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const stockItemId = String(body.stock_item_id || '').trim();
      const changeType = String(body.change_type || '').trim();
      const quantityChange = parseInt(body.quantity_change || '0', 10);
      const reason = String(body.reason || '').trim();
      if (
        !stockItemId ||
        !changeType ||
        !Number.isInteger(quantityChange) ||
        quantityChange === 0 ||
        !['sale', 'restock', 'adjustment', 'refund'].includes(changeType)
      ) {
        return json({ error: 'invalid_stock_adjustment' }, 400, corsHeaders);
      }
      // Atomic relative update: concurrent adjustments cannot overwrite each other.
      const upd = await env.ADMIN_DB.prepare(
        "UPDATE stock_items SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ? AND quantity + ? >= 0"
      )
        .bind(quantityChange, stockItemId, quantityChange)
        .run();
      if (!upd.meta || upd.meta.changes === 0) {
        const exists = await env.ADMIN_DB.prepare('SELECT id FROM stock_items WHERE id = ?')
          .bind(stockItemId)
          .first();
        return exists
          ? json({ error: 'insufficient_stock' }, 409, corsHeaders)
          : json({ error: 'stock_item_not_found' }, 404, corsHeaders);
      }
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
      const after = await env.ADMIN_DB.prepare('SELECT quantity FROM stock_items WHERE id = ?')
        .bind(stockItemId)
        .first();
      return json({ ok: true, new_quantity: after ? after.quantity : null }, 200, corsHeaders);
    }

    // ----- User management (super_admin only) -----
    if (path === '/api/admin/users' && method === 'GET') {
      if (!can(sessionUser, 'users.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const users = await env.ADMIN_DB.prepare(
        `SELECT u.id, u.email, u.alias_email, u.name, u.role, u.business, u.is_active,
                  u.profile_photo_url, u.created_at, la.failures, la.locked_until,
                  (SELECT group_concat(up.permission || '=' || up.allowed)
                   FROM user_permissions up WHERE up.user_id = u.id) AS permission_overrides
           FROM admin_users u
           LEFT JOIN login_attempts la ON la.user_id = u.id
           ORDER BY u.created_at DESC`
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
      if (!can(sessionUser, 'users.create')) return json({ error: 'forbidden' }, 403, corsHeaders);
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
      const business = normalizeBusiness(body.business, sessionUser.business || 'group');
      if (!email || !email.includes('@')) return json({ error: 'invalid_email' }, 400, corsHeaders);
      if (alias_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alias_email))
        return json({ error: 'invalid_email' }, 400, corsHeaders);
      if (!['super_admin', 'admin', 'staff'].includes(role))
        return json({ error: 'invalid_role' }, 400, corsHeaders);
      // Only a Supreme Leader can mint another Supreme Leader.
      if (role === 'super_admin' && sessionUser.role !== 'super_admin') {
        return json({ error: 'cannot_assign_super_admin' }, 403, corsHeaders);
      }
      // Nobody can create an account stronger than their own role: a new
      // 'admin' would otherwise inherit permissions the caller does not hold.
      if (sessionUser.role !== 'super_admin' && roleLevel(role) >= roleLevel(sessionUser.role)) {
        return json({ error: 'cannot_create_higher_role' }, 403, corsHeaders);
      }
      // Managers can only staff their own unit.
      if (sessionUser.role !== 'super_admin' && business !== (sessionUser.business || 'group')) {
        return json({ error: 'cannot_assign_business' }, 403, corsHeaders);
      }
      const existing = await env.ADMIN_DB.prepare(
        'SELECT id FROM admin_users WHERE email = ? OR (alias_email IS NOT NULL AND alias_email = ?)'
      )
        .bind(email, alias_email || '')
        .first();
      if (existing) return json({ error: 'user_exists' }, 409, corsHeaders);
      const id = makeId();
      await env.ADMIN_DB.prepare(
        'INSERT INTO admin_users (id, email, alias_email, name, role, business, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)'
      )
        .bind(id, email, alias_email, name, role, business)
        .run();
      await syncStaffChannels(env.ADMIN_DB, id, business, role);
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'create_user',
        'admin_user',
        id,
        `Created ${role}: ${email}`,
        clientIP(request)
      );
      return json(
        { ok: true, user: { id, email, alias_email, name, role, business } },
        200,
        corsHeaders
      );
    }

    // ----- Permission catalog (users.permissions) -----
    if (path === '/api/admin/permissions' && method === 'GET') {
      if (!can(sessionUser, 'users.permissions'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      return json({ permissions: PERMISSION_KEYS, roles: ROLE_PERMISSIONS }, 200, corsHeaders);
    }

    // Replace a user's per-permission overrides (empty object = role defaults).
    const userPermissionsMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/permissions$/);
    if (userPermissionsMatch && method === 'PUT') {
      if (!can(sessionUser, 'users.permissions'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const userId = decodeURIComponent(userPermissionsMatch[1]);
      const target = await env.ADMIN_DB.prepare(
        'SELECT id, email, role, business FROM admin_users WHERE id = ?'
      )
        .bind(userId)
        .first();
      if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
      if (userId === sessionUser.id) {
        return json({ error: 'cannot_modify_own_permissions' }, 403, corsHeaders);
      }
      if (target.role === 'super_admin') {
        return json({ error: 'cannot_modify_supreme_leader_permissions' }, 403, corsHeaders);
      }
      if (!canSeeBusiness(sessionUser, target.business)) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const body = await readBody(request);
      const raw =
        body.overrides && typeof body.overrides === 'object' && !Array.isArray(body.overrides)
          ? body.overrides
          : {};
      const entries = Object.entries(raw);
      if (entries.some(([permission]) => !PERMISSION_KEYS.includes(permission))) {
        return json({ error: 'invalid_permission' }, 400, corsHeaders);
      }
      // A delegated manager cannot exceed their own authority.
      if (sessionUser.role !== 'super_admin') {
        if (roleLevel(target.role) >= roleLevel(sessionUser.role)) {
          return json({ error: 'cannot_modify_higher_role' }, 403, corsHeaders);
        }
        const held = new Set(sessionUser.permissions || []);
        const overreach = entries.find(([permission, value]) => value && !held.has(permission));
        if (overreach) {
          return json(
            { error: 'cannot_grant_unheld_permission', permission: overreach[0] },
            403,
            corsHeaders
          );
        }
      }
      await env.ADMIN_DB.prepare('DELETE FROM user_permissions WHERE user_id = ?')
        .bind(userId)
        .run();
      for (const [permission, value] of entries) {
        await env.ADMIN_DB.prepare(
          'INSERT INTO user_permissions (user_id, permission, allowed, updated_by) VALUES (?, ?, ?, ?)'
        )
          .bind(userId, permission, value ? 1 : 0, sessionUser.id)
          .run();
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_user_permissions',
        'admin_user',
        userId,
        'Permissions: ' +
          (entries.map(([k, v]) => k + '=' + (v ? 'allow' : 'deny')).join(', ') || 'role defaults'),
        clientIP(request)
      );
      return json({ ok: true, overrides: Object.fromEntries(entries) }, 200, corsHeaders);
    }

    if (path.match(/^\/api\/admin\/users\/([^/]+)$/) && method === 'DELETE') {
      if (!can(sessionUser, 'users.delete')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const userId = path.match(/^\/api\/admin\/users\/([^/]+)$/)[1];
      if (userId === sessionUser.id) return json({ error: 'cannot_delete_self' }, 400, corsHeaders);
      // Supreme leaders cannot delete each other
      const target = await env.ADMIN_DB.prepare(
        'SELECT id, email, role, business FROM admin_users WHERE id = ?'
      )
        .bind(userId)
        .first();
      if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
      if (target.role === 'super_admin') {
        return json({ error: 'cannot_delete_supreme_leader' }, 403, corsHeaders);
      }
      // A delegated manager cannot delete a peer/higher role or another unit.
      if (sessionUser.role !== 'super_admin') {
        if (roleLevel(target.role) >= roleLevel(sessionUser.role)) {
          return json({ error: 'cannot_delete_higher_role' }, 403, corsHeaders);
        }
        if (!canSeeBusiness(sessionUser, target.business)) {
          return json({ error: 'forbidden' }, 403, corsHeaders);
        }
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
      if (!can(sessionUser, 'users.role')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const userId = path.match(/^\/api\/admin\/users\/([^/]+)\/role$/)[1];
      const target = await env.ADMIN_DB.prepare(
        'SELECT id, email, role, business FROM admin_users WHERE id = ?'
      )
        .bind(userId)
        .first();
      if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
      if (userId === sessionUser.id) {
        return json({ error: 'cannot_change_own_role' }, 403, corsHeaders);
      }
      // Cannot change supreme leader role
      if (target.role === 'super_admin')
        return json({ error: 'cannot_change_supreme_leader_role' }, 403, corsHeaders);
      const body = await readBody(request);
      const newRole = String(body.role || '').trim();
      if (!['super_admin', 'admin', 'staff'].includes(newRole))
        return json({ error: 'invalid_role' }, 400, corsHeaders);
      // Only a Supreme Leader can mint another Supreme Leader.
      if (newRole === 'super_admin' && sessionUser.role !== 'super_admin') {
        return json({ error: 'cannot_assign_super_admin' }, 403, corsHeaders);
      }
      // A delegated manager cannot touch a peer/higher role or another unit.
      if (sessionUser.role !== 'super_admin') {
        if (roleLevel(target.role) >= roleLevel(sessionUser.role)) {
          return json({ error: 'cannot_change_higher_role' }, 403, corsHeaders);
        }
        if (!canSeeBusiness(sessionUser, target.business)) {
          return json({ error: 'forbidden' }, 403, corsHeaders);
        }
        // …nor promote anyone above their own level.
        if (roleLevel(newRole) >= roleLevel(sessionUser.role)) {
          return json({ error: 'cannot_assign_higher_role' }, 403, corsHeaders);
        }
      }
      await env.ADMIN_DB.prepare(
        "UPDATE admin_users SET role = ?, updated_at = datetime('now') WHERE id = ?"
      )
        .bind(newRole, userId)
        .run();
      await syncStaffChannels(env.ADMIN_DB, userId, target.business || 'group', newRole);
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
      if (!can(sessionUser, 'profile.edit')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const userId = path.match(/^\/api\/admin\/users\/([^/]+)\/profile\/photo$/)[1];
      if (userId !== sessionUser.id && !can(sessionUser, 'profile.photo_others')) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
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
      if (!can(sessionUser, 'profile.edit')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const userId = path.match(/^\/api\/admin\/users\/([^/]+)\/profile\/photo$/)[1];
      // Users may only change their own photo; super_admin may change anyone's.
      if (userId !== sessionUser.id && !can(sessionUser, 'profile.photo_others')) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const target = await env.ADMIN_DB.prepare('SELECT id FROM admin_users WHERE id = ?')
        .bind(userId)
        .first();
      if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
      const body = await readBody(request);
      const photoUrl = String(body.photo_url || '').trim();
      // Empty clears the photo; anything else must be a plain https URL.
      if (photoUrl && !validPhotoUrl(photoUrl))
        return json({ error: 'invalid_photo_url' }, 400, corsHeaders);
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

    // ----- Audit logs (permission: audit.view) -----
    if (path === '/api/admin/audit' && method === 'GET') {
      if (!can(sessionUser, 'audit.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const limit = Math.min(
        Math.max(parseInt(url.searchParams.get('limit') || '50', 10) || 50, 1),
        500
      );
      const offset = Math.max(parseInt(url.searchParams.get('offset') || '0', 10) || 0, 0);
      const from = (url.searchParams.get('from') || '').trim();
      const to = (url.searchParams.get('to') || '').trim();
      const userId = (url.searchParams.get('user_id') || '').trim();
      const action = (url.searchParams.get('action') || '').trim();
      const resourceType = (url.searchParams.get('resource_type') || '').trim();
      const conditions = [];
      const filterParams = [];
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) {
        conditions.push('al.created_at >= ?');
        filterParams.push(from + ' 00:00:00');
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
        conditions.push('al.created_at <= ?');
        filterParams.push(to + ' 23:59:59');
      }
      if (userId) {
        conditions.push('al.user_id = ?');
        filterParams.push(userId);
      }
      if (action) {
        conditions.push('al.action = ?');
        filterParams.push(action);
      }
      if (resourceType) {
        conditions.push('al.resource_type = ?');
        filterParams.push(resourceType);
      }
      const whereSql = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
      const logs = await env.ADMIN_DB.prepare(
        `SELECT al.*, u.email AS actor_email FROM audit_logs al
           LEFT JOIN admin_users u ON u.id = al.user_id
           ${whereSql}
           ORDER BY al.created_at DESC LIMIT ? OFFSET ?`
      )
        .bind(...filterParams, limit, offset)
        .all();
      const totalRow = await env.ADMIN_DB.prepare(
        `SELECT COUNT(*) AS c FROM audit_logs al ${whereSql}`
      )
        .bind(...filterParams)
        .first();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'view_audit',
        'audit_logs',
        'all',
        'Viewed audit logs',
        clientIP(request)
      );
      const actions = await env.ADMIN_DB.prepare(
        'SELECT DISTINCT action FROM audit_logs ORDER BY action'
      ).all();
      const resourceTypes = await env.ADMIN_DB.prepare(
        'SELECT DISTINCT resource_type FROM audit_logs ORDER BY resource_type'
      ).all();
      const actors = await env.ADMIN_DB.prepare(
        `SELECT DISTINCT al.user_id, u.email FROM audit_logs al
           LEFT JOIN admin_users u ON u.id = al.user_id
           WHERE al.user_id IS NOT NULL ORDER BY u.email`
      ).all();
      return json(
        {
          logs: logs.results,
          total: totalRow ? totalRow.c : 0,
          limit,
          offset,
          facets: {
            actions: actions.results.map((r) => r.action),
            resourceTypes: resourceTypes.results.map((r) => r.resource_type),
            users: actors.results.map((r) => ({ id: r.user_id, email: r.email || r.user_id }))
          }
        },
        200,
        corsHeaders
      );
    }

    // ----- Daily reports (session-authenticated) -----
    if (path === '/api/admin/reports' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const list = await listAll(env.ORDERS, 'report:');
      const dates = list.keys
        .map((k) => k.name.replace('report:', ''))
        .sort()
        .reverse()
        .slice(0, 90);
      const reports = [];
      for (const d of dates) {
        const raw = await env.ORDERS.get('report:' + d);
        if (raw) reports.push(JSON.parse(raw));
      }
      // Live view of today until the scheduled report is stored (read-only).
      const today = malaysiaDate();
      if (!dates.includes(today)) {
        const live = await buildReport(env.ORDERS, today);
        live.live = true;
        reports.unshift(live);
      }
      return json({ reports }, 200, corsHeaders);
    }

    if (path === '/api/admin/reports/run' && method === 'POST') {
      if (!can(sessionUser, 'reports.run')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const report = await runDailyReport(env, env.ORDERS);
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'run_report',
        'daily_report',
        report.date,
        'Generated daily report',
        clientIP(request)
      );
      return json(report, 200, corsHeaders);
    }

    // Automatic daily report on/off (the cron itself stays configured).
    if (path === '/api/admin/reports/settings' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const raw = await env.ORDERS.get('config:report_enabled');
      return json({ enabled: raw !== '0' }, 200, corsHeaders);
    }

    if (path === '/api/admin/reports/settings' && method === 'PUT') {
      if (!can(sessionUser, 'reports.settings'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const enabled = body.enabled !== false;
      await env.ORDERS.put('config:report_enabled', enabled ? '1' : '0');
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_report_settings',
        'daily_report',
        'settings',
        'Automatic reports ' + (enabled ? 'enabled' : 'disabled'),
        clientIP(request)
      );
      return json({ ok: true, enabled }, 200, corsHeaders);
    }

    // ----- Analytics email report: dry run / manual send -----
    // POST /api/admin/analytics/report  { "send": false }  -> rendered report only
    // POST /api/admin/analytics/report  { "send": true }   -> also emails it
    if (path === '/api/admin/analytics/report' && method === 'POST') {
      if (!can(sessionUser, 'analytics.report'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      if (!env.CF_ANALYTICS_TOKEN) {
        return json({ error: 'analytics_not_configured' }, 503, corsHeaders);
      }
      const body = await readBody(request).catch(() => ({}));
      try {
        const report = await buildAnalyticsReport(env);
        let send = null;
        if (body && body.send === true) {
          send = await sendAnalyticsReportEmail(env);
        }
        await audit(
          env.ADMIN_DB,
          sessionUser,
          body && body.send === true ? 'send_analytics_report' : 'preview_analytics_report',
          'analytics_report',
          report.subject,
          body && body.send === true ? 'Sent analytics email' : 'Previewed analytics email',
          clientIP(request)
        );
        return json(
          {
            ok: true,
            subject: report.subject,
            insights: report.insights,
            text: report.text,
            html: report.html,
            send
          },
          200,
          corsHeaders
        );
      } catch (err) {
        return json(
          { error: 'analytics_failed', detail: String(err).slice(0, 200) },
          502,
          corsHeaders
        );
      }
    }

    const reportDateMatch = path.match(/^\/api\/admin\/reports\/(\d{4}-\d{2}-\d{2})$/);
    if (reportDateMatch && method === 'DELETE') {
      if (!can(sessionUser, 'reports.delete'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const day = reportDateMatch[1];
      await env.ORDERS.delete('report:' + day);
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'delete_report',
        'daily_report',
        day,
        'Deleted daily report',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Dashboard stats -----
    if (path === '/api/admin/stats' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const statsScope = sessionUser.business || 'group';
      const statsSeeAll = sessionUser.role === 'super_admin' || statsScope === 'group';
      const orderList = await listAll(env.ORDERS, 'order:');
      let revenue = 0;
      let ordersCount = 0;
      for (const key of orderList.keys) {
        const raw = await env.ORDERS.get(key.name);
        if (!raw) continue;
        try {
          const r = JSON.parse(raw);
          if (!statsSeeAll && r.business && r.business !== statsScope) continue;
          ordersCount += 1;
          revenue += Number(r.amount) || 0;
        } catch {
          /* skip malformed record */
        }
      }
      const leadList = await listAll(env.ORDERS, 'lead:');
      let stockItems = 0;
      let lowStock = 0;
      try {
        const all = await env.ADMIN_DB.prepare('SELECT COUNT(*) AS c FROM stock_items').first();
        stockItems = all ? all.c : 0;
        const low = await env.ADMIN_DB.prepare(
          'SELECT COUNT(*) AS c FROM stock_items WHERE (quantity - reserved) <= low_stock_threshold'
        ).first();
        lowStock = low ? low.c : 0;
      } catch {
        /* D1 not ready */
      }
      return json(
        {
          orders: ordersCount,
          leads: leadList.keys.length,
          revenue,
          stockItems,
          lowStock
        },
        200,
        corsHeaders
      );
    }

    // ----- 30-day revenue series (dashboard chart) -----
    if (path === '/api/admin/stats/revenue' && method === 'GET') {
      if (!can(sessionUser, 'reports.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const days = Math.min(
        Math.max(parseInt(url.searchParams.get('days') || '30', 10) || 30, 1),
        90
      );
      const series = new Map();
      const today = Date.now();
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date(today - i * 86400000).toISOString().slice(0, 10);
        series.set(date, { date, amount: 0, orders: 0 });
      }
      const orderList = await listAll(env.ORDERS, 'order:');
      for (const key of orderList.keys) {
        const raw = await env.ORDERS.get(key.name);
        if (!raw) continue;
        try {
          const record = JSON.parse(raw);
          const entry = series.get(String(record.at || '').slice(0, 10));
          if (!entry) continue;
          entry.amount += Number(record.amount) || 0;
          entry.orders += 1;
        } catch {
          /* skip malformed record */
        }
      }
      return json({ days, series: [...series.values()] }, 200, corsHeaders);
    }

    // ----- Low-stock alerts -----
    if (path === '/api/admin/alerts/low-stock' && method === 'GET') {
      if (!can(sessionUser, 'stock.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const items = await env.ADMIN_DB.prepare(
        `SELECT id, name, type, quantity, reserved, (quantity - reserved) AS available,
                  low_stock_threshold
           FROM stock_items WHERE (quantity - reserved) <= low_stock_threshold
           ORDER BY available ASC LIMIT 100`
      ).all();
      const enabled = (await env.ORDERS.get('config:low_stock_alerts')) === '1';
      return json({ items: items.results, enabled }, 200, corsHeaders);
    }

    if (path === '/api/admin/alerts/low-stock' && method === 'PUT') {
      if (!can(sessionUser, 'stock.alerts_manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const enabled = body.enabled !== false;
      await env.ORDERS.put('config:low_stock_alerts', enabled ? '1' : '0');
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_low_stock_alerts',
        'stock_items',
        'settings',
        'Low-stock alerts ' + (enabled ? 'enabled' : 'disabled'),
        clientIP(request)
      );
      return json({ ok: true, enabled }, 200, corsHeaders);
    }

    // ----- Order detail & lifecycle -----
    const orderStatusMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/status$/);
    if (orderStatusMatch && method === 'PUT') {
      if (!can(sessionUser, 'orders.update_status'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const ref = decodeURIComponent(orderStatusMatch[1]);
      const body = await readBody(request);
      const status = String(body.status || '').trim();
      if (!['paid', 'fulfilled', 'cancelled', 'refunded'].includes(status)) {
        return json({ error: 'invalid_status' }, 400, corsHeaders);
      }
      // A status change to "refunded" is a financial action: money only moves
      // through /refund (orders.refund + a real Stripe refund).
      if (status === 'refunded') {
        return json({ error: 'use_refund_endpoint' }, 409, corsHeaders);
      }
      const notes = body.notes === undefined ? null : String(body.notes).slice(0, 1000);
      // D1 store order first (for those, the KV record is only the mirror).
      const d1Order = await env.ADMIN_DB.prepare('SELECT id, business FROM orders WHERE ref = ?')
        .bind(ref)
        .first();
      if (!canSeeBusiness(sessionUser, await orderBusinessOf(env, ref, d1Order))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (d1Order) {
        await env.ADMIN_DB.prepare(
          `UPDATE orders SET status = ?,
               notes = COALESCE(?, notes), updated_at = datetime('now')
             WHERE id = ?`
        )
          .bind(status, notes, d1Order.id)
          .run();
        await env.ADMIN_DB.prepare(
          "INSERT INTO order_events (id, order_id, type, actor_id, detail) VALUES (?, ?, 'status', ?, ?)"
        )
          .bind(makeId(), d1Order.id, sessionUser.id, 'Set to ' + status)
          .run();
      }
      const raw = await env.ORDERS.get('order:' + ref);
      let record = null;
      if (raw) {
        record = JSON.parse(raw);
        record.status = status;
        if (notes !== null) record.notes = notes;
        record.updated_at = new Date().toISOString();
        record.updated_by = sessionUser.email;
        await env.ORDERS.put('order:' + ref, JSON.stringify(record));
        // Keep the session copy (used by the public status endpoints) in sync.
        if (record.sessionId) {
          await env.ORDERS.put('session:' + record.sessionId, JSON.stringify(record));
        }
      }
      if (!d1Order && !record) return json({ error: 'order_not_found' }, 404, corsHeaders);
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_order_status',
        'order',
        ref,
        'Status set to ' + status,
        clientIP(request)
      );
      return json({ ok: true, order: record || { ref, status } }, 200, corsHeaders);
    }

    const orderDetailMatch = path.match(/^\/api\/admin\/orders\/([^/]+)$/);
    if (orderDetailMatch && method === 'GET') {
      if (!can(sessionUser, 'orders.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const ref = decodeURIComponent(orderDetailMatch[1]);
      const d1Order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE ref = ?')
        .bind(ref)
        .first();
      if (!canSeeBusiness(sessionUser, await orderBusinessOf(env, ref, d1Order))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (d1Order) {
        const items = await env.ADMIN_DB.prepare(
          'SELECT * FROM order_items WHERE order_id = ? ORDER BY rowid'
        )
          .bind(d1Order.id)
          .all();
        const events = await env.ADMIN_DB.prepare(
          'SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at DESC'
        )
          .bind(d1Order.id)
          .all();
        const shipments = await env.ADMIN_DB.prepare(
          'SELECT * FROM shipments WHERE order_id = ? ORDER BY created_at DESC'
        )
          .bind(d1Order.id)
          .all();
        return json(
          {
            order: orderPayload(d1Order, items.results, events.results, shipments.results),
            source: 'store'
          },
          200,
          corsHeaders
        );
      }
      const raw = await env.ORDERS.get('order:' + ref);
      if (!raw) return json({ error: 'order_not_found' }, 404, corsHeaders);
      return json({ order: JSON.parse(raw), source: 'legacy' }, 200, corsHeaders);
    }

    // ----- Fraud screening: Stripe Radar risk for this payment -----
    const orderRiskMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/risk$/);
    if (orderRiskMatch && method === 'GET') {
      if (!can(sessionUser, 'orders.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const ref = decodeURIComponent(orderRiskMatch[1]);
      const d1Order = await env.ADMIN_DB.prepare(
        'SELECT business, stripe_payment_intent FROM orders WHERE ref = ?'
      )
        .bind(ref)
        .first();
      if (!canSeeBusiness(sessionUser, await orderBusinessOf(env, ref, d1Order))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const kvRaw = await env.ORDERS.get('order:' + ref);
      const kvRecord = kvRaw ? JSON.parse(kvRaw) : null;
      const business = (d1Order && d1Order.business) || (kvRecord && kvRecord.business) || 'travel';
      const stripeKey = await stripeKeyForBusiness(env, env.ORDERS, business);
      if (!stripeKey) return json({ error: 'stripe_not_configured' }, 503, corsHeaders);
      let paymentIntent = (d1Order && d1Order.stripe_payment_intent) || '';
      if (!paymentIntent && kvRecord && kvRecord.sessionId) {
        // Legacy records: the session knows its payment intent.
        const sessionRes = await fetchT(
          'https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(kvRecord.sessionId),
          { headers: { Authorization: 'Bearer ' + stripeKey } }
        );
        const sessionData = await sessionRes.json().catch(() => ({}));
        paymentIntent = sessionData.payment_intent || '';
      }
      if (!paymentIntent) return json({ error: 'no_payment_intent' }, 400, corsHeaders);
      const res = await fetchT(
        'https://api.stripe.com/v1/payment_intents/' +
          encodeURIComponent(paymentIntent) +
          '?expand[]=latest_charge',
        { headers: { Authorization: 'Bearer ' + stripeKey } }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return json({ error: 'stripe_error' }, 502, corsHeaders);
      const charge = data.latest_charge || {};
      const outcome = charge.outcome || {};
      return json(
        {
          riskLevel: outcome.risk_level || '',
          riskScore: outcome.risk_score == null ? null : outcome.risk_score,
          networkStatus: outcome.network_status || '',
          sellerMessage: outcome.seller_message || '',
          paid: Boolean(charge.paid),
          amount: charge.amount || 0,
          currency: charge.currency || ''
        },
        200,
        corsHeaders
      );
    }

    // ----- Fulfillment: create a shipment and notify the buyer -----
    const orderFulfillMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/fulfill$/);
    if (orderFulfillMatch && method === 'POST') {
      if (!can(sessionUser, 'fulfillment.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const ref = decodeURIComponent(orderFulfillMatch[1]);
      const order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE ref = ?')
        .bind(ref)
        .first();
      if (!order) return json({ error: 'order_not_found' }, 404, corsHeaders);
      if (!canSeeBusiness(sessionUser, order.business)) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (order.payment_status !== 'paid') {
        return json({ error: 'order_not_paid' }, 409, corsHeaders);
      }
      const body = await readBody(request);
      const carrier = String(body.carrier || '')
        .trim()
        .slice(0, 60);
      const trackingNumber = String(body.trackingNumber || '')
        .trim()
        .slice(0, 120);
      const trackingUrl = String(body.trackingUrl || '')
        .trim()
        .slice(0, 500);
      if (!carrier) return json({ error: 'invalid_shipment' }, 400, corsHeaders);
      if (trackingUrl && !/^https:\/\//.test(trackingUrl)) {
        return json({ error: 'invalid_tracking_url' }, 400, corsHeaders);
      }
      const shipmentId = makeId();
      await env.ADMIN_DB.prepare(
        `INSERT INTO shipments (id, order_id, carrier, tracking_number, tracking_url, status, shipped_at, created_by)
           VALUES (?, ?, ?, ?, ?, 'shipped', datetime('now'), ?)`
      )
        .bind(
          shipmentId,
          order.id,
          carrier,
          trackingNumber || null,
          trackingUrl || null,
          sessionUser.id
        )
        .run();
      await env.ADMIN_DB.prepare(
        `UPDATE orders SET fulfillment_status = 'shipped',
             status = CASE WHEN status = 'paid' THEN 'fulfilled' ELSE status END,
             updated_at = datetime('now')
           WHERE id = ?`
      )
        .bind(order.id)
        .run();
      await env.ADMIN_DB.prepare(
        "INSERT INTO order_events (id, order_id, type, actor_id, detail) VALUES (?, ?, 'shipped', ?, ?)"
      )
        .bind(
          makeId(),
          order.id,
          sessionUser.id,
          carrier + (trackingNumber ? ' · ' + trackingNumber : '')
        )
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'fulfill_order',
        'order',
        ref,
        'Shipment ' + carrier + ' ' + (trackingNumber || ''),
        clientIP(request)
      );
      try {
        await sendShipmentEmail(env, env.ORDERS, order, {
          carrier,
          trackingNumber,
          trackingUrl
        });
      } catch {
        /* the buyer email is best effort – the shipment is recorded */
      }
      return json({ ok: true, shipmentId }, 200, corsHeaders);
    }

    // ----- Fulfillment: mark the latest shipment delivered -----
    const orderDeliverMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/deliver$/);
    if (orderDeliverMatch && method === 'POST') {
      if (!can(sessionUser, 'fulfillment.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const ref = decodeURIComponent(orderDeliverMatch[1]);
      const order = await env.ADMIN_DB.prepare('SELECT * FROM orders WHERE ref = ?')
        .bind(ref)
        .first();
      if (!order) return json({ error: 'order_not_found' }, 404, corsHeaders);
      if (!canSeeBusiness(sessionUser, order.business)) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      await env.ADMIN_DB.prepare(
        "UPDATE shipments SET status = 'delivered', delivered_at = datetime('now'), updated_at = datetime('now') WHERE order_id = ? AND status = 'shipped'"
      )
        .bind(order.id)
        .run();
      await env.ADMIN_DB.prepare(
        "UPDATE orders SET fulfillment_status = 'delivered', updated_at = datetime('now') WHERE id = ?"
      )
        .bind(order.id)
        .run();
      await env.ADMIN_DB.prepare(
        "INSERT INTO order_events (id, order_id, type, actor_id, detail) VALUES (?, ?, 'delivered', ?, 'Marked delivered')"
      )
        .bind(makeId(), order.id, sessionUser.id)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'deliver_order',
        'order',
        ref,
        'Marked delivered',
        clientIP(request)
      );
      try {
        await sendDeliveredEmail(env, env.ORDERS, order);
      } catch {
        /* the buyer email is best effort */
      }
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- One-time import of the legacy KV orders into D1 -----
    // Idempotent (skips refs already in D1). super_admin only.
    if (path === '/api/admin/orders/backfill' && method === 'POST') {
      if (sessionUser.role !== 'super_admin') {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const list = await listAll(env.ORDERS, 'order:');
      let imported = 0;
      let skipped = 0;
      for (const key of list.keys) {
        const raw = await env.ORDERS.get(key.name);
        if (!raw) continue;
        let r;
        try {
          r = JSON.parse(raw);
        } catch {
          skipped++;
          continue;
        }
        if (!r.ref) {
          skipped++;
          continue;
        }
        const exists = await env.ADMIN_DB.prepare('SELECT id FROM orders WHERE ref = ?')
          .bind(r.ref)
          .first();
        if (exists) {
          skipped++;
          continue;
        }
        const baseId = String(r.packageId || '').split(':')[0];
        const variant = baseId
          ? await env.ADMIN_DB.prepare(
              'SELECT id, product_id, stock_item_id FROM product_variants WHERE id = ?'
            )
              .bind(baseId)
              .first()
          : null;
        const business = r.business || (variant ? 'ecommerce' : 'travel');
        const status = ['paid', 'fulfilled', 'cancelled', 'refunded'].includes(r.status)
          ? r.status
          : 'paid';
        const totalCents = Math.round(Number(r.amount) || 0);
        const orderId = makeId();
        const createdAt = r.at ? String(r.at).replace('T', ' ').slice(0, 19) : null;
        await env.ADMIN_DB.prepare(
          `INSERT INTO orders (id, ref, business, status, payment_status, total_cents, subtotal_cents,
               currency, customer_email, customer_name, customer_phone, stripe_session_id, notes, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))`
        )
          .bind(
            orderId,
            r.ref,
            business,
            status,
            status === 'refunded' ? 'refunded' : 'paid',
            totalCents,
            totalCents,
            r.currency || 'myr',
            r.email || null,
            r.customerName || null,
            r.phone || null,
            r.sessionId || null,
            r.notes || null,
            createdAt
          )
          .run();
        await env.ADMIN_DB.prepare(
          `INSERT INTO order_items (id, order_id, product_id, variant_id, stock_item_id, name_snapshot,
               sku_snapshot, unit_price_cents, quantity, line_total_cents)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        )
          .bind(
            makeId(),
            orderId,
            variant ? variant.product_id : null,
            variant ? variant.id : null,
            variant ? variant.stock_item_id : null,
            r.packageId || 'Legacy order',
            baseId || null,
            totalCents,
            totalCents
          )
          .run();
        await env.ADMIN_DB.prepare(
          "INSERT INTO order_events (id, order_id, type, detail) VALUES (?, ?, 'imported', ?)"
        )
          .bind(makeId(), orderId, 'Backfilled from ' + key.name)
          .run();
        imported++;
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'backfill_orders',
        'orders',
        'kv',
        'Imported ' + imported + ', skipped ' + skipped,
        clientIP(request)
      );
      return json({ imported, skipped }, 200, corsHeaders);
    }

    // Resend the booking receipt to the customer by email.
    const orderReceiptMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/receipt$/);
    if (orderReceiptMatch && method === 'POST') {
      if (!can(sessionUser, 'orders.resend_receipt'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const ref = decodeURIComponent(orderReceiptMatch[1]);
      const raw = await env.ORDERS.get('order:' + ref);
      if (!raw) return json({ error: 'order_not_found' }, 404, corsHeaders);
      const record = JSON.parse(raw);
      if (!canSeeBusiness(sessionUser, record.business)) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (!record.email) return json({ error: 'order_has_no_email' }, 400, corsHeaders);
      const money = ((Number(record.amount) || 0) / 100).toLocaleString('en-MY');
      const lines = [
        'مرحبًا ' + (record.customerName || '') + '،',
        '',
        'شكرًا لحجزك مع نورث ستار للسياحة والسفر. هذه تفاصيل حجزك:',
        '',
        'رقم الحجز: ' + record.ref,
        'الباقة: ' + (record.packageId || '-'),
        'نوع الدفع: ' + (record.mode === 'deposit' ? 'دفعة حجز' : 'دفع كامل'),
        'المبلغ المدفوع: ' + money + ' MYR',
        'تاريخ السفر: ' + (record.travelDate || 'غير محدد'),
        'تاريخ الدفع: ' + (record.at || ''),
        '',
        'فريقنا سيتواصل معك قريبًا لتأكيد باقي التفاصيل.',
        'للتواصل عبر واتساب: +601157829925',
        '',
        'Alyafie Group – فريق الإدارة'
      ];
      const mail = await sendEmail(
        env,
        env.ORDERS,
        'تأكيد الحجز ' + record.ref + ' – نورث ستار',
        lines.join('\n'),
        [record.email],
        { business: 'travel', kind: 'info' }
      );
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'resend_receipt',
        'order',
        ref,
        'Receipt email ' + (mail.sent ? 'sent' : 'failed') + ' to ' + record.email,
        clientIP(request)
      );
      return json(
        { ok: mail.sent, email_sent: mail.sent, reason: mail.reason || '' },
        mail.sent ? 200 : 502,
        corsHeaders
      );
    }

    // Initiate a Stripe refund for a paid order (super_admin only).
    // Optional body: { amount } in cents for a partial refund.
    const orderRefundMatch = path.match(/^\/api\/admin\/orders\/([^/]+)\/refund$/);
    if (orderRefundMatch && method === 'POST') {
      if (!can(sessionUser, 'orders.refund')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const ref = decodeURIComponent(orderRefundMatch[1]);
      const raw = await env.ORDERS.get('order:' + ref);
      if (!raw) return json({ error: 'order_not_found' }, 404, corsHeaders);
      const record = JSON.parse(raw);
      if (!canSeeBusiness(sessionUser, record.business)) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (record.refund_id) {
        return json({ error: 'already_refunded', refund_id: record.refund_id }, 409, corsHeaders);
      }
      if (!record.sessionId) return json({ error: 'no_stripe_session' }, 400, corsHeaders);
      // The refund must go through the same Stripe account that took the
      // payment: prefer the D1 order's business, then the record, then the
      // package/variant id.
      let refundBusiness = record.business || '';
      try {
        const d1Business = await env.ADMIN_DB.prepare('SELECT business FROM orders WHERE ref = ?')
          .bind(ref)
          .first();
        if (d1Business && d1Business.business) refundBusiness = d1Business.business;
      } catch {
        /* D1 optional */
      }
      if (!refundBusiness) {
        const refundBase = String(record.packageId || '').split(':')[0];
        const refundVariant = refundBase
          ? await env.ADMIN_DB.prepare('SELECT id FROM product_variants WHERE id = ?')
              .bind(refundBase)
              .first()
          : null;
        refundBusiness = refundVariant ? 'ecommerce' : 'travel';
      }
      const stripeKey = await stripeKeyForBusiness(env, env.ORDERS, refundBusiness);
      if (!stripeKey) return json({ error: 'stripe_not_configured' }, 503, corsHeaders);
      const sessionRes = await fetchT(
        'https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(record.sessionId),
        { headers: { Authorization: 'Bearer ' + stripeKey } }
      );
      const sessionData = await sessionRes.json().catch(() => ({}));
      if (!sessionRes.ok) {
        return json(
          {
            error: 'stripe_error',
            detail: String((sessionData.error && sessionData.error.message) || '').slice(0, 200)
          },
          502,
          corsHeaders
        );
      }
      const paymentIntent = sessionData.payment_intent;
      if (!paymentIntent) return json({ error: 'no_payment_intent' }, 400, corsHeaders);
      const body = await readBody(request).catch(() => ({}));
      const refundForm = new URLSearchParams();
      refundForm.set('payment_intent', String(paymentIntent));
      if (body.amount !== undefined) {
        const amount = parseInt(body.amount, 10);
        const paid = Number(record.amount) || 0;
        if (!Number.isFinite(amount) || amount <= 0 || amount > paid) {
          return json({ error: 'invalid_refund_amount' }, 400, corsHeaders);
        }
        refundForm.set('amount', String(amount));
      }
      const refundRes = await fetchT('https://api.stripe.com/v1/refunds', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + stripeKey,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: refundForm.toString()
      });
      const refundData = await refundRes.json().catch(() => ({}));
      if (!refundRes.ok) {
        return json(
          {
            error: 'refund_failed',
            detail: String((refundData.error && refundData.error.message) || '').slice(0, 200)
          },
          502,
          corsHeaders
        );
      }
      record.status = 'refunded';
      record.refund_id = refundData.id;
      record.refund_amount = refundData.amount;
      record.refunded_at = new Date().toISOString();
      record.refunded_by = sessionUser.email;
      record.updated_at = record.refunded_at;
      record.updated_by = sessionUser.email;
      // Return the stock unit consumed when the order was paid.
      const refundBaseId = String(record.packageId || '').split(':')[0];
      if (record.stockAdjusted && env.ADMIN_DB && refundBaseId) {
        try {
          await env.ADMIN_DB.prepare(
            "UPDATE stock_items SET quantity = quantity + 1, updated_at = datetime('now') WHERE id = ?"
          )
            .bind(refundBaseId)
            .run();
          await env.ADMIN_DB.prepare(
            `INSERT INTO stock_adjustments (id, stock_item_id, change_type, quantity_change, reason)
               VALUES (?, ?, 'refund', 1, ?)`
          )
            .bind(makeId(), refundBaseId, 'Refund ' + refundData.id)
            .run();
          record.stockAdjusted = false;
        } catch {
          /* stock tracking is best-effort */
        }
      }
      await env.ORDERS.put('order:' + ref, JSON.stringify(record));
      if (record.sessionId) {
        await env.ORDERS.put('session:' + record.sessionId, JSON.stringify(record));
      }
      // Keep the D1 order in step and put committed items back on the shelf.
      try {
        const d1Order = await env.ADMIN_DB.prepare(
          'SELECT id, stock_committed FROM orders WHERE ref = ?'
        )
          .bind(ref)
          .first();
        if (d1Order) {
          await env.ADMIN_DB.prepare(
            `UPDATE orders SET status = 'refunded', payment_status = 'refunded',
                 refund_id = ?, refund_amount_cents = ?, updated_at = datetime('now')
               WHERE id = ?`
          )
            .bind(refundData.id, refundData.amount, d1Order.id)
            .run();
          if (d1Order.stock_committed) {
            const restock = await env.ADMIN_DB.prepare(
              `SELECT stock_item_id, SUM(quantity) AS qty FROM order_items
                 WHERE order_id = ? AND stock_item_id IS NOT NULL GROUP BY stock_item_id`
            )
              .bind(d1Order.id)
              .all();
            // Units already put back by a received return must not be added
            // a second time when the refund is issued afterwards.
            const returned = await env.ADMIN_DB.prepare(
              `SELECT oi.stock_item_id AS stock_item_id, SUM(r.quantity) AS qty
                 FROM returns r JOIN order_items oi ON oi.id = r.order_item_id
                 WHERE r.order_id = ? AND r.restocked = 1 AND oi.stock_item_id IS NOT NULL
                 GROUP BY oi.stock_item_id`
            )
              .bind(d1Order.id)
              .all();
            const alreadyRestocked = new Map(
              (returned.results || []).map((r) => [r.stock_item_id, Number(r.qty) || 0])
            );
            for (const row of restock.results || []) {
              const outstanding =
                (Number(row.qty) || 0) - (alreadyRestocked.get(row.stock_item_id) || 0);
              if (outstanding <= 0) continue;
              await env.ADMIN_DB.prepare(
                "UPDATE stock_items SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ?"
              )
                .bind(outstanding, row.stock_item_id)
                .run();
              await env.ADMIN_DB.prepare(
                `INSERT INTO stock_adjustments (id, stock_item_id, change_type, quantity_change, reason)
                   VALUES (?, ?, 'refund', ?, ?)`
              )
                .bind(makeId(), row.stock_item_id, outstanding, 'Refund ' + refundData.id)
                .run();
            }
            await env.ADMIN_DB.prepare('UPDATE orders SET stock_committed = 0 WHERE id = ?')
              .bind(d1Order.id)
              .run();
          }
          await env.ADMIN_DB.prepare(
            "INSERT INTO order_events (id, order_id, type, actor_id, detail) VALUES (?, ?, 'refund', ?, ?)"
          )
            .bind(makeId(), d1Order.id, sessionUser.id, 'Stripe refund ' + refundData.id)
            .run();
          // A received return is closed by the refund (only that return when
          // refunded from the returns queue, otherwise every received one).
          const returnId = String(body.returnId || '').trim();
          if (returnId) {
            await env.ADMIN_DB.prepare(
              "UPDATE returns SET status = 'refunded', refund_id = ?, refund_amount_cents = ?, updated_at = datetime('now') WHERE id = ? AND order_id = ? AND status = 'received'"
            )
              .bind(refundData.id, refundData.amount, returnId, d1Order.id)
              .run();
          } else {
            await env.ADMIN_DB.prepare(
              "UPDATE returns SET status = 'refunded', refund_id = ?, refund_amount_cents = ?, updated_at = datetime('now') WHERE order_id = ? AND status = 'received'"
            )
              .bind(refundData.id, refundData.amount, d1Order.id)
              .run();
          }
        }
      } catch {
        /* D1 sync is best effort – the Stripe refund already happened */
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'refund_order',
        'order',
        ref,
        'Stripe refund ' + refundData.id + ' (' + refundData.amount + ' cents)',
        clientIP(request)
      );
      return json(
        {
          ok: true,
          refund: { id: refundData.id, amount: refundData.amount, status: refundData.status },
          order: record
        },
        200,
        corsHeaders
      );
    }

    // ----- Stock: create / update / delete / history -----
    if (path === '/api/admin/stock' && method === 'POST') {
      if (!can(sessionUser, 'stock.create')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const id = String(body.id || '')
        .trim()
        .slice(0, 80);
      const name = String(body.name || '')
        .trim()
        .slice(0, 200);
      const type = String(body.type || '').trim();
      if (!id || !name || !['package', 'service', 'product'].includes(type)) {
        return json({ error: 'invalid_stock_item' }, 400, corsHeaders);
      }
      const existing = await env.ADMIN_DB.prepare('SELECT id FROM stock_items WHERE id = ?')
        .bind(id)
        .first();
      if (existing) return json({ error: 'stock_item_exists' }, 409, corsHeaders);
      const quantityRaw = parseInt(body.quantity ?? '0', 10);
      const quantity = Number.isFinite(quantityRaw) ? Math.max(quantityRaw, 0) : 0;
      const thresholdRaw = parseInt(body.low_stock_threshold ?? '5', 10);
      const threshold = Number.isFinite(thresholdRaw) ? Math.max(thresholdRaw, 0) : 5;
      const unitCostRaw =
        body.unit_cost == null || body.unit_cost === '' ? null : Number(body.unit_cost);
      const unitCost =
        unitCostRaw !== null && Number.isFinite(unitCostRaw) && unitCostRaw >= 0
          ? unitCostRaw
          : null;
      const supplier = String(body.supplier || '').trim() || null;
      await env.ADMIN_DB.prepare(
        `INSERT INTO stock_items (id, name, type, quantity, low_stock_threshold, unit_cost, supplier)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(id, name, type, quantity, threshold, unitCost, supplier)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'create_stock_item',
        'stock_item',
        id,
        `Created ${type}: ${name}`,
        clientIP(request)
      );
      return json({ ok: true, id }, 200, corsHeaders);
    }

    const stockHistoryMatch = path === '/api/admin/stock/history' && method === 'GET';
    if (stockHistoryMatch) {
      if (!can(sessionUser, 'stock.history')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const limit = Math.min(parseInt(url.searchParams.get('limit') || '100', 10) || 100, 500);
      const rows = await env.ADMIN_DB.prepare(
        `SELECT sa.*, si.name AS item_name, u.email AS performed_by_email
           FROM stock_adjustments sa
           LEFT JOIN stock_items si ON si.id = sa.stock_item_id
           LEFT JOIN admin_users u ON u.id = sa.performed_by
           ORDER BY sa.created_at DESC LIMIT ?`
      )
        .bind(limit)
        .all();
      return json({ adjustments: rows.results }, 200, corsHeaders);
    }

    const stockItemMatch = path.match(/^\/api\/admin\/stock\/([^/]+)$/);
    if (stockItemMatch && method === 'PUT') {
      if (!can(sessionUser, 'stock.update')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const stockId = decodeURIComponent(stockItemMatch[1]);
      const item = await env.ADMIN_DB.prepare('SELECT id FROM stock_items WHERE id = ?')
        .bind(stockId)
        .first();
      if (!item) return json({ error: 'stock_item_not_found' }, 404, corsHeaders);
      const body = await readBody(request);
      const fields = [];
      const values = [];
      if (body.name !== undefined) {
        fields.push('name = ?');
        values.push(String(body.name).trim().slice(0, 200));
      }
      if (body.low_stock_threshold !== undefined) {
        const th = parseInt(body.low_stock_threshold, 10);
        if (!Number.isFinite(th) || th < 0)
          return json({ error: 'invalid_threshold' }, 400, corsHeaders);
        fields.push('low_stock_threshold = ?');
        values.push(th);
      }
      if (body.unit_cost !== undefined) {
        const uc = body.unit_cost == null || body.unit_cost === '' ? null : Number(body.unit_cost);
        if (uc !== null && (!Number.isFinite(uc) || uc < 0))
          return json({ error: 'invalid_unit_cost' }, 400, corsHeaders);
        fields.push('unit_cost = ?');
        values.push(uc);
      }
      if (body.supplier !== undefined) {
        fields.push('supplier = ?');
        values.push(String(body.supplier).trim() || null);
      }
      if (!fields.length) return json({ error: 'nothing_to_update' }, 400, corsHeaders);
      values.push(stockId);
      await env.ADMIN_DB.prepare(
        `UPDATE stock_items SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(...values)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_stock_item',
        'stock_item',
        stockId,
        'Updated stock item',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    if (stockItemMatch && method === 'DELETE') {
      if (!can(sessionUser, 'stock.delete')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const stockId = decodeURIComponent(stockItemMatch[1]);
      const item = await env.ADMIN_DB.prepare('SELECT id FROM stock_items WHERE id = ?')
        .bind(stockId)
        .first();
      if (!item) return json({ error: 'stock_item_not_found' }, 404, corsHeaders);
      await env.ADMIN_DB.prepare('DELETE FROM stock_adjustments WHERE stock_item_id = ?')
        .bind(stockId)
        .run();
      await env.ADMIN_DB.prepare('DELETE FROM stock_items WHERE id = ?').bind(stockId).run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'delete_stock_item',
        'stock_item',
        stockId,
        'Deleted stock item',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Sessions -----
    if (path === '/api/admin/sessions' && method === 'GET') {
      if (!can(sessionUser, 'sessions.view')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const rows = await env.ADMIN_DB.prepare(
        `SELECT id, created_at, expires_at, ip, user_agent FROM admin_sessions
           WHERE user_id = ? ORDER BY created_at DESC`
      )
        .bind(sessionUser.id)
        .all();
      return json({ sessions: rows.results, current: sessionUser.sessionId }, 200, corsHeaders);
    }

    const sessionMatch = path.match(/^\/api\/admin\/sessions\/([^/]+)$/);
    if (sessionMatch && method === 'DELETE') {
      const sessionId = decodeURIComponent(sessionMatch[1]);
      if (sessionId === sessionUser.sessionId) {
        return json({ error: 'cannot_revoke_current_session' }, 400, corsHeaders);
      }
      const target = await env.ADMIN_DB.prepare(
        'SELECT id, user_id FROM admin_sessions WHERE id = ?'
      )
        .bind(sessionId)
        .first();
      if (!target) return json({ error: 'session_not_found' }, 404, corsHeaders);
      if (target.user_id !== sessionUser.id && !can(sessionUser, 'sessions.revoke')) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      await env.ADMIN_DB.prepare('DELETE FROM admin_sessions WHERE id = ?').bind(sessionId).run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'revoke_session',
        'admin_session',
        sessionId,
        'Revoked session',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Backup codes (2FA fallback when email OTP is unavailable) -----
    if (path === '/api/admin/auth/backup-codes' && method === 'GET') {
      const row = await env.ADMIN_DB.prepare(
        'SELECT COUNT(*) AS c FROM backup_codes WHERE user_id = ? AND used_at IS NULL'
      )
        .bind(sessionUser.id)
        .first();
      return json({ remaining: row ? row.c : 0 }, 200, corsHeaders);
    }

    if (path === '/api/admin/auth/backup-codes' && method === 'POST') {
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const codes = [];
      for (let i = 0; i < 10; i++) {
        let raw = '';
        for (let j = 0; j < 8; j++) {
          raw += alphabet[crypto.getRandomValues(new Uint8Array(1))[0] % alphabet.length];
        }
        codes.push(raw.slice(0, 4) + '-' + raw.slice(4));
      }
      await env.ADMIN_DB.prepare('DELETE FROM backup_codes WHERE user_id = ?')
        .bind(sessionUser.id)
        .run();
      for (const code of codes) {
        const hash = await hashSecret(env, 'backup', sessionUser.id, code.replace(/-/g, ''));
        await env.ADMIN_DB.prepare(
          'INSERT INTO backup_codes (id, user_id, code_hash) VALUES (?, ?, ?)'
        )
          .bind(makeId(), sessionUser.id, hash)
          .run();
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'generate_backup_codes',
        'admin_user',
        sessionUser.id,
        'Generated 10 new backup codes',
        clientIP(request)
      );
      return json({ ok: true, codes }, 200, corsHeaders);
    }

    // ----- Admin IP allowlist settings (permission: security.ip_allowlist) -----
    if (path === '/api/admin/security/ip-allowlist' && method === 'GET') {
      if (!can(sessionUser, 'security.ip_allowlist'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const raw = await env.ORDERS.get('config:admin_ip_allowlist');
      return json({ allowlist: raw || '', current_ip: clientIP(request) }, 200, corsHeaders);
    }

    if (path === '/api/admin/security/ip-allowlist' && method === 'PUT') {
      if (!can(sessionUser, 'security.ip_allowlist'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const value = String(body.allowlist || '')
        .trim()
        .slice(0, 2000);
      const entries = value.split(/[\s,]+/).filter(Boolean);
      for (const entry of entries) {
        const [range, bits] = entry.split('/');
        const isV4 = ipv4ToInt(range) !== null;
        const isV6 = range.includes(':');
        const bitsNum = bits === undefined ? null : parseInt(bits, 10);
        if (
          (!isV4 && !isV6) ||
          (bits !== undefined &&
            (!isV4 || !Number.isInteger(bitsNum) || bitsNum < 0 || bitsNum > 32))
        ) {
          return json({ error: 'invalid_allowlist_entry', entry }, 400, corsHeaders);
        }
      }
      if (value) await env.ORDERS.put('config:admin_ip_allowlist', value);
      else await env.ORDERS.delete('config:admin_ip_allowlist');
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_ip_allowlist',
        'security',
        'ip_allowlist',
        value ? 'Allowlist set (' + entries.length + ' entries)' : 'Allowlist cleared',
        clientIP(request)
      );
      return json({ ok: true, allowlist: value }, 200, corsHeaders);
    }

    // ----- Update admin user (active flag, name, alias, business) -----
    const userUpdateMatch = path.match(/^\/api\/admin\/users\/([^/]+)$/);
    if (userUpdateMatch && method === 'PUT') {
      if (!can(sessionUser, 'users.update')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const userId = decodeURIComponent(userUpdateMatch[1]);
      const target = await env.ADMIN_DB.prepare(
        'SELECT id, email, role, business, is_active FROM admin_users WHERE id = ?'
      )
        .bind(userId)
        .first();
      if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
      // Only a Supreme Leader may modify another Supreme Leader.
      if (target.role === 'super_admin' && sessionUser.role !== 'super_admin') {
        return json({ error: 'cannot_modify_supreme_leader' }, 403, corsHeaders);
      }
      const body = await readBody(request);
      const fields = [];
      const values = [];
      let assignedBusiness = null;
      let assignedRole = null;
      if (body.is_active !== undefined) {
        // Accept real booleans / 0|1 only – the string "false" must not activate.
        const active =
          body.is_active === true || body.is_active === 1 || body.is_active === '1' ? 1 : 0;
        if (!active && userId === sessionUser.id) {
          return json({ error: 'cannot_deactivate_self' }, 400, corsHeaders);
        }
        if (!active && target.role === 'super_admin') {
          return json({ error: 'cannot_deactivate_supreme_leader' }, 403, corsHeaders);
        }
        fields.push('is_active = ?');
        values.push(active);
      }
      if (body.name !== undefined) {
        fields.push('name = ?');
        values.push(String(body.name).trim().slice(0, 120));
      }
      if (body.alias_email !== undefined) {
        const alias = String(body.alias_email).toLowerCase().trim();
        if (alias && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alias)) {
          return json({ error: 'invalid_email' }, 400, corsHeaders);
        }
        fields.push('alias_email = ?');
        values.push(alias || null);
      }
      if (body.business !== undefined) {
        if (userId === sessionUser.id) {
          return json({ error: 'cannot_change_own_business' }, 403, corsHeaders);
        }
        // Organisation structure is a Supreme Leader decision.
        if (sessionUser.role !== 'super_admin') {
          return json({ error: 'cannot_change_business' }, 403, corsHeaders);
        }
        if (target.role === 'super_admin') {
          return json({ error: 'cannot_change_supreme_leader_business' }, 403, corsHeaders);
        }
        const unit = String(body.business).trim().toLowerCase();
        if (!BUSINESS_UNITS.includes(unit)) {
          return json({ error: 'invalid_business' }, 400, corsHeaders);
        }
        assignedBusiness = unit;
        fields.push('business = ?');
        values.push(unit);
      }
      if (body.role !== undefined) {
        if (userId === sessionUser.id) {
          return json({ error: 'cannot_change_own_role' }, 403, corsHeaders);
        }
        // Changing a role is a separate capability from editing a user.
        if (!can(sessionUser, 'users.role')) {
          return json({ error: 'forbidden' }, 403, corsHeaders);
        }
        const newRole = String(body.role).trim();
        if (!['super_admin', 'admin', 'staff'].includes(newRole)) {
          return json({ error: 'invalid_role' }, 400, corsHeaders);
        }
        if (newRole === 'super_admin' && sessionUser.role !== 'super_admin') {
          return json({ error: 'cannot_assign_super_admin' }, 403, corsHeaders);
        }
        if (target.role === 'super_admin') {
          return json({ error: 'cannot_change_supreme_leader_role' }, 403, corsHeaders);
        }
        if (sessionUser.role !== 'super_admin') {
          // No touching a peer/higher role, no promoting above your own level.
          if (roleLevel(target.role) >= roleLevel(sessionUser.role)) {
            return json({ error: 'cannot_change_higher_role' }, 403, corsHeaders);
          }
          if (roleLevel(newRole) >= roleLevel(sessionUser.role)) {
            return json({ error: 'cannot_assign_higher_role' }, 403, corsHeaders);
          }
        }
        assignedRole = newRole;
        fields.push('role = ?');
        values.push(newRole);
      }
      if (body.unlock) {
        await clearOtpFailures(env.ADMIN_DB, userId);
        await audit(
          env.ADMIN_DB,
          sessionUser,
          'unlock_user',
          'admin_user',
          userId,
          'Cleared login lockout',
          clientIP(request)
        );
      }
      if (!fields.length) {
        return body.unlock
          ? json({ ok: true }, 200, corsHeaders)
          : json({ error: 'nothing_to_update' }, 400, corsHeaders);
      }
      values.push(userId);
      await env.ADMIN_DB.prepare(
        `UPDATE admin_users SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = ?`
      )
        .bind(...values)
        .run();
      if (assignedBusiness || assignedRole) {
        if (assignedBusiness) {
          // Leave department channels of the previous unit.
          await env.ADMIN_DB.prepare(
            `DELETE FROM staff_thread_members
               WHERE user_id = ? AND thread_id IN (
                 SELECT id FROM staff_threads
                 WHERE type = 'department' AND business IS NOT NULL AND business <> ?
               )`
          )
            .bind(userId, assignedBusiness)
            .run();
        }
        await syncStaffChannels(
          env.ADMIN_DB,
          userId,
          assignedBusiness || target.business || 'group',
          assignedRole || target.role
        );
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'update_user',
        'admin_user',
        userId,
        'Updated admin user',
        clientIP(request)
      );
      return json({ ok: true }, 200, corsHeaders);
    }

    // ----- Resend login OTP / invitation for a user (super_admin) -----
    const userOtpMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/send-otp$/);
    if (userOtpMatch && method === 'POST') {
      if (!can(sessionUser, 'users.resend_otp'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const userId = decodeURIComponent(userOtpMatch[1]);
      const target = await env.ADMIN_DB.prepare(
        'SELECT id, email, is_active FROM admin_users WHERE id = ?'
      )
        .bind(userId)
        .first();
      if (!target) return json({ error: 'user_not_found' }, 404, corsHeaders);
      if (!target.is_active) return json({ error: 'user_inactive' }, 400, corsHeaders);
      const otp = generateOtp();
      const otpHash = await hashSecret(env, 'otp', userId, otp);
      const expires = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();
      await env.ADMIN_DB.prepare(
        `INSERT OR REPLACE INTO admin_sessions (id, user_id, token_hash, expires_at, ip, user_agent)
           VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind('otp_' + userId, userId, otpHash, expires, clientIP(request), 'admin-resend')
        .run();
      const emailResult = await sendOtpEmail(env, target.email, otp, 'login');
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'resend_otp',
        'admin_user',
        userId,
        'Resent login OTP to ' + target.email,
        clientIP(request)
      );
      return json(
        { ok: true, email_sent: emailResult.sent, reason: emailResult.reason || '' },
        200,
        corsHeaders
      );
    }

    // ----- Health check -----
    if (path === '/api/admin/health' && method === 'GET') {
      if (!can(sessionUser, 'settings.manage'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      let dbOk = false;
      let kvOk = false;
      try {
        await env.ADMIN_DB.prepare('SELECT 1 AS ok').first();
        dbOk = true;
      } catch {
        /* db unavailable */
      }
      try {
        await env.ORDERS.get('health:check');
        kvOk = true;
      } catch {
        /* kv unavailable */
      }
      let integrations = {};
      try {
        integrations = {
          stripe: Boolean(await stripeKeyForBusiness(env, env.ORDERS, 'travel')),
          stripeStore: Boolean(await stripeKeyForBusiness(env, env.ORDERS, 'ecommerce')),
          stripeWebhook: Boolean(env.STRIPE_WEBHOOK_SECRET),
          email: Boolean(env.RESEND_KEY),
          whatsapp: Boolean(
            await configValue(env, env.ORDERS, 'WHATSAPP_TOKEN', 'config:whatsapp_token')
          ),
          callmebot: Boolean(
            await configValue(env, env.ORDERS, 'CALLMEBOT_KEY', 'config:callmebot_key')
          ),
          turnstile: Boolean(env.TURNSTILE_SECRET_KEY)
        };
      } catch {
        /* KV unavailable */
      }
      return json(
        { ok: dbOk && kvOk, db: dbOk, kv: kvOk, integrations, time: new Date().toISOString() },
        200,
        corsHeaders
      );
    }

    // ----- WebRTC ICE servers for staff calls -----
    // Cloudflare STUN is free and needs no key. When a Cloudflare Realtime
    // TURN key is configured, short-lived TURN credentials are minted here
    // (never exposed to unauthenticated visitors).
    if (path === '/api/admin/rtc/ice' && method === 'GET') {
      if (!can(sessionUser, 'chat.use')) return json({ error: 'forbidden' }, 403, corsHeaders);
      const iceServers = [{ urls: ['stun:stun.cloudflare.com:3478'] }];
      try {
        const turnKeyId = env.TURN_KEY_ID || (await env.ORDERS.get('config:turn_key_id'));
        const turnKeyToken =
          env.TURN_KEY_API_TOKEN || (await env.ORDERS.get('config:turn_key_api_token'));
        if (turnKeyId && turnKeyToken) {
          const res = await fetchT(
            'https://rtc.live.cloudflare.com/v1/turn/keys/' +
              encodeURIComponent(turnKeyId) +
              '/credentials/generate',
            {
              method: 'POST',
              headers: {
                Authorization: 'Bearer ' + turnKeyToken,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ ttl: 600 })
            }
          );
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.iceServers) {
            const servers = Array.isArray(data.iceServers) ? data.iceServers : [data.iceServers];
            iceServers.push(...servers);
          }
        }
      } catch {
        /* STUN-only fallback */
      }
      return json({ iceServers }, 200, corsHeaders);
    }

    // ----- Staff messaging (Alyafie Group app Stage 1) -----
    // Every staff route below (messages, calls, rooms) needs chat.use.
    if (path.startsWith('/api/admin/staff/') && !can(sessionUser, 'chat.use')) {
      return json({ error: 'forbidden' }, 403, corsHeaders);
    }

    async function staffIsMember(threadId) {
      return await env.ADMIN_DB.prepare(
        'SELECT thread_id FROM staff_thread_members WHERE thread_id = ? AND user_id = ?'
      )
        .bind(threadId, sessionUser.id)
        .first();
    }

    if (path === '/api/admin/staff/colleagues' && method === 'GET') {
      // Supreme Leaders can reach everyone; everyone else sees their own
      // business unit plus the Supreme Leaders.
      const isSuper = roleLevel(sessionUser.role) >= 3;
      const query = isSuper
        ? 'SELECT id, email, name, role, business FROM admin_users WHERE is_active = 1 ORDER BY email'
        : "SELECT id, email, name, role, business FROM admin_users WHERE is_active = 1 AND (business = ? OR role = 'super_admin') ORDER BY email";
      const statement = env.ADMIN_DB.prepare(query);
      const colleagues = await (
        isSuper ? statement : statement.bind(sessionUser.business || 'group')
      ).all();
      return json({ colleagues: colleagues.results }, 200, corsHeaders);
    }

    if (path === '/api/admin/staff/threads' && method === 'GET') {
      const threads = await env.ADMIN_DB.prepare(
        `SELECT th.*, mbr.last_read_at,
             (SELECT group_concat(u2.id) FROM staff_thread_members mm2
              JOIN admin_users u2 ON u2.id = mm2.user_id
              WHERE mm2.thread_id = th.id AND mm2.user_id != ?) AS other_member_ids,
             (SELECT group_concat(u2.email) FROM staff_thread_members mm2
              JOIN admin_users u2 ON u2.id = mm2.user_id
              WHERE mm2.thread_id = th.id AND mm2.user_id != ?) AS other_member_emails,
             (SELECT body FROM staff_messages m WHERE m.thread_id = th.id
              ORDER BY m.created_at DESC LIMIT 1) AS last_message,
             (SELECT created_at FROM staff_messages m WHERE m.thread_id = th.id
              ORDER BY m.created_at DESC LIMIT 1) AS last_message_at,
             (SELECT COUNT(*) FROM staff_messages m
              WHERE m.thread_id = th.id
                AND (mbr.last_read_at IS NULL OR m.created_at > mbr.last_read_at)) AS unread
           FROM staff_threads th
           JOIN staff_thread_members mbr ON mbr.thread_id = th.id AND mbr.user_id = ?
           WHERE mbr.is_archived = 0
           ORDER BY COALESCE(last_message_at, th.updated_at) DESC`
      )
        .bind(sessionUser.id, sessionUser.id, sessionUser.id)
        .all();
      return json({ threads: threads.results }, 200, corsHeaders);
    }

    if (path === '/api/admin/staff/threads' && method === 'POST') {
      const body = await readBody(request);
      const title = String(body.title || '')
        .trim()
        .slice(0, 120);
      const type = String(body.type || 'direct').trim();
      if (!title || !['direct', 'department', 'ceo_guidance', 'customer_inquiry'].includes(type)) {
        return json({ error: 'invalid_thread' }, 400, corsHeaders);
      }
      if (type === 'ceo_guidance' && !can(sessionUser, 'chat.create_guidance')) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (type === 'department' && !can(sessionUser, 'chat.create_department')) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (type === 'direct' && !can(sessionUser, 'chat.create_direct')) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (type === 'customer_inquiry' && !can(sessionUser, 'chat.reply_inquiry')) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      // Business scope: department channels belong to one unit, CEO guidance
      // is group-wide, direct chats are private (scope comes from membership).
      let business = null;
      const memberIds = new Set([sessionUser.id]);
      if (type === 'ceo_guidance') {
        business = 'group';
        const all = await env.ADMIN_DB.prepare(
          'SELECT id FROM admin_users WHERE is_active = 1'
        ).all();
        for (const u of all.results) memberIds.add(u.id);
      } else if (type === 'department') {
        business = normalizeBusiness(body.business, sessionUser.business || 'group');
        // Admins can only run channels for their own unit; Supreme Leaders any.
        if (roleLevel(sessionUser.role) < 3 && business !== (sessionUser.business || 'group')) {
          return json({ error: 'forbidden' }, 403, corsHeaders);
        }
        const members = await env.ADMIN_DB.prepare(
          "SELECT id FROM admin_users WHERE is_active = 1 AND (business = ? OR role = 'super_admin')"
        )
          .bind(business)
          .all();
        for (const u of members.results) memberIds.add(u.id);
      } else if (type === 'direct' && Array.isArray(body.member_ids)) {
        const isSuper = roleLevel(sessionUser.role) >= 3;
        for (const id of body.member_ids.slice(0, 50)) {
          const target = await env.ADMIN_DB.prepare(
            'SELECT id, business, role FROM admin_users WHERE id = ? AND is_active = 1'
          )
            .bind(String(id))
            .first();
          if (!target) continue;
          const sameUnit = (target.business || 'group') === (sessionUser.business || 'group');
          // Staff stay inside their unit; the Supreme Leaders are reachable.
          if (!isSuper && !sameUnit && target.role !== 'super_admin') {
            return json({ error: 'member_outside_business' }, 403, corsHeaders);
          }
          memberIds.add(target.id);
        }
      }
      const threadId = makeId();
      await env.ADMIN_DB.prepare(
        'INSERT INTO staff_threads (id, title, type, department, business, created_by) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(
          threadId,
          title,
          type,
          String(body.department || '').trim() || null,
          business,
          sessionUser.id
        )
        .run();

      for (const memberId of memberIds) {
        await env.ADMIN_DB.prepare(
          'INSERT OR IGNORE INTO staff_thread_members (thread_id, user_id) VALUES (?, ?)'
        )
          .bind(threadId, memberId)
          .run();
      }
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'create_staff_thread',
        'staff_thread',
        threadId,
        `Created ${type}${business ? ' (' + business + ')' : ''}: ${title}`,
        clientIP(request)
      );
      return json({ ok: true, thread: { id: threadId, title, type, business } }, 200, corsHeaders);
    }

    const staffMessagesMatch = path.match(/^\/api\/admin\/staff\/threads\/([^/]+)\/messages$/);
    if (staffMessagesMatch && method === 'GET') {
      const threadId = decodeURIComponent(staffMessagesMatch[1]);
      if (!(await staffIsMember(threadId))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const messages = await env.ADMIN_DB.prepare(
        `SELECT m.id, m.thread_id, m.sender_id, m.body, m.message_type, m.created_at,
                  u.email AS sender_email, u.name AS sender_name
           FROM staff_messages m LEFT JOIN admin_users u ON u.id = m.sender_id
           WHERE m.thread_id = ? ORDER BY m.created_at DESC LIMIT 300`
      )
        .bind(threadId)
        .all();
      await env.ADMIN_DB.prepare(
        "UPDATE staff_thread_members SET last_read_at = datetime('now') WHERE thread_id = ? AND user_id = ?"
      )
        .bind(threadId, sessionUser.id)
        .run();
      return json({ messages: messages.results.reverse() }, 200, corsHeaders);
    }

    if (staffMessagesMatch && method === 'POST') {
      const threadId = decodeURIComponent(staffMessagesMatch[1]);
      if (!(await staffIsMember(threadId))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const body = await readBody(request);
      const text = String(body.body || '')
        .trim()
        .slice(0, 4000);
      if (!text) return json({ error: 'empty_message' }, 400, corsHeaders);
      const messageId = makeId();
      await env.ADMIN_DB.prepare(
        'INSERT INTO staff_messages (id, thread_id, sender_id, body) VALUES (?, ?, ?, ?)'
      )
        .bind(messageId, threadId, sessionUser.id, text)
        .run();
      await env.ADMIN_DB.prepare(
        "UPDATE staff_threads SET updated_at = datetime('now') WHERE id = ?"
      )
        .bind(threadId)
        .run();
      return json({ ok: true, id: messageId }, 200, corsHeaders);
    }

    // Archive / unarchive a thread (members only).
    const staffArchiveMatch = path.match(/^\/api\/admin\/staff\/threads\/([^/]+)\/archive$/);
    if (staffArchiveMatch && (method === 'PUT' || method === 'POST')) {
      const threadId = decodeURIComponent(staffArchiveMatch[1]);
      if (!(await staffIsMember(threadId))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      const body = await readBody(request).catch(() => ({}));
      const archived = body.archived === false ? 0 : 1;
      // Archiving is personal: it hides the thread for this member only.
      await env.ADMIN_DB.prepare(
        'UPDATE staff_thread_members SET is_archived = ? WHERE thread_id = ? AND user_id = ?'
      )
        .bind(archived, threadId, sessionUser.id)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        archived ? 'archive_thread' : 'unarchive_thread',
        'staff_thread',
        threadId,
        archived ? 'Archived thread' : 'Unarchived thread',
        clientIP(request)
      );
      return json({ ok: true, archived: Boolean(archived) }, 200, corsHeaders);
    }

    // Reply to a customer inquiry by email (Cloudflare Email binding or Resend).
    // Sending mail as the company is an admin-level action.
    if (path === '/api/admin/staff/inquiries/reply' && method === 'POST') {
      if (!can(sessionUser, 'chat.reply_inquiry'))
        return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const to = String(body.to || '')
        .trim()
        .toLowerCase();
      const subject = String(body.subject || '')
        .trim()
        .slice(0, 150);
      const text = String(body.text || '')
        .trim()
        .slice(0, 5000);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !subject || !text) {
        return json({ error: 'invalid_reply' }, 400, corsHeaders);
      }
      // The sending mailbox follows the staff member's own unit; only a
      // Supreme Leader may send as another business.
      const requestedBusiness = ['travel', 'ecommerce', 'ventures', 'group'].includes(body.business)
        ? body.business
        : 'travel';
      const business =
        sessionUser.role === 'super_admin'
          ? requestedBusiness
          : normalizeBusiness(sessionUser.business, 'travel');
      const mail = await sendEmail(env, env.ORDERS, subject, text, to, {
        business,
        kind: 'contact'
      });
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'reply_inquiry',
        'customer_inquiry',
        to,
        'Replied by email: ' + subject,
        clientIP(request)
      );
      return json({ ok: mail.sent, sent: mail.sent, reason: mail.reason || '' }, 200, corsHeaders);
    }

    // ----- Staff calls (1:1 audio/video signaling via polling) -----
    if (path === '/api/admin/staff/calls' && method === 'POST') {
      const body = await readBody(request);
      const threadId = String(body.thread_id || '').trim();
      const calleeId = String(body.callee_id || '').trim();
      const kind = body.kind === 'video' ? 'video' : 'audio';
      if (!threadId || !calleeId) return json({ error: 'invalid_call' }, 400, corsHeaders);
      if (!(await staffIsMember(threadId))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (calleeId === sessionUser.id) {
        return json({ error: 'cannot_call_self' }, 400, corsHeaders);
      }
      const callee = await env.ADMIN_DB.prepare(
        'SELECT id FROM admin_users WHERE id = ? AND is_active = 1'
      )
        .bind(calleeId)
        .first();
      const calleeMember = await env.ADMIN_DB.prepare(
        'SELECT user_id FROM staff_thread_members WHERE thread_id = ? AND user_id = ?'
      )
        .bind(threadId, calleeId)
        .first();
      if (!callee || !calleeMember) {
        return json({ error: 'callee_not_found' }, 404, corsHeaders);
      }
      // A new call ends the caller's own stale ringing/accepted call in this
      // thread – never somebody else's live conversation.
      await env.ADMIN_DB.prepare(
        `UPDATE staff_calls SET status = 'ended', updated_at = datetime('now')
           WHERE thread_id = ? AND status IN ('ringing', 'accepted')
             AND (caller_id = ? OR callee_id = ?)`
      )
        .bind(threadId, sessionUser.id, sessionUser.id)
        .run();
      const callId = makeId();
      await env.ADMIN_DB.prepare(
        'INSERT INTO staff_calls (id, thread_id, caller_id, callee_id, kind) VALUES (?, ?, ?, ?, ?)'
      )
        .bind(callId, threadId, sessionUser.id, calleeId, kind)
        .run();
      await audit(
        env.ADMIN_DB,
        sessionUser,
        'start_call',
        'staff_call',
        callId,
        kind + ' call',
        clientIP(request)
      );
      return json({ ok: true, call: { id: callId, kind, status: 'ringing' } }, 200, corsHeaders);
    }

    if (path === '/api/admin/staff/calls/incoming' && method === 'GET') {
      const incoming = await env.ADMIN_DB.prepare(
        `SELECT c.id, c.thread_id, c.kind, c.created_at, th.title AS thread_title,
                  u.email AS caller_email
           FROM staff_calls c
           JOIN staff_threads th ON th.id = c.thread_id
           LEFT JOIN admin_users u ON u.id = c.caller_id
           WHERE c.callee_id = ? AND c.status = 'ringing'
             AND c.created_at > datetime('now', '-2 minutes')
           ORDER BY c.created_at DESC LIMIT 1`
      )
        .bind(sessionUser.id)
        .first();
      return json({ call: incoming || null }, 200, corsHeaders);
    }

    const callMatch = path.match(/^\/api\/admin\/staff\/calls\/([^/]+)$/);
    if (callMatch && method === 'GET') {
      const call = await env.ADMIN_DB.prepare('SELECT * FROM staff_calls WHERE id = ?')
        .bind(callMatch[1])
        .first();
      if (!call || (call.caller_id !== sessionUser.id && call.callee_id !== sessionUser.id)) {
        return json({ error: 'not_found' }, 404, corsHeaders);
      }
      return json({ call }, 200, corsHeaders);
    }

    const callActionMatch = path.match(
      /^\/api\/admin\/staff\/calls\/([^/]+)\/(offer|answer|status|ice)$/
    );
    if (callActionMatch && (method === 'PUT' || method === 'POST')) {
      const callId = callActionMatch[1];
      const action = callActionMatch[2];
      const call = await env.ADMIN_DB.prepare('SELECT * FROM staff_calls WHERE id = ?')
        .bind(callId)
        .first();
      if (!call || (call.caller_id !== sessionUser.id && call.callee_id !== sessionUser.id)) {
        return json({ error: 'not_found' }, 404, corsHeaders);
      }
      const body = await readBody(request);
      if (action === 'offer') {
        if (call.caller_id !== sessionUser.id) {
          return json({ error: 'forbidden' }, 403, corsHeaders);
        }
        const offer = String(body.offer || '').slice(0, 200000);
        if (!offer) return json({ error: 'empty_offer' }, 400, corsHeaders);
        await env.ADMIN_DB.prepare(
          "UPDATE staff_calls SET offer = ?, updated_at = datetime('now') WHERE id = ?"
        )
          .bind(offer, callId)
          .run();
        return json({ ok: true }, 200, corsHeaders);
      }
      if (action === 'answer') {
        if (call.callee_id !== sessionUser.id) {
          return json({ error: 'forbidden' }, 403, corsHeaders);
        }
        const answer = String(body.answer || '').slice(0, 200000);
        if (!answer) return json({ error: 'empty_answer' }, 400, corsHeaders);
        await env.ADMIN_DB.prepare(
          "UPDATE staff_calls SET answer = ?, status = 'accepted', updated_at = datetime('now') WHERE id = ?"
        )
          .bind(answer, callId)
          .run();
        return json({ ok: true }, 200, corsHeaders);
      }
      if (action === 'status') {
        const status = String(body.status || '');
        if (!['accepted', 'declined', 'ended'].includes(status)) {
          return json({ error: 'invalid_status' }, 400, corsHeaders);
        }
        await env.ADMIN_DB.prepare(
          "UPDATE staff_calls SET status = ?, updated_at = datetime('now') WHERE id = ?"
        )
          .bind(status, callId)
          .run();
        return json({ ok: true }, 200, corsHeaders);
      }
      if (action === 'ice') {
        const candidate = String(body.candidate || '').slice(0, 4000);
        if (!candidate) return json({ error: 'empty_candidate' }, 400, corsHeaders);
        const side = call.caller_id === sessionUser.id ? 'caller' : 'callee';
        await env.ADMIN_DB.prepare(
          'INSERT INTO staff_call_ice (id, call_id, side, candidate) VALUES (?, ?, ?, ?)'
        )
          .bind(makeId(), callId, side, candidate)
          .run();
        return json({ ok: true }, 200, corsHeaders);
      }
    }

    const callIceMatch = path.match(/^\/api\/admin\/staff\/calls\/([^/]+)\/ice$/);
    if (callIceMatch && method === 'GET') {
      const call = await env.ADMIN_DB.prepare('SELECT * FROM staff_calls WHERE id = ?')
        .bind(callIceMatch[1])
        .first();
      if (!call || (call.caller_id !== sessionUser.id && call.callee_id !== sessionUser.id)) {
        return json({ error: 'not_found' }, 404, corsHeaders);
      }
      const mySide = call.caller_id === sessionUser.id ? 'caller' : 'callee';
      const rows = await env.ADMIN_DB.prepare(
        `SELECT id, side, candidate, created_at FROM staff_call_ice
           WHERE call_id = ? AND side != ? ORDER BY created_at ASC LIMIT 200`
      )
        .bind(callIceMatch[1], mySide)
        .all();
      return json({ candidates: rows.results }, 200, corsHeaders);
    }

    // ----- Staff group calls (mesh rooms, capped at 6 participants) -----
    const GROUP_CALL_CAP = 6;

    async function roomFor(roomId) {
      const room = await env.ADMIN_DB.prepare('SELECT * FROM staff_call_rooms WHERE id = ?')
        .bind(roomId)
        .first();
      if (!room) return { error: 'not_found' };
      if (!(await staffIsMember(room.thread_id))) return { error: 'forbidden' };
      return { room };
    }

    async function roomParticipants(roomId) {
      const rows = await env.ADMIN_DB.prepare(
        `SELECT p.user_id AS id, u.email, u.name FROM staff_call_participants p
           JOIN admin_users u ON u.id = p.user_id
           WHERE p.room_id = ? AND p.status = 'joined'`
      )
        .bind(roomId)
        .all();
      return rows.results;
    }

    if (path === '/api/admin/staff/call-rooms' && method === 'POST') {
      const body = await readBody(request);
      const threadId = String(body.thread_id || '').trim();
      const kind = body.kind === 'audio' ? 'audio' : 'video';
      if (!threadId) return json({ error: 'invalid_call' }, 400, corsHeaders);
      if (!(await staffIsMember(threadId))) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      let room = await env.ADMIN_DB.prepare(
        "SELECT * FROM staff_call_rooms WHERE thread_id = ? AND status = 'open' ORDER BY created_at DESC LIMIT 1"
      )
        .bind(threadId)
        .first();
      if (room) {
        // A room with nobody active for 10+ minutes is stale – start fresh,
        // otherwise old offers/answers poison the new sessions.
        const lastJoin = await env.ADMIN_DB.prepare(
          'SELECT MAX(joined_at) AS m FROM staff_call_participants WHERE room_id = ?'
        )
          .bind(room.id)
          .first();
        const lastMs =
          lastJoin && lastJoin.m
            ? new Date(String(lastJoin.m).replace(' ', 'T') + 'Z').getTime()
            : 0;
        if (Date.now() - lastMs > 10 * 60 * 1000) {
          await env.ADMIN_DB.prepare("UPDATE staff_call_rooms SET status = 'ended' WHERE id = ?")
            .bind(room.id)
            .run();
          await env.ADMIN_DB.prepare(
            "UPDATE staff_call_participants SET status = 'left' WHERE room_id = ?"
          )
            .bind(room.id)
            .run();
          room = null;
        }
      }
      if (!room) {
        const roomId = makeId();
        await env.ADMIN_DB.prepare(
          'INSERT INTO staff_call_rooms (id, thread_id, kind, started_by) VALUES (?, ?, ?, ?)'
        )
          .bind(roomId, threadId, kind, sessionUser.id)
          .run();
        room = { id: roomId, thread_id: threadId, kind, status: 'open' };
      }
      const joined = await env.ADMIN_DB.prepare(
        "SELECT COUNT(*) AS c FROM staff_call_participants WHERE room_id = ? AND status = 'joined'"
      )
        .bind(room.id)
        .first();
      const already = await env.ADMIN_DB.prepare(
        'SELECT status FROM staff_call_participants WHERE room_id = ? AND user_id = ?'
      )
        .bind(room.id, sessionUser.id)
        .first();
      if ((!already || already.status !== 'joined') && joined.c >= GROUP_CALL_CAP) {
        return json({ error: 'room_full', cap: GROUP_CALL_CAP }, 409, corsHeaders);
      }
      await env.ADMIN_DB.prepare(
        `INSERT INTO staff_call_participants (room_id, user_id, status, joined_at)
           VALUES (?, ?, 'joined', datetime('now'))
           ON CONFLICT(room_id, user_id) DO UPDATE SET status = 'joined', joined_at = datetime('now')`
      )
        .bind(room.id, sessionUser.id)
        .run();
      return json(
        { ok: true, room, participants: await roomParticipants(room.id) },
        200,
        corsHeaders
      );
    }

    const roomMatch = path.match(/^\/api\/admin\/staff\/call-rooms\/([^/]+)$/);
    if (roomMatch && method === 'GET') {
      const found = await roomFor(roomMatch[1]);
      if (found.error) {
        return json({ error: found.error }, found.error === 'forbidden' ? 403 : 404, corsHeaders);
      }
      const peers = await env.ADMIN_DB.prepare(
        'SELECT * FROM staff_call_peers WHERE room_id = ? AND (from_user = ? OR to_user = ?)'
      )
        .bind(found.room.id, sessionUser.id, sessionUser.id)
        .all();
      return json(
        {
          room: found.room,
          participants: await roomParticipants(found.room.id),
          peers: peers.results
        },
        200,
        corsHeaders
      );
    }

    const roomActionMatch = path.match(/^\/api\/admin\/staff\/call-rooms\/([^/]+)\/(leave|end)$/);
    if (roomActionMatch && method === 'PUT') {
      const found = await roomFor(roomActionMatch[1]);
      if (found.error) {
        return json({ error: found.error }, found.error === 'forbidden' ? 403 : 404, corsHeaders);
      }
      if (roomActionMatch[2] === 'leave') {
        await env.ADMIN_DB.prepare(
          "UPDATE staff_call_participants SET status = 'left' WHERE room_id = ? AND user_id = ?"
        )
          .bind(found.room.id, sessionUser.id)
          .run();
        const remaining = await env.ADMIN_DB.prepare(
          "SELECT COUNT(*) AS c FROM staff_call_participants WHERE room_id = ? AND status = 'joined'"
        )
          .bind(found.room.id)
          .first();
        if (!remaining || !remaining.c) {
          await env.ADMIN_DB.prepare(
            "UPDATE staff_call_rooms SET status = 'ended', updated_at = datetime('now') WHERE id = ?"
          )
            .bind(found.room.id)
            .run();
        }
      } else {
        if (!can(sessionUser, 'chat.calls_manage') && found.room.started_by !== sessionUser.id) {
          return json({ error: 'forbidden' }, 403, corsHeaders);
        }
        await env.ADMIN_DB.prepare(
          "UPDATE staff_call_rooms SET status = 'ended', updated_at = datetime('now') WHERE id = ?"
        )
          .bind(found.room.id)
          .run();
        await env.ADMIN_DB.prepare(
          "UPDATE staff_call_participants SET status = 'left' WHERE room_id = ?"
        )
          .bind(found.room.id)
          .run();
      }
      return json({ ok: true }, 200, corsHeaders);
    }

    const roomPeersMatch = path.match(/^\/api\/admin\/staff\/call-rooms\/([^/]+)\/peers$/);
    if (roomPeersMatch && method === 'POST') {
      const found = await roomFor(roomPeersMatch[1]);
      if (found.error) {
        return json({ error: found.error }, found.error === 'forbidden' ? 403 : 404, corsHeaders);
      }
      const body = await readBody(request);
      const toUser = String(body.to_user || '').trim();
      const offer = String(body.offer || '').slice(0, 200000);
      if (!toUser || !offer || toUser === sessionUser.id) {
        return json({ error: 'invalid_peer' }, 400, corsHeaders);
      }
      const target = await env.ADMIN_DB.prepare(
        "SELECT user_id FROM staff_call_participants WHERE room_id = ? AND user_id = ? AND status = 'joined'"
      )
        .bind(found.room.id, toUser)
        .first();
      if (!target) return json({ error: 'participant_not_found' }, 404, corsHeaders);
      await env.ADMIN_DB.prepare(
        `INSERT INTO staff_call_peers (id, room_id, from_user, to_user, offer)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(room_id, from_user, to_user)
           DO UPDATE SET offer = excluded.offer, answer = NULL, created_at = datetime('now')`
      )
        .bind(makeId(), found.room.id, sessionUser.id, toUser, offer)
        .run();
      const row = await env.ADMIN_DB.prepare(
        'SELECT id FROM staff_call_peers WHERE room_id = ? AND from_user = ? AND to_user = ?'
      )
        .bind(found.room.id, sessionUser.id, toUser)
        .first();
      return json({ ok: true, peer_id: row.id }, 200, corsHeaders);
    }

    const roomPeerMatch = path.match(/^\/api\/admin\/staff\/call-rooms\/([^/]+)\/peers\/([^/]+)$/);
    if (roomPeerMatch && method === 'PUT') {
      const found = await roomFor(roomPeerMatch[1]);
      if (found.error) {
        return json({ error: found.error }, found.error === 'forbidden' ? 403 : 404, corsHeaders);
      }
      const peer = await env.ADMIN_DB.prepare(
        'SELECT * FROM staff_call_peers WHERE id = ? AND room_id = ?'
      )
        .bind(roomPeerMatch[2], found.room.id)
        .first();
      if (!peer) return json({ error: 'not_found' }, 404, corsHeaders);
      if (peer.to_user !== sessionUser.id) return json({ error: 'forbidden' }, 403, corsHeaders);
      const body = await readBody(request);
      const answer = String(body.answer || '').slice(0, 200000);
      if (!answer) return json({ error: 'empty_answer' }, 400, corsHeaders);
      await env.ADMIN_DB.prepare('UPDATE staff_call_peers SET answer = ? WHERE id = ?')
        .bind(answer, peer.id)
        .run();
      return json({ ok: true }, 200, corsHeaders);
    }

    const roomPeerIceMatch = path.match(
      /^\/api\/admin\/staff\/call-rooms\/([^/]+)\/peers\/([^/]+)\/ice$/
    );
    if (roomPeerIceMatch && (method === 'GET' || method === 'POST')) {
      const found = await roomFor(roomPeerIceMatch[1]);
      if (found.error) {
        return json({ error: found.error }, found.error === 'forbidden' ? 403 : 404, corsHeaders);
      }
      const peer = await env.ADMIN_DB.prepare(
        'SELECT * FROM staff_call_peers WHERE id = ? AND room_id = ?'
      )
        .bind(roomPeerIceMatch[2], found.room.id)
        .first();
      if (!peer) return json({ error: 'not_found' }, 404, corsHeaders);
      if (peer.from_user !== sessionUser.id && peer.to_user !== sessionUser.id) {
        return json({ error: 'forbidden' }, 403, corsHeaders);
      }
      if (method === 'POST') {
        const body = await readBody(request);
        const candidate = String(body.candidate || '').slice(0, 4000);
        if (!candidate) return json({ error: 'empty_candidate' }, 400, corsHeaders);
        await env.ADMIN_DB.prepare(
          'INSERT INTO staff_call_peer_ice (id, peer_id, from_user, candidate) VALUES (?, ?, ?, ?)'
        )
          .bind(makeId(), peer.id, sessionUser.id, candidate)
          .run();
        return json({ ok: true }, 200, corsHeaders);
      }
      const rows = await env.ADMIN_DB.prepare(
        'SELECT id, from_user, candidate FROM staff_call_peer_ice WHERE peer_id = ? AND from_user != ? ORDER BY created_at ASC LIMIT 200'
      )
        .bind(peer.id, sessionUser.id)
        .all();
      return json({ candidates: rows.results }, 200, corsHeaders);
    }

    return json({ error: 'not found' }, 404, corsHeaders);
  }

  if (path === '/api/visitors' && method === 'GET') {
    const list = await listAll(env.ORDERS, 'visit:');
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
}

export default {
  async fetch(request, env, ctx) {
    // Correlate every log line / alert / error report with one request id.
    const requestId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);
    // Any unexpected throw (malformed URL escape, KV/D1 hiccup, a bug in one
    // route) must still answer JSON with CORS instead of a 500 error page.
    try {
      const res = await handleRequest(request, env, ctx);
      try {
        res.headers.set('X-Request-Id', requestId);
      } catch {
        /* some responses have immutable headers */
      }
      return res;
    } catch (err) {
      const path = new URL(request.url).pathname;
      const detail = String((err && err.message) || err).slice(0, 300);
      // Structured console line for Cloudflare Workers Logs / Tail Workers.
      console.error(
        JSON.stringify({
          event: 'request_failed',
          requestId,
          path,
          method: request.method,
          error: detail
        })
      );
      try {
        await opsAlert(
          env,
          env.ORDERS,
          'Worker request failed',
          path + ' [' + requestId + ']: ' + detail
        );
      } catch {
        /* alerting is best effort */
      }
      const allowedOrigin = corsOriginFor(request, allowedOrigins(env));
      const headers = Object.assign({}, cors(allowedOrigin), { 'X-Request-Id': requestId });
      return json({ error: 'internal_error', requestId }, 500, headers);
    }
  },

  async scheduled(controller, env, _ctx) {
    // The owner can pause automatic reports from the admin panel.
    const reportEnabled = (await env.ORDERS.get('config:report_enabled')) !== '0';
    if (reportEnabled) {
      // A failing report (KV/D1 hiccup, email outage) must never abort the
      // rest of the nightly job (analytics email, retention, stock alerts).
      try {
        await runDailyReport(env, env.ORDERS);
      } catch (err) {
        try {
          await opsAlert(
            env,
            env.ORDERS,
            'Daily report failed',
            String((err && err.message) || err).slice(0, 300)
          );
        } catch {
          /* alerting is best effort */
        }
      }
    }

    // Daily analytics email (GraphQL Analytics → insights → HTML email).
    try {
      await sendAnalyticsReportEmail(env);
    } catch {
      /* analytics must never break the scheduled job */
    }

    // Housekeeping: purge expired sessions, OTP rows and rate-limit buckets.
    if (env.ADMIN_DB) {
      const now = new Date().toISOString();
      try {
        await env.ADMIN_DB.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?')
          .bind(now)
          .run();
        await env.ADMIN_DB.prepare('DELETE FROM rate_limits WHERE expires_at <= ?').bind(now).run();
        // Lockouts whose lock has expired (counter reset happens on next failure).
        await env.ADMIN_DB.prepare(
          'DELETE FROM login_attempts WHERE locked_until IS NOT NULL AND locked_until <= ?'
        )
          .bind(now)
          .run();
        // Data retention: prune audit logs older than the configured window.
        const retentionRaw = await env.ORDERS.get('config:audit_retention_days');
        const retentionDays = Math.max(parseInt(retentionRaw || '90', 10) || 90, 7);
        await env.ADMIN_DB.prepare("DELETE FROM audit_logs WHERE created_at <= datetime('now', ?)")
          .bind('-' + retentionDays + ' days')
          .run();
        // First-party analytics retention (default 180 days, min 30).
        const analyticsDays = Math.max(
          parseInt((await env.ORDERS.get('config:analytics_retention_days')) || '180', 10) || 180,
          30
        );
        await env.ADMIN_DB.prepare(
          "DELETE FROM analytics_events WHERE created_at <= datetime('now', ?)"
        )
          .bind('-' + analyticsDays + ' days')
          .run();
        await env.ADMIN_DB.prepare(
          "DELETE FROM analytics_sessions WHERE last_seen_at <= datetime('now', ?)"
        )
          .bind('-' + analyticsDays + ' days')
          .run();
        await env.ADMIN_DB.prepare(
          "DELETE FROM analytics_conversions WHERE at <= datetime('now', ?)"
        )
          .bind('-' + analyticsDays + ' days')
          .run();
      } catch {
        /* D1 optional */
      }

      // Optional nightly low-stock digest (email + WhatsApp when configured).
      try {
        // Release abandoned checkout holds (also done lazily at checkout).
        await releaseExpiredReservations(env.ADMIN_DB);
        if ((await env.ORDERS.get('config:low_stock_alerts')) === '1') {
          const low = await env.ADMIN_DB.prepare(
            `SELECT name, (quantity - reserved) AS available FROM stock_items
             WHERE (quantity - reserved) <= low_stock_threshold
             ORDER BY available ASC LIMIT 20`
          ).all();
          const items = low.results || [];
          if (items.length) {
            const NL = String.fromCharCode(10);
            const text =
              '⚠️ تنبيه متجر اليافعي: مخزون منخفض' +
              NL +
              items.map((i) => '• ' + i.name + ': ' + i.available).join(NL);
            await sendWhatsApp(env, env.ORDERS, text);
            await sendEmail(
              env,
              env.ORDERS,
              'تنبيه المخزون المنخفض – متجر اليافعي',
              text,
              [businessEmail('ecommerce', 'sales')],
              { business: 'ecommerce', kind: 'sales' }
            );
          }
        }
      } catch {
        /* alerts optional */
      }

      // Back-in-stock: email the waiters of variants that have stock again.
      try {
        const waiters = await env.ADMIN_DB.prepare(
          `SELECT sn.id, sn.email, sn.variant_id, pv.name_ar, p.slug
           FROM stock_notifications sn
           JOIN product_variants pv ON pv.id = sn.variant_id
           JOIN products p ON p.id = pv.product_id
           LEFT JOIN stock_items si ON si.id = pv.stock_item_id
           WHERE sn.notified_at IS NULL AND (si.id IS NULL OR si.quantity - si.reserved > 0)
           LIMIT 20`
        ).all();
        for (const waiter of waiters.results || []) {
          const claim = await env.ADMIN_DB.prepare(
            "UPDATE stock_notifications SET notified_at = datetime('now') WHERE id = ? AND notified_at IS NULL"
          )
            .bind(waiter.id)
            .run();
          if (!claim.meta || claim.meta.changes === 0) continue;
          const NL = String.fromCharCode(10);
          const page = 'https://alyafie.my/products/' + waiter.slug + '/';
          await sendEmail(
            env,
            env.ORDERS,
            'عاد للمخزون: ' + (waiter.name_ar || waiter.variant_id),
            [
              'المنتج متوفر الآن!',
              waiter.name_ar || waiter.variant_id,
              page,
              '',
              'It is back in stock – order it here:',
              page
            ].join(NL),
            [waiter.email],
            {
              business: 'ecommerce',
              kind: 'info',
              channel: 'resend',
              replyTo: businessEmail('ecommerce', 'info')
            }
          );
        }
      } catch {
        /* notifications optional */
      }

      // Scheduled social posts (published through the unified API when set).
      try {
        const due = await env.ADMIN_DB.prepare(
          "SELECT * FROM social_posts WHERE status = 'pending' AND datetime(scheduled_at) <= datetime('now') ORDER BY scheduled_at LIMIT 10"
        ).all();
        for (const post of due.results || []) {
          const result = await publishSocialPost(env, post);
          if (result.reason === 'social_not_configured') break; // retry after setup
          await env.ADMIN_DB.prepare(
            "UPDATE social_posts SET status = ?, published_at = datetime('now'), result = ? WHERE id = ? AND status = 'pending'"
          )
            .bind(result.ok ? 'sent' : 'failed', String(result.reason || '').slice(0, 300), post.id)
            .run();
        }
      } catch {
        /* social queue optional */
      }

      // Retention: chat history older than the configured window (30 days by
      // default) is deleted so the database does not grow forever.
      try {
        const retentionDays = Math.max(
          parseInt((await env.ORDERS.get('config:chat_retention_days')) || '30', 10) || 30,
          7
        );
        const cutoff = '-' + retentionDays + ' days';
        await env.ADMIN_DB.prepare(
          "DELETE FROM staff_messages WHERE created_at <= datetime('now', ?)"
        )
          .bind(cutoff)
          .run();
        await env.ADMIN_DB.prepare("DELETE FROM staff_calls WHERE created_at <= datetime('now', ?)")
          .bind(cutoff)
          .run();
        await env.ADMIN_DB.prepare(
          "DELETE FROM staff_call_rooms WHERE created_at <= datetime('now', ?)"
        )
          .bind(cutoff)
          .run();
        await env.ADMIN_DB.prepare(
          `DELETE FROM staff_threads WHERE created_at <= datetime('now', ?)
             AND id NOT IN (SELECT DISTINCT thread_id FROM staff_messages)`
        )
          .bind(cutoff)
          .run();
        // Technical tables that would otherwise grow forever.
        await env.ADMIN_DB.prepare(
          "DELETE FROM webhook_events WHERE processed_at <= datetime('now', '-90 days')"
        ).run();
        await env.ADMIN_DB.prepare(
          "DELETE FROM account_tokens WHERE created_at <= datetime('now', '-7 days')"
        ).run();
        await env.ADMIN_DB.prepare(
          "DELETE FROM stock_notifications WHERE notified_at IS NOT NULL AND notified_at <= datetime('now', '-90 days')"
        ).run();
      } catch {
        /* retention optional */
      }

      // Media hygiene: delete photos that no catalogue row references.
      try {
        await sweepOrphanMedia(env);
      } catch {
        /* media cleanup optional */
      }
    }
  }
};
