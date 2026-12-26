// Baseline behaviour tests for the API Worker (Phase 1).
// These tests run the real Worker source with mocked Cloudflare bindings,
// so they protect the existing API contract before any refactoring.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import { loadWorker, createMockKV, makeRequest, stripeSignature } from './helpers/harness.mjs';

const WEBHOOK_SECRET = 'whsec_test_secret';

// Minimal D1 stand-in: routes SQL to a handler and records every statement.
function createMockD1(handler = () => null) {
  const calls = [];
  const run = (sql, args, kind) => {
    calls.push({ sql, args, kind });
    return handler(sql, args, kind);
  };
  return {
    calls,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            first: async () => run(sql, args, 'first'),
            run: async () => run(sql, args, 'run'),
            all: async () => run(sql, args, 'all')
          };
        },
        first: async () => run(sql, [], 'first'),
        run: async () => run(sql, [], 'run'),
        all: async () => run(sql, [], 'all')
      };
    }
  };
}

// D1 stub that resolves a super_admin session (any bearer token).
function superAdminD1(extra = () => undefined) {
  return createMockD1((sql, args, kind) => {
    const mine = extra(sql, args, kind);
    if (mine !== undefined) return mine;
    if (sql.includes('FROM admin_sessions s')) {
      return {
        id: 'sess_test',
        user_id: 'admin_test',
        u_id: 'admin_test',
        email: 'boss@northstars.my',
        role: 'super_admin',
        business: 'group',
        is_active: 1,
        expires_at: '2099-01-01T00:00:00.000Z'
      };
    }
    if (kind === 'run') return {};
    if (kind === 'all') return { results: [] };
    return null;
  });
}

// D1 stub with a configurable session role/business (for chat scoping tests).
function sessionD1({ role = 'super_admin', business = 'group' } = {}, extra = () => undefined) {
  return createMockD1((sql, args, kind) => {
    const mine = extra(sql, args, kind);
    if (mine !== undefined) return mine;
    if (sql.includes('FROM admin_sessions s')) {
      return {
        id: 'sess_test',
        user_id: 'admin_test',
        u_id: 'admin_test',
        email: 'admin_test@northstars.my',
        role,
        business,
        is_active: 1,
        expires_at: '2099-01-01T00:00:00.000Z'
      };
    }
    if (kind === 'run') return {};
    if (kind === 'all') return { results: [] };
    return null;
  });
}

function setup(overrides = {}) {
  return loadWorker({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET },
    ...overrides
  });
}

const jsonBody = (value) => JSON.stringify(value);

test('OPTIONS preflight returns the CORS policy', async () => {
  const { dispatch } = await setup();
  const response = await dispatch(makeRequest('/api/lead', { method: 'OPTIONS' }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://alyafie.my');
});

test('the allowed origin is a deployment setting (preview can differ)', async () => {
  const { dispatch } = await setup({
    bindings: {
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      ALLOWED_ORIGIN: 'https://northstars-preview.northstars-my.workers.dev'
    }
  });
  const response = await dispatch(makeRequest('/api/stats'));
  assert.equal(
    response.headers.get('Access-Control-Allow-Origin'),
    'https://northstars-preview.northstars-my.workers.dev'
  );
});

test('the alyafie.my origin is accepted and echoed', async () => {
  const { dispatch } = await setup();
  const response = await dispatch(
    makeRequest('/api/lead', { method: 'OPTIONS', headers: { Origin: 'https://alyafie.my' } })
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://alyafie.my');
});

test('a foreign origin is rejected for state-changing requests', async () => {
  const { dispatch } = await setup();
  const response = await dispatch(
    makeRequest('/api/lead', {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: '{}'
    })
  );
  assert.equal(response.status, 403);
});

test('unknown order reference returns 404 with paid:false', async () => {
  const { dispatch } = await setup();
  const response = await dispatch(makeRequest('/api/order/NS-UNKNOWN'));
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { paid: false });
});

test('funnel events increment KV counters', async () => {
  const { dispatch, kv } = await setup();
  const response = await dispatch(makeRequest('/api/event/wizard_start', { method: 'POST' }));
  assert.equal(response.status, 200);
  assert.equal(await kv.get('stat:wizard_start'), '1');

  const stats = await dispatch(makeRequest('/api/stats'));
  assert.deepEqual(await stats.json(), { wizard_start: 1 });
});

test('quote leads are stored in KV and counted', async () => {
  const { dispatch, kv } = await setup();
  const payload = jsonBody({
    name: 'Test Customer',
    phone: '+60123456789',
    email: 'customer@example.com',
    dest: 'كوالالمبور',
    notes: 'عائلة',
    marketing: true
  });
  const response = await dispatch(
    makeRequest('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload
    })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.ok, true);

  const leads = await kv.list({ prefix: 'lead:' });
  assert.equal(leads.keys.length, 1);
  assert.equal(await kv.get('stat:quote_request'), '1');

  const stored = JSON.parse(await kv.get(leads.keys[0].name));
  assert.equal(stored.email, 'customer@example.com');
  assert.equal(stored.marketing, true);
});

test('travel quote leads notify t.sales@ from the Travel mailbox', async () => {
  const sent = [];
  const EMAIL = {
    async send(message) {
      sent.push(message);
    }
  };
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, EMAIL }
  });
  const response = await dispatch(
    makeRequest('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ name: 'Test Customer', phone: '+60123456789', dest: 'كوالالمبور' })
    })
  );
  assert.equal(response.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to.length, 1);
  assert.equal(sent[0].to[0], 't.sales@northstars.my');
  assert.equal(sent[0].from, 'NorthStar Travel <t.sales@northstars.my>');
});

test('quote leads acknowledge the customer once per day via Resend', async () => {
  const resend = [];
  const fetchMock = async (url, init) => {
    resend.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ id: 're_1' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  };
  const EMAIL = { async send() {} };
  const kv = createMockKV();
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, RESEND_KEY: 'test', EMAIL },
    fetchMock
  });
  const send = () =>
    dispatch(
      makeRequest('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonBody({
          name: 'Customer',
          phone: '+60123456789',
          email: 'customer@example.com'
        })
      })
    );

  const first = await send();
  assert.equal((await first.json()).ack, true);
  assert.equal(resend.length, 1);
  assert.equal(resend[0].url, 'https://api.resend.com/emails');
  assert.equal(resend[0].body.to[0], 'customer@example.com');
  assert.equal(resend[0].body.from, 'NorthStar Travel <t.info@northstars.my>');
  assert.equal(resend[0].body.reply_to, 't.sales@northstars.my');

  const second = await send();
  assert.equal((await second.json()).ack, false);
  assert.equal(resend.length, 1);
});

test('Stripe webhook rejects an invalid signature', async () => {
  const { dispatch } = await setup();
  const payload = jsonBody({
    type: 'checkout.session.completed',
    data: { object: { object: 'checkout.session', id: 'cs_bad', payment_status: 'paid' } }
  });
  const response = await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': 't=1,v1=deadbeef' }
    })
  );
  assert.equal(response.status, 400);
});

test('Stripe webhook stores a paid order that the order endpoint can verify', async () => {
  const { dispatch, kv } = await setup();
  const payload = jsonBody({
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_test_123',
        payment_status: 'paid',
        client_reference_id: 'NS-REF-1',
        amount_total: 490000,
        currency: 'myr',
        customer_details: { email: 'buyer@example.com' }
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  const response = await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': signature }
    })
  );
  assert.equal(response.status, 200);
  assert.ok(await kv.get('order:NS-REF-1'));
  assert.ok(await kv.get('session:cs_test_123'));

  const status = await dispatch(makeRequest('/api/order/NS-REF-1'));
  assert.deepEqual(await status.json(), {
    paid: true,
    ref: 'NS-REF-1',
    amount: 490000,
    currency: 'myr',
    status: 'paid'
  });
});

test('visitor counter records the Cloudflare country and totals', async () => {
  const { dispatch } = await setup();
  const visit = await dispatch(makeRequest('/api/visit', { method: 'POST' }, { country: 'MY' }));
  assert.equal(visit.status, 200);

  const visitors = await dispatch(makeRequest('/api/visitors'));
  const data = await visitors.json();
  assert.equal(data.total, 1);
  assert.equal(data.countryCount, 1);
  assert.deepEqual(data.countries, [{ code: 'MY', count: 1 }]);
});

test('checkout answers 503 while Stripe is not configured in KV', async () => {
  const { dispatch } = await setup();
  const response = await dispatch(
    makeRequest('/api/checkout', {
      method: 'POST',
      body: jsonBody({ pkgId: 'malaysia-0', mode: 'full', ref: 'NS-TEST' })
    })
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'checkout_not_configured' });
});

// ---- Checkout pricing ----

const PRICE_MAP = {
  packages: { 'malaysia-0': 4900, 'services-0': 250 },
  addons: { insurance: 120 },
  seasons: [{ from: '12-15', to: '01-10', multiplier: 1.3 }]
};

async function checkout({ body, stock = null } = {}) {
  const kv = createMockKV({
    'config:stripe_key': 'sk_test_mock',
    'config:price_map': JSON.stringify(PRICE_MAP)
  });
  let stripeForm = null;
  const fetchMock = async (url, init) => {
    if (String(url).includes('api.stripe.com/v1/checkout/sessions')) {
      stripeForm = new URLSearchParams(String(init.body));
      return new Response(
        JSON.stringify({
          id: 'cs_test_mock',
          url: 'https://checkout.stripe.com/c/pay/cs_test_mock'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error('unexpected fetch: ' + url);
  };
  const bindings = { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET };
  if (stock) {
    bindings.ADMIN_DB = superAdminD1((sql) => {
      if (sql.includes('FROM stock_items WHERE id = ?')) return stock;
      return undefined;
    });
  }
  const { dispatch } = await setup({ kv, bindings, fetchMock });
  const response = await dispatch(
    makeRequest('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ pkgId: 'malaysia-0', mode: 'full', ref: 'NS-BUY', ...body })
    })
  );
  return { response, data: await response.json(), stripeForm };
}

test('checkout charges the base price', async () => {
  const { response, data, stripeForm } = await checkout({ body: { date: '2026-06-01' } });
  assert.equal(response.status, 200);
  assert.equal(data.amount, 4900);
  assert.equal(stripeForm.get('line_items[0][price_data][unit_amount]'), '490000');
});

test('checkout applies the seasonal multiplier to packages', async () => {
  const { data } = await checkout({ body: { date: '2026-12-20' } });
  assert.equal(data.amount, 6370);
});

test('checkout does not season standalone services', async () => {
  const { data } = await checkout({ body: { pkgId: 'services-0', date: '2026-12-20' } });
  assert.equal(data.amount, 250);
});

test('checkout adds the selected add-ons', async () => {
  const { data } = await checkout({ body: { date: '2026-06-01', addons: ['insurance'] } });
  assert.equal(data.amount, 5020);
});

test('checkout charges a 20% deposit', async () => {
  const { data } = await checkout({ body: { date: '2026-06-01', mode: 'deposit' } });
  assert.equal(data.amount, 980);
});

test('checkout refuses a sold-out package', async () => {
  const { response, data } = await checkout({
    body: { date: '2026-06-01' },
    stock: { quantity: 0, reserved: 0 }
  });
  assert.equal(response.status, 409);
  assert.deepEqual(data, { error: 'out_of_stock' });
});

test('unknown routes return 404', async () => {
  const { dispatch } = await setup();
  const response = await dispatch(makeRequest('/api/does-not-exist'));
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'not found' });
});

test('the scheduled report handler stores a daily report', async () => {
  const { handlers, kv, env } = await setup();
  await handlers.scheduled({}, env, { waitUntil() {} });

  const reports = await kv.list({ prefix: 'report:' });
  assert.equal(reports.keys.length, 1);
  const report = JSON.parse(await kv.get(reports.keys[0].name));
  assert.ok(report.date);
  assert.ok(report.funnel);
  assert.equal(report.sent, false);
});

test('admin IP allowlist blocks requests from unknown IPs', async () => {
  const kv = createMockKV({ 'config:admin_ip_allowlist': '203.0.113.0/24' });
  const { dispatch } = await setup({
    kv,
    bindings: {
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      ADMIN_DB: superAdminD1()
    }
  });
  const response = await dispatch(
    makeRequest('/api/admin/auth/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '198.51.100.9' },
      body: jsonBody({ email: 'admin@northstars.my' })
    })
  );
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: 'ip_not_allowed', ip: '198.51.100.9' });
});

test('admin IP allowlist accepts a matching CIDR', async () => {
  const kv = createMockKV({ 'config:admin_ip_allowlist': '203.0.113.0/24' });
  const { dispatch } = await setup({
    kv,
    bindings: {
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      ADMIN_DB: superAdminD1()
    }
  });
  const response = await dispatch(
    makeRequest('/api/admin/auth/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.42' },
      body: jsonBody({ email: 'admin@northstars.my' })
    })
  );
  assert.equal(response.status, 200);
});

test('IP allowlist settings validate entries and persist to KV', async () => {
  const kv = createMockKV();
  const { dispatch } = await setup({
    kv,
    bindings: {
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      ADMIN_DB: superAdminD1()
    }
  });
  const headers = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer test-session-token'
  };

  const invalid = await dispatch(
    makeRequest('/api/admin/security/ip-allowlist', {
      method: 'PUT',
      headers,
      body: jsonBody({ allowlist: 'not-an-ip' })
    })
  );
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, 'invalid_allowlist_entry');

  const saved = await dispatch(
    makeRequest('/api/admin/security/ip-allowlist', {
      method: 'PUT',
      headers,
      body: jsonBody({ allowlist: '203.0.113.7, 10.0.0.0/8' })
    })
  );
  assert.equal(saved.status, 200);
  assert.equal(await kv.get('config:admin_ip_allowlist'), '203.0.113.7, 10.0.0.0/8');
});

test('backup codes are generated once and stored hashed', async () => {
  const db = superAdminD1((sql, args, kind) => {
    if (sql.includes('COUNT(*) AS c FROM backup_codes')) return { c: 10 };
    if (kind === 'run') return {};
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: {
      STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
      ADMIN_DB: db
    }
  });
  const headers = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer test-session-token'
  };

  const generated = await dispatch(
    makeRequest('/api/admin/auth/backup-codes', { method: 'POST', headers })
  );
  assert.equal(generated.status, 200);
  const { codes } = await generated.json();
  assert.equal(codes.length, 10);
  codes.forEach((code) => assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/));

  const inserts = db.calls.filter((c) => c.sql.includes('INSERT INTO backup_codes'));
  assert.equal(inserts.length, 10);
  const plain = new Set(codes.map((c) => c.replace(/-/g, '')));
  inserts.forEach(({ args }) => assert.ok(!plain.has(args[2])));

  const remaining = await dispatch(makeRequest('/api/admin/auth/backup-codes', { headers }));
  assert.equal(remaining.status, 200);
  assert.equal((await remaining.json()).remaining, 10);
});

test('a department channel only includes its business unit and the leaders', async () => {
  const header = { 'Content-Type': 'application/json', Authorization: 'Bearer test-session-token' };
  let threadArgs = null;
  const members = [];
  const db = sessionD1({ role: 'admin', business: 'travel' }, (sql, args, kind) => {
    if (
      sql.includes(
        "FROM admin_users WHERE is_active = 1 AND (business = ? OR role = 'super_admin')"
      )
    ) {
      return { results: [{ id: 'admin_travel' }, { id: 'admin_leader' }] };
    }
    if (sql.includes('INSERT INTO staff_threads') && kind === 'run') {
      threadArgs = args;
      return {};
    }
    if (sql.includes('INSERT OR IGNORE INTO staff_thread_members') && kind === 'run') {
      members.push(args[1]);
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/staff/threads', {
      method: 'POST',
      headers: header,
      body: jsonBody({ title: 'Travel channel', type: 'department', business: 'travel' })
    })
  );
  assert.equal(response.status, 200);
  assert.equal(threadArgs[4], 'travel');
  assert.deepEqual(new Set(members), new Set(['admin_test', 'admin_travel', 'admin_leader']));
});

test('an admin cannot open a department channel for another business', async () => {
  const header = { 'Content-Type': 'application/json', Authorization: 'Bearer test-session-token' };
  const db = sessionD1({ role: 'admin', business: 'travel' });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/staff/threads', {
      method: 'POST',
      headers: header,
      body: jsonBody({ title: 'Ventures channel', type: 'department', business: 'ventures' })
    })
  );
  assert.equal(response.status, 403);
});

test('direct chats stay inside the business unit unless a leader starts them', async () => {
  const header = { 'Content-Type': 'application/json', Authorization: 'Bearer test-session-token' };
  const target = (sql) =>
    sql.includes('SELECT id, business, role FROM admin_users WHERE id = ?')
      ? { id: 'user_ventures', business: 'ventures', role: 'staff' }
      : undefined;

  const admin = sessionD1({ role: 'admin', business: 'travel' }, target);
  const first = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: admin }
  });
  const forbidden = await first.dispatch(
    makeRequest('/api/admin/staff/threads', {
      method: 'POST',
      headers: header,
      body: jsonBody({ title: 'Cross unit', type: 'direct', member_ids: ['user_ventures'] })
    })
  );
  assert.equal(forbidden.status, 403);
  assert.equal((await forbidden.json()).error, 'member_outside_business');

  const members = [];
  const leader = sessionD1({ role: 'super_admin', business: 'group' }, (sql, args, kind) => {
    const hit = target(sql);
    if (hit !== undefined) return hit;
    if (sql.includes('INSERT OR IGNORE INTO staff_thread_members') && kind === 'run') {
      members.push(args[1]);
      return {};
    }
    return undefined;
  });
  const second = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: leader }
  });
  const allowed = await second.dispatch(
    makeRequest('/api/admin/staff/threads', {
      method: 'POST',
      headers: header,
      body: jsonBody({ title: 'Cross unit', type: 'direct', member_ids: ['user_ventures'] })
    })
  );
  assert.equal(allowed.status, 200);
  assert.ok(members.includes('user_ventures'));
});

test('staff colleagues are limited to the business unit and the leaders', async () => {
  const rows = [
    { id: 'u_travel', email: 'a@northstars.my', name: 'A', role: 'staff', business: 'travel' },
    {
      id: 'u_leader',
      email: 'leader@northstars.my',
      name: 'Leader',
      role: 'super_admin',
      business: 'group'
    }
  ];
  const db = sessionD1({ role: 'staff', business: 'travel' }, (sql) =>
    sql.includes("(business = ? OR role = 'super_admin')") ? { results: rows } : undefined
  );
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/staff/colleagues', {
      headers: { Authorization: 'Bearer test-session-token' }
    })
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).colleagues.length, 2);
  assert.ok(
    db.calls.some(
      (call) =>
        call.sql.includes("(business = ? OR role = 'super_admin')") && call.args[0] === 'travel'
    )
  );
});

const AUTH_HEADER = { Authorization: 'Bearer test-session-token' };

test('a staff member can be granted a permission', async () => {
  const db = sessionD1({ role: 'staff', business: 'travel' }, (sql) => {
    if (sql.includes('SELECT permission, allowed FROM user_permissions')) {
      return { results: [{ permission: 'users.view', allowed: 1 }] };
    }
    if (sql.includes('FROM admin_users u') && sql.includes('LEFT JOIN login_attempts')) {
      return { results: [] };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(makeRequest('/api/admin/users', { headers: AUTH_HEADER }));
  assert.equal(response.status, 200);
});

test('a denied permission wins over the role default', async () => {
  const db = sessionD1({ role: 'staff', business: 'travel' }, (sql) => {
    if (sql.includes('SELECT permission, allowed FROM user_permissions')) {
      return { results: [{ permission: 'chat.use', allowed: 0 }] };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/staff/colleagues', { headers: AUTH_HEADER })
  );
  assert.equal(response.status, 403);
});

test('a Supreme Leader cannot have permissions edited', async () => {
  const db = sessionD1({ role: 'super_admin', business: 'group' }, (sql) => {
    if (sql.includes('SELECT id, email, role, business FROM admin_users WHERE id = ?')) {
      return { id: 'admin_leader', email: 'leader@northstars.my', role: 'super_admin' };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/users/admin_leader/permissions', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ overrides: { 'users.create': false } })
    })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'cannot_modify_supreme_leader_permissions');
});

test('permission overrides are validated and saved', async () => {
  let deleted = false;
  const inserted = [];
  const db = sessionD1({ role: 'super_admin', business: 'group' }, (sql, args, kind) => {
    if (sql.includes('SELECT id, email, role, business FROM admin_users WHERE id = ?')) {
      return { id: 'user_staff', email: 'staff@northstars.my', role: 'staff' };
    }
    if (sql.includes('DELETE FROM user_permissions') && kind === 'run') {
      deleted = true;
      return {};
    }
    if (sql.includes('INSERT INTO user_permissions') && kind === 'run') {
      inserted.push(args.slice(0, 3));
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const request = (overrides) =>
    makeRequest('/api/admin/users/user_staff/permissions', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ overrides })
    });

  const invalid = await dispatch(request({ 'nope.nope': true }));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, 'invalid_permission');

  const saved = await dispatch(request({ 'stock.create': true, 'audit.view': false }));
  assert.equal(saved.status, 200);
  assert.ok(deleted);
  assert.deepEqual(inserted, [
    ['user_staff', 'stock.create', 1],
    ['user_staff', 'audit.view', 0]
  ]);
});

test('a delegated admin cannot delete a Supreme Leader', async () => {
  const db = sessionD1({ role: 'admin', business: 'travel' }, (sql, args) => {
    if (sql.includes('SELECT permission, allowed FROM user_permissions')) {
      return { results: [{ permission: 'users.delete', allowed: 1 }] };
    }
    if (sql.includes('SELECT id, email, role, business FROM admin_users WHERE id = ?')) {
      return { id: args[0], email: 'leader@northstars.my', role: 'super_admin' };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/users/admin_leader', { method: 'DELETE', headers: AUTH_HEADER })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'cannot_delete_supreme_leader');
});

test('a delegated admin cannot promote anyone to Supreme Leader', async () => {
  const db = sessionD1({ role: 'admin', business: 'travel' }, (sql, args) => {
    if (sql.includes('SELECT permission, allowed FROM user_permissions')) {
      return { results: [{ permission: 'users.role', allowed: 1 }] };
    }
    if (sql.includes('SELECT id, email, role, business FROM admin_users WHERE id = ?')) {
      return { id: args[0], email: 'staff@northstars.my', role: 'staff', business: 'travel' };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/users/user_staff/role', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ role: 'super_admin' })
    })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'cannot_assign_super_admin');
});

test('a delegated manager cannot grant a permission they do not hold', async () => {
  const db = sessionD1({ role: 'admin', business: 'travel' }, (sql, args) => {
    if (sql.includes('SELECT permission, allowed FROM user_permissions')) {
      return { results: [{ permission: 'users.permissions', allowed: 1 }] };
    }
    if (sql.includes('SELECT id, email, role, business FROM admin_users WHERE id = ?')) {
      return { id: args[0], email: 'staff@northstars.my', role: 'staff' };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/users/user_staff/permissions', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ overrides: { 'users.role': true } })
    })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'cannot_grant_unheld_permission');
});

test('archiving a chat hides it only for that member', async () => {
  const updates = [];
  const db = sessionD1({ role: 'staff', business: 'travel' }, (sql, args, kind) => {
    if (
      sql.includes('SELECT thread_id FROM staff_thread_members WHERE thread_id = ? AND user_id = ?')
    ) {
      return { thread_id: args[0] };
    }
    if (sql.includes('UPDATE staff_thread_members SET is_archived') && kind === 'run') {
      updates.push(args.slice());
      return {};
    }
    if (sql.includes('UPDATE staff_threads SET is_archived') && kind === 'run') {
      updates.push(['THREAD-WIDE']);
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/staff/threads/th1/archive', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ archived: true })
    })
  );
  assert.equal(response.status, 200);
  assert.deepEqual(updates, [[1, 'th1', 'admin_test']]);
});

test('new staff join their unit channels and guidance automatically', async () => {
  let createdId = null;
  const syncs = [];
  const db = sessionD1({ role: 'super_admin', business: 'group' }, (sql, args, kind) => {
    if (sql.includes('SELECT id FROM admin_users WHERE email = ?')) return null;
    if (sql.includes('INSERT INTO admin_users') && kind === 'run') {
      createdId = args[0];
      return {};
    }
    if (sql.includes('INSERT OR IGNORE INTO staff_thread_members') && kind === 'run') {
      syncs.push(args.slice());
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/users', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({
        email: 'new@northstars.my',
        role: 'staff',
        business: 'ventures'
      })
    })
  );
  assert.equal(response.status, 200);
  assert.ok(createdId);
  assert.deepEqual(syncs, [[createdId, 'ventures']]);
});

// ---- eCommerce catalogue (Phase 1) ----

const normalizeSql = (sql) => String(sql).replace(/\s+/g, ' ').trim();

test('the public products endpoint returns stock availability per variant', async () => {
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM products WHERE status')) {
      return {
        results: [
          {
            id: 'soya',
            slug: 'soya-milk',
            name_ar: 'حليب الصويا',
            name_en: 'Soy milk',
            description_ar: '',
            description_en: '',
            category: 'food',
            status: 'active',
            sort_order: 0
          }
        ]
      };
    }
    if (s.startsWith('SELECT pv.*')) {
      return {
        results: [
          {
            id: 'soya-250',
            product_id: 'soya',
            name_ar: '250 مل',
            name_en: '250 ml',
            sku: 'soya-250',
            price_cents: 300,
            status: 'active',
            stock_item_id: 'soya-250',
            stock_name: 'x',
            stock_quantity: 3,
            stock_reserved: 0,
            stock_threshold: 5
          },
          {
            id: 'soya-500',
            product_id: 'soya',
            name_ar: '500 مل',
            name_en: '500 ml',
            sku: 'soya-500',
            price_cents: 600,
            status: 'active',
            stock_item_id: 'soya-500',
            stock_name: 'y',
            stock_quantity: 0,
            stock_reserved: 0,
            stock_threshold: 5
          },
          {
            id: 'soya-1000',
            product_id: 'soya',
            name_ar: '1 لتر',
            name_en: '1 litre',
            sku: 'soya-1000',
            price_cents: 1200,
            status: 'active',
            stock_item_id: null,
            stock_name: null,
            stock_quantity: null,
            stock_reserved: null,
            stock_threshold: null
          }
        ]
      };
    }
    if (s.startsWith('SELECT * FROM product_images')) return { results: [] };
    if (kind === 'run') return {};
    if (kind === 'all') return { results: [] };
    return null;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(makeRequest('/api/products'));
  assert.equal(response.status, 200);
  const data = await response.json();
  const variants = data.products[0].variants;
  assert.equal(variants.find((v) => v.id === 'soya-250').availability, 'low_stock');
  assert.equal(variants.find((v) => v.id === 'soya-500').availability, 'out_of_stock');
  assert.equal(variants.find((v) => v.id === 'soya-1000').availability, 'untracked');
});

test('product payload keeps image ids so inline and admin delete work', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM products ')) {
      return {
        results: [
          {
            id: 'soya',
            slug: 'soya',
            name_ar: 'صويا',
            name_en: 'Soya',
            status: 'active',
            sort_order: 0
          }
        ]
      };
    }
    if (s.startsWith('SELECT pv.*')) return { results: [] };
    if (s.startsWith('SELECT * FROM product_images')) {
      return {
        results: [
          {
            id: 'img-1',
            product_id: 'soya',
            url: 'https://northstars.my/api/media/products/soya.jpg',
            alt_ar: '',
            alt_en: '',
            sort_order: 0
          }
        ]
      };
    }
    if (s.startsWith('SELECT * FROM product_reviews')) return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(makeRequest('/api/admin/products', { headers: AUTH_HEADER }));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.products[0].images[0].id, 'img-1');
});

test('inline page content overrides validate and save or reset', async () => {
  const calls = [];
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT INTO content_overrides')) {
      calls.push(['upsert', args]);
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('DELETE FROM content_overrides')) {
      calls.push(['delete', args]);
      return { meta: { changes: 1 } };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const headers = { ...AUTH_HEADER, 'Content-Type': 'application/json' };
  const save = await dispatch(
    makeRequest('/api/admin/content', {
      method: 'PUT',
      headers,
      body: jsonBody({
        scope: '/ventures',
        selector: 't:3',
        kind: 'text',
        value: 'Edited heading'
      })
    })
  );
  assert.equal(save.status, 200);
  assert.equal(calls[0][0], 'upsert');
  assert.equal(calls[0][1][4], 'Edited heading');

  const reset = await dispatch(
    makeRequest('/api/admin/content', {
      method: 'PUT',
      headers,
      body: jsonBody({ scope: '/ventures', selector: 't:3', kind: 'text', value: '' })
    })
  );
  assert.equal(reset.status, 200);
  assert.equal(calls[1][0], 'delete');

  const badSelector = await dispatch(
    makeRequest('/api/admin/content', {
      method: 'PUT',
      headers,
      body: jsonBody({ scope: '/ventures', selector: 'x:1', kind: 'text', value: 'nope' })
    })
  );
  assert.equal(badSelector.status, 400);

  const badScope = await dispatch(
    makeRequest('/api/admin/content', {
      method: 'PUT',
      headers,
      body: jsonBody({ scope: '/admin/users', selector: 't:0', kind: 'text', value: 'nope' })
    })
  );
  assert.equal(badScope.status, 400);
});

test('inline page content requires settings.manage permission', async () => {
  const db = sessionD1({ role: 'staff' });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/admin/content', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ scope: '/', selector: 't:0', kind: 'text', value: 'x' })
    })
  );
  assert.equal(res.status, 403);
});

test('public content endpoint returns the overrides for one scope', async () => {
  const db = createMockD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT selector, kind, value FROM content_overrides')) {
      return { results: [{ selector: 't:2', kind: 'text', value: 'Edited heading' }] };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(makeRequest('/api/content?scope=%2Fventures'));
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.scope, '/ventures');
  assert.equal(data.overrides['t:2'], 'Edited heading');
  const invalid = await dispatch(makeRequest('/api/content?scope=../admin'));
  assert.equal(invalid.status, 400);
});

test('a customer resets the password with the recovery code and gets a new code', async () => {
  const code = 'ABCD1234EFGH';
  const codeHash = createHash('sha256').update(code).digest('hex');
  let passwordUpdated = null;
  let sessionsDeleted = 0;
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT quantity, expires_at FROM rate_limits')) return null;
    if (s.startsWith('SELECT id, recovery_code_hash FROM users')) {
      return { id: 'cust_1', recovery_code_hash: codeHash };
    }
    if (s.startsWith('UPDATE users SET password_hash')) {
      passwordUpdated = args;
      return {};
    }
    if (s.startsWith('DELETE FROM sessions WHERE user_id')) {
      sessionsDeleted++;
      return {};
    }
    if (s.startsWith('DELETE FROM rate_limits') || s.startsWith('INSERT INTO rate_limits')) {
      return {};
    }
    if (kind === 'run') return {};
    if (kind === 'all') return { results: [] };
    return null;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const headers = { 'Content-Type': 'application/json', Origin: 'https://northstars.my' };

  const bad = await dispatch(
    makeRequest('/api/auth/recover', {
      method: 'POST',
      headers,
      body: jsonBody({ email: 'u@example.com', recoveryCode: 'WRONG', newPassword: 'newpass123' })
    })
  );
  assert.equal(bad.status, 401);

  const ok = await dispatch(
    makeRequest('/api/auth/recover', {
      method: 'POST',
      headers,
      body: jsonBody({ email: 'u@example.com', recoveryCode: code, newPassword: 'newpass123' })
    })
  );
  assert.equal(ok.status, 200);
  const data = await ok.json();
  assert.equal(data.ok, true);
  assert.ok(data.recoveryCode && data.recoveryCode !== code);
  assert.ok(passwordUpdated, 'password hash was updated');
  assert.equal(sessionsDeleted, 1);
});

test('a staff member without products.create cannot create a store product', async () => {
  const db = sessionD1({ role: 'staff' });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/products', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({
        id: 'gift-box',
        slug: 'gift-box',
        nameAr: 'صندوق هدايا',
        nameEn: 'Gift box'
      })
    })
  );
  assert.equal(response.status, 403);
});

test('an admin creates a store product through the admin API', async () => {
  let inserted = null;
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM products WHERE id = ? OR slug = ?')) return null;
    if (s.startsWith('INSERT INTO products')) {
      inserted = args.slice();
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/products', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({
        id: 'gift-box',
        slug: 'gift-box',
        nameAr: 'صندوق هدايا',
        nameEn: 'Gift box',
        status: 'active'
      })
    })
  );
  assert.equal(response.status, 200);
  assert.ok(inserted, 'INSERT INTO products was executed');
  assert.equal(inserted[0], 'gift-box');
});

test('the Stripe webhook is idempotent per event id', async () => {
  const events = new Map();
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT OR IGNORE INTO webhook_events')) {
      if (events.has(args[0])) return { meta: { changes: 0 } };
      events.set(args[0], 'processing');
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('SELECT status FROM webhook_events')) {
      return events.has(args[0]) ? { status: events.get(args[0]) } : null;
    }
    if (s.startsWith("UPDATE webhook_events SET status = 'processed'")) {
      events.set(args[0], 'processed');
      return { meta: { changes: 1 } };
    }
    if (s.includes('FROM admin_kv')) return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const payload = jsonBody({
    id: 'evt_idem_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_idem',
        payment_status: 'paid',
        client_reference_id: 'NS-IDEM',
        amount_total: 500,
        currency: 'myr'
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  const send = () =>
    dispatch(
      makeRequest('/api/stripe-webhook', {
        method: 'POST',
        body: payload,
        headers: { 'Stripe-Signature': signature }
      })
    );
  const first = await send();
  assert.equal(first.status, 200);
  assert.equal((await first.json()).duplicate, undefined);
  const second = await send();
  assert.equal(second.status, 200);
  assert.equal((await second.json()).duplicate, true);
  assert.equal(events.get('evt_idem_1'), 'processed');
});

test('a webhook payment below the catalogue price is flagged, not recorded as paid', async () => {
  const db = createMockD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT price_cents FROM product_variants')) return { price_cents: 300 };
    if (s.startsWith('SELECT stock_item_id FROM product_variants'))
      return { stock_item_id: 'soya-250' };
    if (s.startsWith('UPDATE stock_items SET quantity = quantity - 1')) {
      return { meta: { changes: 1 } };
    }
    if (s.includes('FROM admin_kv')) return { results: [] };
    return undefined;
  });
  const { dispatch, kv } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const payload = jsonBody({
    id: 'evt_mismatch_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_mismatch',
        payment_status: 'paid',
        client_reference_id: 'NS-MISMATCH',
        amount_total: 100,
        currency: 'myr',
        metadata: { package_id: 'soya-250:full' }
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  const response = await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': signature }
    })
  );
  assert.equal(response.status, 200);
  const stored = JSON.parse(await kv.get('order:NS-MISMATCH'));
  assert.equal(stored.status, 'mismatch');
  const status = await dispatch(makeRequest('/api/order/NS-MISMATCH'));
  assert.equal((await status.json()).paid, false);
  // A flagged payment must not consume stock.
  assert.ok(!db.calls.some((c) => normalizeSql(c.sql).startsWith('UPDATE stock_items')));
});

test('a paid store order decrements the stock row linked to its variant', async () => {
  const db = createMockD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT price_cents FROM product_variants')) return { price_cents: 300 };
    if (s.startsWith('SELECT stock_item_id FROM product_variants')) {
      return { stock_item_id: 'stock-row-soya-250' };
    }
    if (s.startsWith('UPDATE stock_items SET quantity = quantity - 1')) {
      return { meta: { changes: 1 } };
    }
    if (s.includes('FROM admin_kv')) return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const payload = jsonBody({
    id: 'evt_stock_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_stock',
        payment_status: 'paid',
        client_reference_id: 'NS-STOCK',
        amount_total: 400,
        currency: 'myr',
        metadata: { package_id: 'soya-250:full' }
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  const response = await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': signature }
    })
  );
  assert.equal(response.status, 200);
  const update = db.calls.find((c) =>
    normalizeSql(c.sql).startsWith('UPDATE stock_items SET quantity = quantity - 1')
  );
  assert.ok(update, 'stock update ran');
  assert.equal(update.args[0], 'stock-row-soya-250');
  const adjustment = db.calls.find((c) =>
    normalizeSql(c.sql).includes('INSERT INTO stock_adjustments')
  );
  assert.ok(adjustment, 'adjustment recorded');
  assert.equal(adjustment.args[1], 'stock-row-soya-250');
});

test('the webhook keeps the shipping address and phone on the order', async () => {
  const { dispatch, kv } = await setup();
  const payload = jsonBody({
    id: 'evt_ship_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_ship',
        payment_status: 'paid',
        client_reference_id: 'NS-SHIP',
        amount_total: 1300,
        currency: 'myr',
        customer_details: { email: 'buyer@example.com', phone: '+60123456789' },
        shipping_details: {
          name: 'A Buyer',
          address: {
            line1: '1 Jalan Test',
            city: 'Kuala Lumpur',
            postal_code: '50000',
            country: 'MY'
          }
        },
        shipping_cost: { amount_total: 1000 }
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  const response = await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': signature }
    })
  );
  assert.equal(response.status, 200);
  const stored = JSON.parse(await kv.get('order:NS-SHIP'));
  assert.equal(stored.shipping.line1, '1 Jalan Test');
  assert.equal(stored.shipping.city, 'Kuala Lumpur');
  assert.equal(stored.shippingCost, 1000);
  assert.equal(stored.phone, '+60123456789');
});

// ---- Store checkout, reservations & fulfillment (Phase 2) ----

function stripeSessionMock(capture) {
  return async (url, init) => {
    if (String(url).includes('api.stripe.com/v1/checkout/sessions')) {
      capture.form = new URLSearchParams(String(init.body));
      return new Response(
        JSON.stringify({
          id: 'cs_store_mock',
          url: 'https://checkout.stripe.com/c/pay/cs_store_mock'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error('unexpected fetch: ' + url);
  };
}

const STORE_VARIANTS = {
  'soya-250': {
    id: 'soya-250',
    product_id: 'soya',
    name_ar: '250 مل',
    name_en: '250 ml',
    price_cents: 300,
    stock_item_id: 'soya-250',
    product_name_ar: 'حليب الصويا',
    product_name_en: 'Soy milk'
  },
  'soya-500': {
    id: 'soya-500',
    product_id: 'soya',
    name_ar: '500 مل',
    name_en: '500 ml',
    price_cents: 600,
    stock_item_id: 'soya-500',
    product_name_ar: 'حليب الصويا',
    product_name_en: 'Soy milk'
  }
};

test('store checkout prices the cart from D1 and reserves stock per item', async () => {
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT pv.id, pv.product_id')) return STORE_VARIANTS[args[0]] || null;
    if (s.startsWith('UPDATE stock_items SET reserved = reserved +'))
      return { meta: { changes: 1 } };
    if (s.includes('FROM stock_reservations') && kind === 'all') return { results: [] };
    return undefined;
  });
  const capture = {};
  const { dispatch } = await setup({
    kv: createMockKV({ 'config:stripe_key': 'sk_test_mock' }),
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock: stripeSessionMock(capture)
  });
  const response = await dispatch(
    makeRequest('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({
        items: [
          { variantId: 'soya-250', quantity: 2 },
          { variantId: 'soya-500', quantity: 1 }
        ],
        email: 'buyer@example.com'
      })
    })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.subtotal, 1200);
  assert.equal(capture.form.get('line_items[0][price_data][unit_amount]'), '300');
  assert.equal(capture.form.get('line_items[0][quantity]'), '2');
  assert.equal(capture.form.get('line_items[1][price_data][unit_amount]'), '600');
  assert.equal(capture.form.get('metadata[order_ref]'), data.ref);
  const reservationInserts = db.calls.filter((c) =>
    normalizeSql(c.sql).startsWith('INSERT INTO stock_reservations')
  );
  assert.equal(reservationInserts.length, 2);
});

test('store checkout rolls back the holds when an item sells out', async () => {
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT pv.id, pv.product_id')) return STORE_VARIANTS[args[0]] || null;
    if (s.startsWith('UPDATE stock_items SET reserved = reserved +'))
      return { meta: { changes: 0 } };
    if (s.includes('FROM stock_reservations') && kind === 'all') return { results: [] };
    return undefined;
  });
  const capture = {};
  const { dispatch } = await setup({
    kv: createMockKV({ 'config:stripe_key': 'sk_test_mock' }),
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock: stripeSessionMock(capture)
  });
  const response = await dispatch(
    makeRequest('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ items: [{ variantId: 'soya-250', quantity: 1 }] })
    })
  );
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, 'out_of_stock');
  const cancelled = db.calls.find((c) =>
    normalizeSql(c.sql).startsWith("UPDATE orders SET status = 'cancelled'")
  );
  assert.ok(cancelled, 'the pending order is cancelled');
});

test('the webhook marks the D1 store order paid and commits its holds', async () => {
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM orders WHERE ref = ?')) {
      return {
        id: 'ord_1',
        ref: args[0],
        subtotal_cents: 1000,
        total_cents: 1000,
        payment_status: 'unpaid'
      };
    }
    if (s.startsWith("UPDATE orders SET payment_status = 'paid'")) return { meta: { changes: 1 } };
    if (s.startsWith('SELECT * FROM stock_reservations WHERE order_ref')) {
      return { results: [{ id: 'res_1', stock_item_id: 'soya-250', quantity: 2, status: 'held' }] };
    }
    if (s.startsWith("UPDATE stock_reservations SET status = 'committed'")) {
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('UPDATE stock_items SET quantity = quantity -'))
      return { meta: { changes: 1 } };
    if (s.startsWith('SELECT * FROM order_items')) return { results: [] };
    if (s.includes('FROM admin_kv')) return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const payload = jsonBody({
    id: 'evt_store_paid_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_store_paid',
        payment_status: 'paid',
        client_reference_id: 'NS-S-TEST-1',
        amount_total: 1010,
        currency: 'myr',
        metadata: { order_ref: 'NS-S-TEST-1', business: 'ecommerce' },
        customer_details: { email: '' }
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  const response = await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': signature }
    })
  );
  assert.equal(response.status, 200);
  const paidUpdate = db.calls.find((c) =>
    normalizeSql(c.sql).startsWith("UPDATE orders SET payment_status = 'paid'")
  );
  assert.ok(paidUpdate, 'D1 order moved to paid');
  const committed = db.calls.find((c) =>
    normalizeSql(c.sql).startsWith("UPDATE stock_reservations SET status = 'committed'")
  );
  assert.ok(committed, 'the hold was committed');
});

test('an admin can fulfill a paid store order with tracking', async () => {
  let shipmentInsert = null;
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM orders WHERE ref = ?')) {
      return {
        id: 'ord_1',
        ref: args[0],
        payment_status: 'paid',
        customer_email: '',
        total_cents: 1000
      };
    }
    if (s.startsWith('INSERT INTO shipments')) {
      shipmentInsert = args.slice();
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/orders/NS-S-1/fulfill', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({
        carrier: 'PosLaju',
        trackingNumber: 'EM123',
        trackingUrl: 'https://track.example/EM123'
      })
    })
  );
  assert.equal(response.status, 200);
  assert.ok(shipmentInsert, 'shipment row inserted');
  assert.equal(shipmentInsert[2], 'PosLaju');
});

test('the legacy KV orders can be imported into D1 once', async () => {
  const kv = createMockKV({
    'order:NS-OLD-1': JSON.stringify({
      ref: 'NS-OLD-1',
      amount: 490000,
      currency: 'myr',
      email: 'a@b.c',
      packageId: 'malaysia-0:full',
      at: '2026-12-01T10:00:00.000Z',
      status: 'paid'
    })
  });
  let orderInsert = null;
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM orders WHERE ref = ?')) return null;
    if (s.startsWith('SELECT id, product_id, stock_item_id FROM product_variants')) return null;
    if (s.startsWith('INSERT INTO orders')) {
      orderInsert = true;
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/orders/backfill', { method: 'POST', headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.imported, 1);
  assert.equal(data.skipped, 0);
  assert.ok(orderInsert);
});

// ---- Discounts, returns, reviews & analytics (Phase 3) ----

const DISCOUNT_ROW = {
  id: 'disc_1',
  code: 'SAVE10',
  kind: 'percent',
  value: 10,
  min_subtotal_cents: 0,
  starts_at: null,
  ends_at: null,
  max_uses: null,
  used_count: 0,
  active: 1
};

function storeCheckoutMock({ discount = DISCOUNT_ROW, claimChanges = 1 } = {}) {
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT pv.id, pv.product_id')) return STORE_VARIANTS[args[0]] || null;
    if (s.startsWith('UPDATE stock_items SET reserved = reserved +'))
      return { meta: { changes: 1 } };
    if (s.includes('FROM stock_reservations') && kind === 'all') return { results: [] };
    if (discount && s.startsWith('SELECT * FROM discounts WHERE code')) return discount;
    if (s.startsWith('UPDATE discounts SET used_count = used_count + 1')) {
      return { meta: { changes: claimChanges } };
    }
    return undefined;
  });
  const capture = {};
  const fetchMock = async (url, init) => {
    if (String(url).includes('api.stripe.com/v1/coupons')) {
      capture.couponForm = new URLSearchParams(String(init.body));
      return new Response(JSON.stringify({ id: 'coupon_test_1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (String(url).includes('api.stripe.com/v1/checkout/sessions')) {
      capture.form = new URLSearchParams(String(init.body));
      return new Response(
        JSON.stringify({ id: 'cs_discount', url: 'https://checkout.stripe.com/c/pay/cs_discount' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error('unexpected fetch: ' + url);
  };
  return { db, capture, fetchMock };
}

test('a discount code is validated, claimed and sent to Stripe as a coupon', async () => {
  const { db, capture, fetchMock } = storeCheckoutMock();
  const { dispatch } = await setup({
    kv: createMockKV({ 'config:stripe_key': 'sk_test_mock' }),
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const response = await dispatch(
    makeRequest('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({
        items: [{ variantId: 'soya-250', quantity: 4 }],
        email: 'buyer@example.com',
        discountCode: 'save10',
        marketing: true
      })
    })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.subtotal, 1200);
  assert.equal(data.discount, 120);
  assert.equal(data.total, 1080);
  assert.equal(capture.couponForm.get('amount_off'), '120');
  assert.equal(capture.form.get('discounts[0][coupon]'), 'coupon_test_1');
  const orderInsert = db.calls.find((c) => normalizeSql(c.sql).startsWith('INSERT INTO orders'));
  assert.ok(orderInsert, 'order row inserted');
  // ..., discount_cents, tax_cents, total_cents, discount_code, consent_marketing, email, phone
  assert.equal(orderInsert.args[3], 120);
  assert.equal(orderInsert.args[4], 0);
  assert.equal(orderInsert.args[5], 1080);
  assert.equal(orderInsert.args[6], 'SAVE10');
  assert.equal(orderInsert.args[7], 1);
});

test('an exhausted discount code refuses the checkout', async () => {
  const { db, fetchMock } = storeCheckoutMock({ claimChanges: 0 });
  const { dispatch } = await setup({
    kv: createMockKV({ 'config:stripe_key': 'sk_test_mock' }),
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const response = await dispatch(
    makeRequest('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({
        items: [{ variantId: 'soya-250', quantity: 1 }],
        discountCode: 'SAVE10'
      })
    })
  );
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, 'discount_exhausted');
});

test('receiving a return restocks the item exactly once', async () => {
  const state = { received: false };
  const db2 = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM returns WHERE id = ?')) {
      return {
        id: 'ret_1',
        order_id: 'ord_1',
        order_item_id: 'item_1',
        quantity: 2,
        status: state.received ? 'received' : 'approved',
        restocked: state.received ? 1 : 0
      };
    }
    if (s.startsWith("UPDATE returns SET status = 'received'")) {
      if (state.received) return { meta: { changes: 0 } };
      state.received = true;
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('SELECT stock_item_id FROM order_items')) return { stock_item_id: 'soya-250' };
    if (s.startsWith('UPDATE stock_items SET quantity = quantity +'))
      return { meta: { changes: 1 } };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db2 }
  });
  const receive = () =>
    dispatch(
      makeRequest('/api/admin/returns/ret_1', {
        method: 'PUT',
        headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
        body: jsonBody({ action: 'receive' })
      })
    );
  const first = await receive();
  assert.equal(first.status, 200);
  const second = await receive();
  assert.equal(second.status, 409);
  const stockUpdates = db2.calls.filter((c) =>
    normalizeSql(c.sql).startsWith('UPDATE stock_items SET quantity = quantity +')
  );
  assert.equal(stockUpdates.length, 1, 'restocked exactly once');
  assert.equal(stockUpdates[0].args[0], 2);
});

test('a review is accepted only for a bought product of a paid order', async () => {
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM products WHERE id = ?')) return { id: 'soya' };
    if (s.startsWith('SELECT * FROM orders WHERE ref = ?')) {
      return {
        id: 'ord_1',
        ref: args[0],
        payment_status: 'paid',
        customer_email: 'buyer@example.com'
      };
    }
    if (s.startsWith('SELECT id FROM order_items WHERE order_id = ? AND product_id = ?')) {
      return args[1] === 'soya' ? { id: 'item_1' } : null;
    }
    if (s.startsWith('SELECT id FROM product_reviews')) return null;
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const review = (rating) =>
    dispatch(
      makeRequest('/api/products/soya/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonBody({
          orderRef: 'NS-S-1',
          email: 'buyer@example.com',
          rating,
          title: 'Great',
          body: 'Tasty'
        })
      })
    );
  const ok = await review(5);
  assert.equal(ok.status, 200);
  const invalid = await review(9);
  assert.equal(invalid.status, 400);
});

test('the ecommerce analytics endpoint summarises D1 orders', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT COUNT(*) AS orders') && s.includes('FROM orders o')) {
      return { orders: 3, revenue: 9000 };
    }
    if (s.startsWith('SELECT COALESCE(SUM(refund_amount_cents), 0)')) return { refunded: 500 };
    if (s.startsWith('SELECT COALESCE(SUM(oi.quantity), 0)') && s.includes('order_items oi')) {
      return { units: 7 };
    }
    if (s.startsWith('SELECT oi.variant_id')) {
      return {
        results: [
          { variant_id: 'soya-250', name_snapshot: 'حليب الصويا – 250 مل', units: 5, revenue: 1500 }
        ]
      };
    }
    if (s.startsWith('SELECT substr(o.created_at'))
      return { results: [{ date: '2026-12-23', orders: 3, amount: 9000 }] };
    if (s.startsWith('SELECT COALESCE(SUM(quantity * COALESCE(unit_cost, 0))')) {
      return { value: 25000, units: 50, low: 1 };
    }
    if (s.startsWith('SELECT COUNT(*) AS c FROM returns')) return { c: 2 };
    if (s.startsWith('SELECT COUNT(*) AS c FROM product_reviews')) return { c: 1 };
    if (s.startsWith('SELECT COUNT(*) AS c FROM newsletter_subscribers')) return { c: 4 };
    if (s.startsWith('SELECT COUNT(*) AS c FROM orders WHERE business')) return { c: 4 };
    return undefined;
  });
  const { dispatch } = await setup({
    kv: createMockKV({
      'stat:store_checkout': '12',
      'stat:product_view': '120',
      'search:top': JSON.stringify({ soya: 5 })
    }),
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/analytics/ecommerce?days=30', { headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.orders, 3);
  assert.equal(data.revenue, 9000);
  assert.equal(data.averageOrderValue, 3000);
  assert.equal(data.units, 7);
  assert.equal(data.funnel.checkouts, 12);
  assert.equal(data.funnel.productViews, 120);
  assert.equal(data.pending.returns, 2);
  assert.equal(data.subscribers, 4);
  assert.equal(data.topSearches[0].query, 'soya');
});

test('reconciliation reports orders whose local state differs from Stripe', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT ref, stripe_session_id, total_cents, payment_status FROM orders')) {
      return {
        results: [
          { ref: 'NS-S-OK', stripe_session_id: 'cs_ok', total_cents: 1000, payment_status: 'paid' },
          {
            ref: 'NS-S-BAD',
            stripe_session_id: 'cs_bad',
            total_cents: 2000,
            payment_status: 'paid'
          }
        ]
      };
    }
    return undefined;
  });
  const fetchMock = async (url) => {
    if (String(url).includes('cs_ok')) {
      return new Response(JSON.stringify({ payment_status: 'paid', amount_total: 1000 }), {
        status: 200
      });
    }
    return new Response(JSON.stringify({ payment_status: 'paid', amount_total: 1500 }), {
      status: 200
    });
  };
  const { dispatch } = await setup({
    kv: createMockKV({ 'config:stripe_key': 'sk_test_mock' }),
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const response = await dispatch(
    makeRequest('/api/admin/analytics/reconciliation', { headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.checked, 2);
  assert.equal(data.issues.length, 1);
  assert.equal(data.issues[0].ref, 'NS-S-BAD');
  assert.equal(data.issues[0].issue, 'amount_mismatch');
});

test('store and travel checkouts can use different Stripe accounts', async () => {
  const keys = [];
  const fetchMock = async (url, init) => {
    if (String(url).includes('api.stripe.com/v1/checkout/sessions')) {
      keys.push(init.headers.Authorization);
      return new Response(
        JSON.stringify({ id: 'cs_multi', url: 'https://checkout.stripe.com/c/pay/cs_multi' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    throw new Error('unexpected fetch: ' + url);
  };
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT pv.id, pv.product_id')) return STORE_VARIANTS[args[0]] || null;
    if (s.startsWith('UPDATE stock_items SET reserved = reserved +'))
      return { meta: { changes: 1 } };
    if (s.includes('FROM stock_reservations') && kind === 'all') return { results: [] };
    return undefined;
  });
  const kv = createMockKV({
    'config:stripe_key': 'sk_shared',
    'config:stripe_key_ecommerce': 'sk_store',
    'config:stripe_key_travel': 'sk_travel',
    'config:price_map': JSON.stringify(PRICE_MAP)
  });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const store = await dispatch(
    makeRequest('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ items: [{ variantId: 'soya-250', quantity: 1 }] })
    })
  );
  assert.equal(store.status, 200);
  const travel = await dispatch(
    makeRequest('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ pkgId: 'malaysia-0', mode: 'full', ref: 'NS-T' })
    })
  );
  assert.equal(travel.status, 200);
  assert.deepEqual(keys, ['Bearer sk_store', 'Bearer sk_travel']);
});

test('the storefront query filters, sorts and paginates the catalogue', async () => {
  const db = createMockD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM products WHERE status')) {
      return {
        results: [
          {
            id: 'soya',
            slug: 'soya-milk',
            name_ar: 'حليب الصويا',
            name_en: 'Soy milk',
            description_ar: 'حليب صويا طازج',
            description_en: 'Fresh soy milk',
            category: 'food',
            name_ms: 'Susu soya',
            description_ms: 'Susu soya segar',
            tags: '["drinks","under-rm50"]',
            free_shipping: 0,
            status: 'active',
            sort_order: 0,
            created_at: '2026-12-01 10:00:00'
          },
          {
            id: 'gift',
            slug: 'gift-box',
            name_ar: 'صندوق هدايا',
            name_en: 'Gift box',
            description_ar: 'هدية',
            description_en: 'A gift',
            category: 'souvenirs',
            name_ms: 'Kotak hadiah',
            description_ms: 'Hadiah',
            tags: '["gift-ideas"]',
            free_shipping: 1,
            status: 'active',
            sort_order: 1,
            created_at: '2026-12-02 10:00:00'
          },
          {
            id: 'ebook',
            slug: 'malaysia-ebook',
            name_ar: 'كتاب رقمي',
            name_en: 'E-book',
            description_ar: 'دليل',
            description_en: 'Guide',
            category: 'digital',
            name_ms: null,
            description_ms: null,
            tags: '[]',
            free_shipping: 0,
            status: 'active',
            sort_order: 2,
            created_at: '2026-12-03 10:00:00'
          }
        ]
      };
    }
    if (s.startsWith('SELECT pv.*')) {
      return {
        results: [
          {
            id: 'soya-250',
            product_id: 'soya',
            name_ar: '250 مل',
            name_en: '250 ml',
            sku: 'soya-250',
            price_cents: 300,
            status: 'active',
            stock_item_id: 'soya-250',
            stock_name: 'a',
            stock_quantity: 10,
            stock_reserved: 0,
            stock_threshold: 5
          },
          {
            id: 'soya-500',
            product_id: 'soya',
            name_ar: '500 مل',
            name_en: '500 ml',
            sku: 'soya-500',
            price_cents: 600,
            status: 'active',
            stock_item_id: 'soya-500',
            stock_name: 'b',
            stock_quantity: 0,
            stock_reserved: 0,
            stock_threshold: 5
          },
          {
            id: 'gift-1',
            product_id: 'gift',
            name_ar: 'علبة',
            name_en: 'Box',
            sku: 'gift-1',
            price_cents: 5000,
            status: 'active',
            stock_item_id: 'gift-1',
            stock_name: 'c',
            stock_quantity: 3,
            stock_reserved: 0,
            stock_threshold: 5
          },
          {
            id: 'ebook-1',
            product_id: 'ebook',
            name_ar: 'نسخة',
            name_en: 'Copy',
            sku: 'ebook-1',
            price_cents: 1500,
            status: 'active',
            stock_item_id: 'ebook-1',
            stock_name: 'd',
            stock_quantity: 0,
            stock_reserved: 0,
            stock_threshold: 5
          }
        ]
      };
    }
    if (s.startsWith('SELECT * FROM product_images')) return { results: [] };
    if (s.startsWith('SELECT * FROM product_reviews')) {
      return {
        results: [
          {
            product_id: 'soya',
            status: 'approved',
            rating: 5,
            title: '',
            body: 'Great',
            created_at: '2026-12-20 10:00:00'
          },
          {
            product_id: 'soya',
            status: 'approved',
            rating: 5,
            title: '',
            body: 'Nice',
            created_at: '2026-12-21 10:00:00'
          }
        ]
      };
    }
    return undefined;
  });
  const { dispatch, kv } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const list = async (query) => {
    const res = await dispatch(makeRequest('/api/products' + query));
    return res.json();
  };

  const all = await list('');
  assert.equal(all.total, 3);
  assert.equal(all.shipping.my, 1000);
  assert.equal(all.shipping.intl, 3000);

  const food = await list('?category=food');
  assert.deepEqual(
    food.products.map((p) => p.id),
    ['soya']
  );
  assert.ok(food.facets.categories.some((f) => f.key === 'food' && f.count === 1));
  assert.ok(food.facets.categories.some((f) => f.key === 'souvenirs' && f.count === 1));

  const search = await list('?q=soy');
  assert.deepEqual(
    search.products.map((p) => p.id),
    ['soya']
  );

  const asc = await list('?sort=price_asc');
  assert.deepEqual(
    asc.products.map((p) => p.id),
    ['soya', 'ebook', 'gift']
  );
  const desc = await list('?sort=price_desc');
  assert.deepEqual(
    desc.products.map((p) => p.id),
    ['gift', 'ebook', 'soya']
  );
  const rated = await list('?sort=rating');
  assert.equal(rated.products[0].id, 'soya');

  const inStock = await list('?inStock=1');
  assert.ok(!inStock.products.some((p) => p.id === 'ebook'));

  const page = await list('?limit=1&offset=1');
  assert.equal(page.total, 3);
  assert.equal(page.products.length, 1);

  const badSort = await list('?sort=nonsense');
  assert.equal(badSort.sort, 'default');

  const tagged = await list('?tag=gift-ideas');
  assert.deepEqual(
    tagged.products.map((p) => p.id),
    ['gift']
  );
  assert.ok(tagged.facets.tags.some((f) => f.key === 'drinks' && f.count === 1));

  const freeShipping = await list('?freeShipping=1');
  assert.deepEqual(
    freeShipping.products.map((p) => p.id),
    ['gift']
  );

  const malay = await list('?q=susu');
  assert.deepEqual(
    malay.products.map((p) => p.id),
    ['soya']
  );

  // Search terms are logged in one bounded KV entry.
  const loggedSearches = JSON.parse((await kv.get('search:top')) || '{}');
  assert.equal(loggedSearches.soy, 1);
  assert.equal(loggedSearches.susu, 1);

  // ETag: the second request is answered 304 without a body.
  const first = await dispatch(makeRequest('/api/products'));
  const etag = first.headers.get('etag');
  assert.ok(etag);
  const cached = await dispatch(
    makeRequest('/api/products', { headers: { 'If-None-Match': etag } })
  );
  assert.equal(cached.status, 304);
});

test('a magic link lists the customer orders once', async () => {
  let used = false;
  const db = createMockD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM orders WHERE lower(customer_email)')) return { id: 'ord_1' };
    if (s.startsWith('INSERT INTO account_tokens')) return {};
    if (s.startsWith('SELECT * FROM account_tokens WHERE token_hash')) {
      return used ? null : { id: 'tok_1', email: 'buyer@example.com', used_at: null };
    }
    if (s.startsWith('UPDATE account_tokens SET used_at')) {
      if (used) return { meta: { changes: 0 } };
      used = true;
      return { meta: { changes: 1 } };
    }
    if (s.startsWith('SELECT ref, status, payment_status')) {
      return {
        results: [
          {
            ref: 'NS-S-1',
            status: 'paid',
            payment_status: 'paid',
            fulfillment_status: 'unfulfilled',
            total_cents: 1200,
            currency: 'myr',
            created_at: '2026-12-23 10:00:00'
          }
        ]
      };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const request = await dispatch(
    makeRequest('/api/store/account/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ email: 'buyer@example.com' })
    })
  );
  assert.equal(request.status, 200);
  assert.ok(db.calls.some((c) => normalizeSql(c.sql).startsWith('INSERT INTO account_tokens')));

  const first = await dispatch(makeRequest('/api/store/account/orders?token=abc123'));
  assert.equal(first.status, 200);
  assert.equal((await first.json()).orders[0].ref, 'NS-S-1');

  const second = await dispatch(makeRequest('/api/store/account/orders?token=abc123'));
  assert.equal(second.status, 401);
});

// ---- Media, marketing settings & deploy hook ----
test('a product photo is uploaded to R2 and served from /api/media', async () => {
  const stored = new Map();
  const r2 = {
    async put(key, value, opts) {
      stored.set(key, { value, opts });
    },
    async get(key) {
      const hit = stored.get(key);
      return hit
        ? { body: hit.value, httpMetadata: hit.opts.httpMetadata, httpEtag: '"etag"' }
        : null;
    },
    async delete(key) {
      stored.delete(key);
    },
    async list() {
      return {
        objects: [...stored.entries()].map(([key, hit]) => ({
          key,
          size: hit.value.byteLength || 0
        })),
        truncated: false
      };
    }
  };
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM products WHERE id = ?')) return { id: 'soya' };
    return undefined;
  });
  const formData = new FormData();
  formData.append(
    'file',
    new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
      type: 'image/png'
    }),
    'photo.png'
  );
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db, STORE_MEDIA: r2 }
  });
  const response = await dispatch(
    makeRequest('/api/admin/products/soya/images', {
      method: 'POST',
      headers: AUTH_HEADER,
      formData
    })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.ok(data.url.includes('/api/media/products/'));
  const key = data.url.split('/api/media/')[1];
  const served = await dispatch(makeRequest('/api/media/' + key));
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');
});

test('an upload with fake image bytes is rejected', async () => {
  const r2 = {
    async put() {
      throw new Error('must not store');
    }
  };
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM products WHERE id = ?')) return { id: 'soya' };
    return undefined;
  });
  const formData = new FormData();
  formData.append('file', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), 'fake.png');
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db, STORE_MEDIA: r2 }
  });
  const response = await dispatch(
    makeRequest('/api/admin/products/soya/images', {
      method: 'POST',
      headers: AUTH_HEADER,
      formData
    })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'invalid_image_content');
});

test('media usage is tracked and uploads stop at the storage limit', async () => {
  const r2 = {
    async put() {
      throw new Error('must not store');
    },
    async list() {
      return {
        objects: [{ key: 'big.bin', size: 10 * 1024 * 1024 * 1024 }],
        truncated: false
      };
    }
  };
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM products WHERE id = ?')) return { id: 'soya' };
    if (s.startsWith('SELECT COUNT(*) AS c FROM product_images')) return { c: 0 };
    return undefined;
  });
  const formData = new FormData();
  formData.append(
    'file',
    new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
      type: 'image/png'
    }),
    'photo.png'
  );
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db, STORE_MEDIA: r2 }
  });
  const usage = await dispatch(makeRequest('/api/admin/media/usage', { headers: AUTH_HEADER }));
  const usageData = await usage.json();
  assert.equal(usageData.configured, true);
  assert.ok(usageData.percent > 99);
  const response = await dispatch(
    makeRequest('/api/admin/products/soya/images', {
      method: 'POST',
      headers: AUTH_HEADER,
      formData
    })
  );
  assert.equal(response.status, 507);
  assert.equal((await response.json()).error, 'storage_limit');
});

test('video uploads are refused – video is a link only', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM products WHERE id = ?')) return { id: 'soya' };
    return undefined;
  });
  const formData = new FormData();
  formData.append('file', new Blob([new Uint8Array([0, 1, 2])], { type: 'video/mp4' }), 'clip.mp4');
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db, STORE_MEDIA: {} }
  });
  const response = await dispatch(
    makeRequest('/api/admin/products/soya/images', {
      method: 'POST',
      headers: AUTH_HEADER,
      formData
    })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'videos_must_be_links');
});

test('the media cleanup removes photos no catalogue row references', async () => {
  // Older than the one-hour grace window: freshly uploaded photos are kept
  // because their catalogue row may not exist yet.
  const old = new Date(Date.now() - 3 * 3600 * 1000);
  const objects = [
    { key: 'products/used.webp', size: 100, uploaded: old },
    { key: 'products/orphan.webp', size: 200, uploaded: old },
    { key: 'products/brand-new.webp', size: 300, uploaded: new Date() }
  ];
  const deleted = [];
  const r2 = {
    async list() {
      return { objects: objects.filter((o) => !deleted.includes(o.key)), truncated: false };
    },
    async delete(key) {
      deleted.push(key);
    }
  };
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT storage_key FROM product_images')) {
      return { results: [{ storage_key: 'products/used.webp' }] };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db, STORE_MEDIA: r2 }
  });
  const response = await dispatch(
    makeRequest('/api/admin/media/cleanup', { method: 'POST', headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.removed, 1);
  assert.equal(data.kept, 2);
  assert.deepEqual(deleted, ['products/orphan.webp']);
});

test('the nightly job prunes chat history older than 30 days', async () => {
  const deletions = [];
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('DELETE FROM staff_messages WHERE created_at')) {
      deletions.push(args[0]);
      return {};
    }
    return undefined;
  });
  const { handlers, env } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  await handlers.scheduled({}, env, { waitUntil() {} });
  assert.deepEqual(deletions, ['-30 days']);
});

test('analytics ids are extracted from pasted snippets and published', async () => {
  const kv = createMockKV();
  const db = superAdminD1();
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const save = await dispatch(
    makeRequest('/api/admin/settings', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({
        ga4: "<script async src='https://www.googletagmanager.com/gtag/js?id=G-ABC123XYZ'></script>",
        metaPixel: "fbq('init', '123456789012345');",
        deployHook: 'https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/abc',
        venturesVideos: 'https://www.youtube.com/watch?v=abc123XYZ\nhttps://vimeo.com/123456789'
      })
    })
  );
  assert.equal(save.status, 200);
  assert.equal(await kv.get('config:analytics_ga4'), 'G-ABC123XYZ');
  assert.equal(await kv.get('config:analytics_meta_pixel'), '123456789012345');
  assert.equal(
    await kv.get('config:pages_deploy_hook'),
    'https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/abc'
  );

  const publicConfig = await dispatch(makeRequest('/api/site-config'));
  const data = await publicConfig.json();
  assert.equal(data.ga4, 'G-ABC123XYZ');
  assert.equal(data.metaPixel, '123456789012345');
  assert.equal(data.deployHook, undefined, 'the hook is never public');
  assert.deepEqual(data.venturesVideos, [
    'https://www.youtube.com/watch?v=abc123XYZ',
    'https://vimeo.com/123456789'
  ]);
});

test('a catalogue change fires the deploy hook once per minute', async () => {
  const calls = [];
  const fetchMock = async (url, init) => {
    calls.push({ url: String(url), method: init && init.method });
    return new Response('ok', { status: 200 });
  };
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM products WHERE id = ?')) return { id: 'soya' };
    return undefined;
  });
  const kv = createMockKV({
    'config:pages_deploy_hook':
      'https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/test'
  });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const update = () =>
    dispatch(
      makeRequest('/api/admin/products/soya', {
        method: 'PUT',
        headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
        body: jsonBody({ nameEn: 'Soy milk' })
      })
    );
  assert.equal((await update()).status, 200);
  assert.equal(calls.filter((c) => c.url.includes('deploy_hooks')).length, 1);
  assert.equal((await update()).status, 200);
  assert.equal(calls.filter((c) => c.url.includes('deploy_hooks')).length, 1, 'debounced');
});

test('a back-in-stock request is stored for the variant', async () => {
  let inserted = null;
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM product_variants WHERE id = ? AND status')) {
      return { id: args[0] };
    }
    if (s.startsWith('INSERT OR IGNORE INTO stock_notifications')) {
      inserted = args.slice();
      return {};
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/store/notify-me', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ variantId: 'soya-250', email: 'waiter@example.com' })
    })
  );
  assert.equal(response.status, 200);
  assert.ok(inserted);
  assert.equal(inserted[1], 'soya-250');
  assert.equal(inserted[2], 'waiter@example.com');
});

test('the nightly job emails back-in-stock waiters', async () => {
  const emails = [];
  const db = createMockD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT sn.id, sn.email')) {
      return {
        results: [
          {
            id: 'sn_1',
            email: 'waiter@example.com',
            variant_id: 'soya-250',
            name_ar: 'حليب الصويا – 250 مل',
            slug: 'soya-milk'
          }
        ]
      };
    }
    if (s.startsWith('UPDATE stock_notifications SET notified_at')) {
      return { meta: { changes: 1 } };
    }
    return undefined;
  });
  const fetchMock = async (url, init) => {
    if (String(url).includes('api.resend.com/emails')) {
      emails.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 });
    }
    throw new Error('unexpected fetch: ' + url);
  };
  const { handlers, env } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db, RESEND_KEY: 're_test' },
    fetchMock
  });
  await handlers.scheduled({}, env, { waitUntil() {} });
  const waiterMails = emails.filter((mail) =>
    (mail.to || []).some((to) => String(to).includes('waiter@example.com'))
  );
  assert.equal(waiterMails.length, 1);
});

test('the CSV import updates prices and stock with an adjustment trail', async () => {
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id, stock_item_id FROM product_variants')) {
      return args[0] === 'soya-250' ? { id: 'soya-250', stock_item_id: 'soya-250' } : null;
    }
    if (s.startsWith('UPDATE product_variants SET price_cents')) return {};
    if (s.startsWith('SELECT quantity FROM stock_items')) return { quantity: 5 };
    if (s.startsWith('UPDATE stock_items SET quantity = quantity +'))
      return { meta: { changes: 1 } };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const csv =
    'variant_id,price_myr,status,stock_quantity\nsoya-250,3.50,active,12\nunknown-1,1.00,active,1';
  const response = await dispatch(
    makeRequest('/api/admin/products/import', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ csv })
    })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.updated, 1);
  assert.equal(data.skipped, 1);
  const priceUpdate = db.calls.find((c) =>
    normalizeSql(c.sql).startsWith('UPDATE product_variants SET price_cents')
  );
  assert.equal(priceUpdate.args[0], 350);
  const adjustment = db.calls.find((c) =>
    normalizeSql(c.sql).includes('INSERT INTO stock_adjustments')
  );
  assert.equal(adjustment.args[2], 7, 'stocktake delta 12 - 5');
});

test('the CSV export lists every variant with its stock', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT pv.id AS variant_id')) {
      return {
        results: [
          {
            variant_id: 'soya-250',
            product_id: 'soya',
            name_ar: 'حليب',
            name_en: 'Soy',
            price_cents: 300,
            status: 'active',
            stock_item_id: 'soya-250',
            stripe_payment_link: 'https://buy.stripe.com/x',
            stock_quantity: 4,
            low_stock_threshold: 5
          }
        ]
      };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/products/export', { headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.ok(data.csv.startsWith('variant_id,'));
  assert.ok(data.csv.includes('"soya-250"'));
  assert.ok(data.csv.includes('"3.00"'));
});

test('a customer data export includes orders, reviews and leads', async () => {
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM orders WHERE lower(customer_email)')) {
      return { results: [{ id: 'ord_1', ref: 'NS-S-1', customer_email: args[0] }] };
    }
    if (s.startsWith('SELECT * FROM order_items WHERE order_id IN'))
      return { results: [{ id: 'item_1' }] };
    if (s.startsWith('SELECT * FROM returns')) return { results: [] };
    if (s.startsWith('SELECT * FROM order_events')) return { results: [] };
    if (s.startsWith('SELECT * FROM shipments')) return { results: [] };
    if (s.startsWith('SELECT id, product_id, rating'))
      return { results: [{ id: 'rev_1', rating: 5 }] };
    if (s.startsWith('SELECT variant_id, created_at FROM stock_notifications')) {
      return { results: [] };
    }
    if (s.startsWith('SELECT id, expires_at, used_at')) return { results: [] };
    return undefined;
  });
  const kv = createMockKV({
    'lead:l1': JSON.stringify({ name: 'A', email: 'buyer@example.com' })
  });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/customers/export?email=buyer@example.com', { headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.export.orders.length, 1);
  assert.equal(data.export.reviews[0].id, 'rev_1');
  assert.equal(data.export.leads.length, 1);
});

test('payment reconciliation compares Stripe transactions with D1 per day', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT substr(created_at, 1, 10) AS date')) {
      return { results: [{ date: '2026-12-23', orders: 1, paid: 1000, refunded: 0 }] };
    }
    return undefined;
  });
  const fetchMock = async (url) => {
    if (String(url).includes('balance_transactions')) {
      return new Response(
        JSON.stringify({
          has_more: false,
          data: [
            {
              id: 'txn_1',
              type: 'payment',
              amount: 1500,
              created: Math.floor(Date.parse('2026-12-23T10:00:00Z') / 1000)
            }
          ]
        }),
        { status: 200 }
      );
    }
    throw new Error('unexpected fetch: ' + url);
  };
  const kv = createMockKV({ 'config:stripe_key': 'sk_test_mock' });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const response = await dispatch(
    makeRequest('/api/admin/analytics/payouts?days=30', { headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  const row = data.rows.find((r) => r.date === '2026-12-23');
  assert.equal(row.stripePaid, 1500);
  assert.equal(row.localPaid, 1000);
  assert.equal(row.diffPaid, 500);
});

test('the admin orders list is searchable and paginated server-side', async () => {
  const kv = createMockKV({
    'order:NS-A': JSON.stringify({
      ref: 'NS-A',
      email: 'a@x.com',
      amount: 1000,
      at: '2026-12-01T10:00:00.000Z',
      packageId: 'malaysia-0:full'
    }),
    'order:NS-B': JSON.stringify({
      ref: 'NS-B',
      email: 'b@x.com',
      amount: 2000,
      at: '2026-12-02T10:00:00.000Z',
      packageId: 'soya-250:full'
    })
  });
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM product_variants')) return { results: [{ id: 'soya-250' }] };
    return undefined;
  });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/orders?q=ns-b&limit=1', { headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.total, 1);
  assert.equal(data.rows.length, 1);
  assert.equal(data.rows[0].order.ref, 'NS-B');
  // The full lists stay for older clients / exports.
  assert.equal(data.orders.length, 2);
});

test('the admin orders list pushes the business-unit scope into D1', async () => {
  const db = sessionD1({ role: 'staff', business: 'travel' }, (sql, _args, kind) => {
    const s = normalizeSql(sql);
    if (sql.includes('FROM admin_sessions s')) return undefined;
    if (s.startsWith('SELECT id FROM product_variants')) return { results: [] };
    if (kind === 'all') return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(makeRequest('/api/admin/orders', { headers: AUTH_HEADER }));
  assert.equal(response.status, 200);
  const ordersQuery = db.calls.find((c) =>
    normalizeSql(c.sql).startsWith('SELECT * FROM orders WHERE business = ?')
  );
  assert.ok(ordersQuery, 'orders query is scoped in SQL');
  assert.equal(ordersQuery.args[0], 'travel');
  const itemQuery = db.calls.find((c) =>
    normalizeSql(c.sql).startsWith('SELECT * FROM order_items WHERE order_id IN')
  );
  assert.ok(itemQuery, 'order items follow the scoped order ids');
  assert.equal(itemQuery.args[0], 'travel');
});

test('an SST rate adds a tax line to the store checkout', async () => {
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT pv.id, pv.product_id')) return STORE_VARIANTS[args[0]] || null;
    if (s.startsWith('UPDATE stock_items SET reserved = reserved +'))
      return { meta: { changes: 1 } };
    if (s.includes('FROM stock_reservations') && kind === 'all') return { results: [] };
    return undefined;
  });
  const capture = {};
  const { dispatch } = await setup({
    kv: createMockKV({ 'config:stripe_key': 'sk_test_mock', 'config:store_tax_rate': '6' }),
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock: stripeSessionMock(capture)
  });
  const response = await dispatch(
    makeRequest('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({ items: [{ variantId: 'soya-250', quantity: 1 }] })
    })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.total, 318);
  assert.equal(capture.form.get('line_items[1][price_data][unit_amount]'), '18');
  const orderInsert = db.calls.find((c) => normalizeSql(c.sql).startsWith('INSERT INTO orders'));
  assert.equal(orderInsert.args[4], 18);
  assert.equal(orderInsert.args[5], 318);
});

test('the risk check reports the Stripe Radar outcome', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT business, stripe_payment_intent FROM orders')) {
      return { business: 'ecommerce', stripe_payment_intent: 'pi_test_1' };
    }
    return undefined;
  });
  const fetchMock = async (url) => {
    if (String(url).includes('/v1/payment_intents/pi_test_1')) {
      return new Response(
        JSON.stringify({
          latest_charge: {
            paid: true,
            amount: 1200,
            currency: 'myr',
            outcome: {
              risk_level: 'normal',
              risk_score: 12,
              network_status: 'approved_by_network',
              seller_message: 'Payment complete.'
            }
          }
        }),
        { status: 200 }
      );
    }
    throw new Error('unexpected fetch: ' + url);
  };
  const kv = createMockKV({ 'config:stripe_key': 'sk_test_mock' });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const response = await dispatch(
    makeRequest('/api/admin/orders/NS-S-1/risk', { headers: AUTH_HEADER })
  );
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.riskLevel, 'normal');
  assert.equal(data.riskScore, 12);
});

test('a PDPA deletion anonymises the customer but keeps the order', async () => {
  let orderUpdate = null;
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM orders WHERE lower(customer_email)')) {
      return { results: [{ id: 'ord_1' }] };
    }
    if (s.startsWith('UPDATE orders SET customer_email')) {
      orderUpdate = args.slice();
      return {};
    }
    return undefined;
  });
  const kv = createMockKV({
    'order:NS-1': JSON.stringify({
      ref: 'NS-1',
      email: 'buyer@example.com',
      customerName: 'A',
      amount: 1000
    })
  });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/customers/anonymize', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ email: 'buyer@example.com', confirmEmail: 'buyer@example.com' })
    })
  );
  assert.equal(response.status, 200);
  assert.ok(orderUpdate, 'order row scrubbed');
  assert.equal(orderUpdate[0], '[deleted]');
  const mirrored = JSON.parse(await kv.get('order:NS-1'));
  assert.equal(mirrored.email, '[deleted]');
  assert.equal(mirrored.customerName, '[deleted]');
});

test('a ventures inquiry is routed to the ventures inbox', async () => {
  const emails = [];
  const fetchMock = async (url, init) => {
    if (String(url).includes('api.resend.com/emails')) {
      emails.push(JSON.parse(String(init.body)));
      return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 });
    }
    throw new Error('unexpected fetch: ' + url);
  };
  const { dispatch, kv } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, RESEND_KEY: 're_test' },
    fetchMock
  });
  const response = await dispatch(
    makeRequest('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({
        name: 'Investor',
        email: 'investor@example.com',
        notes: 'Want to open a restaurant',
        business: 'ventures'
      })
    })
  );
  assert.equal(response.status, 200);
  assert.ok(
    emails.some((mail) => (mail.to || []).includes('v.sales@northstars.my')),
    'ventures sales inbox received the lead'
  );
  const leads = await kv.list({ prefix: 'lead:' });
  const stored = JSON.parse(await kv.get(leads.keys[0].name));
  assert.equal(stored.business, 'ventures');
});

// ---- Security regressions (2026-12-23 audit round) ----

test('a webhook session cannot overwrite another session’s order under the same ref', async () => {
  const { dispatch, kv } = await setup();
  const original = {
    ref: 'NS-TAKEN-1',
    sessionId: 'cs_first',
    amount: 490000,
    currency: 'myr',
    packageId: 'malaysia-0:full',
    status: 'paid'
  };
  await kv.put('order:NS-TAKEN-1', JSON.stringify(original));

  const payload = jsonBody({
    id: 'evt_hijack_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_second',
        payment_status: 'paid',
        client_reference_id: 'NS-TAKEN-1',
        amount_total: 100,
        currency: 'myr'
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  const response = await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': signature }
    })
  );
  assert.equal(response.status, 200);

  // The original booking is untouched and the forged one got its own ref.
  const kept = JSON.parse(await kv.get('order:NS-TAKEN-1'));
  assert.equal(kept.sessionId, 'cs_first');
  assert.equal(kept.amount, 490000);
  assert.ok(await kv.get('session:cs_second'));
});

test('a non-MYR payment is flagged as a mismatch', async () => {
  const { dispatch, kv } = await setup();
  await kv.put('config:price_map', JSON.stringify({ packages: { 'malaysia-0': 4900 } }));
  const payload = jsonBody({
    id: 'evt_currency_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        object: 'checkout.session',
        id: 'cs_currency',
        payment_status: 'paid',
        client_reference_id: 'NS-CURRENCY',
        amount_total: 490000,
        currency: 'usd',
        metadata: { package_id: 'malaysia-0:full' }
      }
    }
  });
  const signature = await stripeSignature(payload, WEBHOOK_SECRET);
  await dispatch(
    makeRequest('/api/stripe-webhook', {
      method: 'POST',
      body: payload,
      headers: { 'Stripe-Signature': signature }
    })
  );
  const stored = JSON.parse(await kv.get('order:NS-CURRENCY'));
  assert.equal(stored.status, 'mismatch');
});

test('the per-variant quantity cap cannot be bypassed by repeating a line', async () => {
  const db = createMockD1((sql, args, kind) => {
    if (kind === 'all') return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/store/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({
        items: [
          { variantId: 'soya-250', quantity: 6 },
          { variantId: 'soya-250', quantity: 6 }
        ]
      })
    })
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'invalid_item' });
});

test('the buyer order payload hides staff notes', async () => {
  const order = {
    id: 'ord_1',
    ref: 'NS-BUYER-1',
    business: 'ecommerce',
    status: 'paid',
    payment_status: 'paid',
    currency: 'myr',
    customer_email: 'buyer@example.com',
    stripe_session_id: 'cs_buyer',
    notes: 'internal only'
  };
  const db = createMockD1((sql, _args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM orders WHERE stripe_session_id')) return order;
    if (kind === 'all') return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(makeRequest('/api/store/order/session/cs_buyer'));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.order.notes, undefined);
  assert.equal(data.order.refundId, undefined);
  assert.equal(data.order.ref, 'NS-BUYER-1');
});

test('a manager cannot create an account with a higher role than their own', async () => {
  const db = sessionD1({ role: 'admin', business: 'travel' }, (sql, _args, kind) => {
    if (sql.includes('FROM admin_sessions s')) return undefined;
    if (sql.includes('SELECT id, email, role, business FROM admin_users WHERE id = ?'))
      return undefined;
    if (sql.includes('SELECT id FROM admin_users WHERE email')) return null;
    if (kind === 'all') return { results: [{ permission: 'users.create', allowed: 1 }] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/users', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ email: 'new-admin@northstars.my', role: 'admin', business: 'travel' })
    })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'cannot_create_higher_role');
});

test('a delegated manager cannot change a peer admin’s role', async () => {
  const db = sessionD1({ role: 'admin', business: 'travel' }, (sql, _args, kind) => {
    if (sql.includes('FROM admin_sessions s')) return undefined;
    if (sql.includes('SELECT id, email, role, business FROM admin_users WHERE id = ?')) {
      return { id: 'peer_admin', email: 'peer@northstars.my', role: 'admin', business: 'travel' };
    }
    if (kind === 'all') return { results: [{ permission: 'users.role', allowed: 1 }] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/users/peer_admin/role', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ role: 'staff' })
    })
  );
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error, 'cannot_change_higher_role');
});

test('an order of another business unit is not readable by unit staff', async () => {
  const order = {
    id: 'ord_ec',
    ref: 'NS-EC-1',
    business: 'ecommerce',
    status: 'paid',
    payment_status: 'paid',
    total_cents: 900
  };
  const db = sessionD1({ role: 'staff', business: 'travel' }, (sql, _args, kind) => {
    if (sql.includes('FROM admin_sessions s')) return undefined;
    if (sql.startsWith('SELECT * FROM orders WHERE ref')) return order;
    if (kind === 'all') return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/orders/NS-EC-1', { headers: AUTH_HEADER })
  );
  assert.equal(response.status, 403);
});

test('the order status route refuses to mark an order refunded without Stripe', async () => {
  const db = sessionD1({ role: 'super_admin', business: 'group' });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/orders/NS-ANY/status', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ status: 'refunded' })
    })
  );
  assert.equal(response.status, 409);
  assert.equal((await response.json()).error, 'use_refund_endpoint');
});

test('dashboard stats require a reporting permission', async () => {
  const db = sessionD1({ role: 'staff', business: 'travel' }, (sql) => {
    if (sql.includes('FROM admin_sessions s')) return undefined;
    if (sql.includes('FROM user_permissions')) return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(makeRequest('/api/admin/stats', { headers: AUTH_HEADER }));
  // A staff account has reports.view by default, so the route answers.
  assert.equal(response.status, 200);
  const noReportDb = sessionD1({ role: 'staff', business: 'travel' }, (sql) => {
    if (sql.includes('FROM admin_sessions s')) return undefined;
    if (sql.includes('FROM user_permissions')) {
      return { results: [{ permission: 'reports.view', allowed: 0 }] };
    }
    return undefined;
  });
  const second = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: noReportDb }
  });
  const denied = await second.dispatch(makeRequest('/api/admin/stats', { headers: AUTH_HEADER }));
  assert.equal(denied.status, 403);
});

test('the heritage catalogue is seeded once as sellable products', async () => {
  const insertedProducts = [];
  const insertedImages = [];
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT OR IGNORE INTO products')) insertedProducts.push(args[0]);
    if (s.startsWith('INSERT OR IGNORE INTO product_images')) insertedImages.push(args[2]);
    return undefined;
  });
  const { dispatch, kv } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  await dispatch(makeRequest('/api/visitors'));

  assert.ok(insertedProducts.includes('h-abaya-open'), 'heritage products are seeded');
  assert.ok(insertedProducts.includes('h-gift-wedding'));
  assert.ok(
    insertedImages.includes('/ecommerce/heritage/prayer.webp'),
    'the product photos point at the public heritage images'
  );
  assert.equal(await kv.get('config:heritage_seeded'), 'on');

  // A second isolate with the same KV does not seed the heritage range again
  // (the demo catalogue has its own marker, so only `h-` ids are counted).
  insertedProducts.length = 0;
  const second = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    kv
  });
  await second.dispatch(makeRequest('/api/visitors'));
  assert.deepEqual(
    insertedProducts.filter((id) => String(id).startsWith('h-')),
    []
  );
});

test('analytics collect stores events, upserts the session and bumps legacy counters', async () => {
  const eventInserts = [];
  const sessionUpserts = [];
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT INTO analytics_events')) eventInserts.push(args);
    if (s.startsWith('INSERT INTO analytics_sessions')) sessionUpserts.push(args);
    return undefined;
  });
  const { dispatch, kv } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const payload = jsonBody({
    events: [
      {
        event: 'page_view',
        vid: 'visitor-1',
        sid: 'session-1',
        path: '/en/',
        title: 'Home',
        referrer: 'https://www.google.com/search?q=northstars',
        source: 'google',
        medium: 'organic',
        lang: 'en'
      },
      {
        event: 'generate_lead',
        vid: 'visitor-1',
        sid: 'session-1',
        path: '/en/',
        value: 250,
        currency: 'myr',
        item_id: 'malaysia-6'
      }
    ]
  });
  const response = await dispatch(
    makeRequest('/api/collect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36'
      },
      body: payload
    })
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).stored, 2);
  assert.equal(eventInserts.length, 2);
  assert.equal(sessionUpserts.length, 2);
  // Server-side geo/device enrichment + cleaned referrer host.
  assert.equal(eventInserts[0][11], 'MY');
  assert.equal(eventInserts[0][13], 'desktop');
  assert.equal(eventInserts[0][14], 'Chrome');
  assert.equal(eventInserts[0][5], 'https://www.google.com/search');
  assert.equal(eventInserts[1][18], 'MYR');
  // generate_lead marks the session as converted (args index 18 in session upsert).
  assert.equal(sessionUpserts[1][18], 1);
  const day = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  assert.equal(await kv.get('d:' + day + ':e:visit'), '1');
  assert.equal(await kv.get('d:' + day + ':e:quote_request'), '1');
});

test('analytics collect ignores bots and empty payloads', async () => {
  const eventInserts = [];
  const db = createMockD1((sql) => {
    if (normalizeSql(sql).startsWith('INSERT INTO analytics_events')) eventInserts.push(1);
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const bot = await dispatch(
    makeRequest('/api/collect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)'
      },
      body: jsonBody({ event: 'page_view', vid: 'v', sid: 's', path: '/' })
    })
  );
  assert.equal(bot.status, 200);
  assert.equal((await bot.json()).stored, 0);
  assert.equal(eventInserts.length, 0);

  const empty = await dispatch(
    makeRequest('/api/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: jsonBody({})
    })
  );
  assert.equal(empty.status, 400);
});

test('analytics overview requires reports.view and returns a complete shape', async () => {
  const db = superAdminD1((sql, args, kind) => {
    if (
      sql.includes('FROM analytics_sessions') &&
      sql.includes('COUNT(*) AS sessions') &&
      kind === 'first'
    ) {
      return {
        sessions: 10,
        users: 8,
        engagement_ms: 120000,
        conversions: 2,
        revenue: 350,
        bounces: 4,
        pageSessions: 10
      };
    }
    if (
      sql.includes('FROM analytics_events') &&
      sql.includes('COUNT(*) AS events') &&
      kind === 'first'
    ) {
      return { events: 60, pageviews: 40 };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/analytics/overview?days=7', { headers: AUTH_HEADER })
  );
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.days, 7);
  assert.equal(data.totals.sessions, 10);
  assert.equal(data.totals.pageviews, 40);
  assert.equal(data.totals.conversionRate, 20);
  assert.equal(data.series.length, 7);
  assert.ok(Array.isArray(data.topPages));
  assert.ok(Array.isArray(data.sources));
  assert.equal(data.hourly.length, 24);
  assert.ok(data.realtime && typeof data.realtime.active === 'number');

  const deniedDb = sessionD1({ role: 'staff', business: 'travel' }, (sql) => {
    if (sql.includes('FROM user_permissions')) {
      return { results: [{ permission: 'reports.view', allowed: 0 }] };
    }
    return undefined;
  });
  const denied = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: deniedDb }
  });
  const forbidden = await denied.dispatch(
    makeRequest('/api/admin/analytics/overview', { headers: AUTH_HEADER })
  );
  assert.equal(forbidden.status, 403);
});

test('purchase events are verified against the order book and counted once', async () => {
  const eventInserts = [];
  const sessionUpserts = [];
  let conversionInserts = 0;
  let clampSource = { total_cents: 25000, payment_status: 'paid' };
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT INTO analytics_events')) {
      eventInserts.push(args);
      return undefined;
    }
    if (s.startsWith('INSERT INTO analytics_sessions')) {
      sessionUpserts.push(args);
      return undefined;
    }
    if (s.startsWith('INSERT OR IGNORE INTO analytics_conversions')) {
      conversionInserts += 1;
      return { meta: { changes: conversionInserts === 1 ? 1 : 0 } };
    }
    if (s.includes('FROM orders WHERE ref = ?')) {
      return clampSource;
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const ua = {
    'Content-Type': 'application/json',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36'
  };
  const purchase = (value) =>
    jsonBody({
      events: [
        {
          event: 'purchase',
          vid: 'v1',
          sid: 's1',
          path: '/ecommerce/order/',
          transaction_id: 'NS-TEST-1',
          item_id: 'variant-1',
          value,
          currency: 'myr'
        }
      ]
    });

  // 1. Verified purchase, claimed value clamped to the server total (RM 250).
  const first = await dispatch(
    makeRequest('/api/collect', { method: 'POST', headers: ua, body: purchase(999999) })
  );
  assert.equal((await first.json()).stored, 1);
  assert.equal(eventInserts[0][17], 250); // value clamped to order total
  assert.equal(sessionUpserts[0][18], 1); // converted = 1
  assert.equal(sessionUpserts[0][19], 250); // session revenue

  // 2. Same (order, item) again in a new session – no revenue, no conversion.
  eventInserts.length = 0;
  sessionUpserts.length = 0;
  const second = await dispatch(
    makeRequest('/api/collect', { method: 'POST', headers: ua, body: purchase(250) })
  );
  assert.equal((await second.json()).stored, 1);
  assert.equal(eventInserts[0][17], null); // value stripped
  assert.equal(sessionUpserts[0][18], 0); // not re-converted
  assert.equal(sessionUpserts[0][19], 0); // no revenue re-attributed

  // 3. Unknown / unpaid order – client claims are never trusted.
  eventInserts.length = 0;
  sessionUpserts.length = 0;
  clampSource = null;
  const third = await dispatch(
    makeRequest('/api/collect', { method: 'POST', headers: ua, body: purchase(500) })
  );
  assert.equal((await third.json()).stored, 1);
  assert.equal(eventInserts[0][17], null);
  assert.equal(sessionUpserts[0][18], 0);
  assert.equal(sessionUpserts[0][19], 0);
});

test('oversized collect payloads are rejected before parsing', async () => {
  const { dispatch } = await setup({ bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET } });
  const response = await dispatch(
    makeRequest('/api/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': '131072' }
    })
  );
  assert.equal(response.status, 413);
});

// ---------- Social media queue (AI coordinator target API) ----------

test('social posts: create, list, publish now and cancel through the admin API', async () => {
  const posts = [];
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT INTO social_posts')) {
      posts.push({
        id: args[0],
        caption: args[1],
        url: args[2],
        media_url: args[3],
        platforms: args[4],
        scheduled_at: args[5],
        created_by: args[6]
      });
      return {};
    }
    if (s.startsWith('SELECT * FROM social_posts ORDER BY scheduled_at DESC')) {
      return { results: posts.map((p) => ({ ...p, status: 'pending' })) };
    }
    if (s.startsWith('SELECT * FROM social_posts WHERE id = ? AND status')) {
      const found = posts.find((p) => p.id === args[0]);
      return found ? { ...found, status: 'pending' } : null;
    }
    if (s.startsWith("UPDATE social_posts SET status = 'cancelled'")) {
      return { meta: { changes: 1 } };
    }
    return undefined;
  });

  const kv = createMockKV({
    'config:social_api_endpoint': 'https://publisher.example/api/post',
    'config:social_api_key': 'secret-key'
  });
  const fetchCalls = [];
  const fetchMock = async (url, init) => {
    fetchCalls.push({ url, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });

  const create = await dispatch(
    makeRequest('/api/admin/social/posts', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({
        caption: 'Hello social world',
        url: 'https://alyafie.my/',
        platforms: ['Instagram', 'facebook'],
        scheduledAt: '2026-12-27T09:00:00.000Z'
      })
    })
  );
  assert.equal(create.status, 200);
  const created = await create.json();
  assert.equal(created.ok, true);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].platforms, 'instagram,facebook');

  const list = await dispatch(makeRequest('/api/admin/social/posts', { headers: AUTH_HEADER }));
  assert.equal(list.status, 200);
  assert.equal((await list.json()).posts.length, 1);

  const published = await dispatch(
    makeRequest('/api/admin/social/posts/' + created.id + '/publish', {
      method: 'POST',
      headers: AUTH_HEADER
    })
  );
  assert.equal(published.status, 200);
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].body.post, 'Hello social world https://alyafie.my/');
  assert.deepEqual(fetchCalls[0].body.platforms, ['instagram', 'facebook']);

  const cancelled = await dispatch(
    makeRequest('/api/admin/social/posts/' + created.id, {
      method: 'DELETE',
      headers: AUTH_HEADER
    })
  );
  assert.equal(cancelled.status, 200);
});

test('social posts: a post without valid platforms is rejected', async () => {
  const db = superAdminD1();
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const response = await dispatch(
    makeRequest('/api/admin/social/posts', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ caption: 'No platforms', platforms: ['myspace'] })
    })
  );
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'no_platforms');
});

test('social posts: Ayrshare endpoint maps X to twitter and accepts the expanded platforms', async () => {
  const posts = [];
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT INTO social_posts')) {
      posts.push({
        id: args[0],
        caption: args[1],
        url: args[2],
        media_url: args[3],
        platforms: args[4],
        scheduled_at: args[5],
        created_by: args[6]
      });
      return {};
    }
    if (s.startsWith('SELECT * FROM social_posts WHERE id = ? AND status')) {
      const found = posts.find((p) => p.id === args[0]);
      return found ? { ...found, status: 'pending' } : null;
    }
    return undefined;
  });
  const kv = createMockKV({
    'config:social_api_endpoint': 'https://api.ayrshare.com/api/post',
    'config:social_api_key': 'ayr-key'
  });
  const calls = [];
  const fetchMock = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ status: 'success' }), { status: 200 });
  };
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });

  const create = await dispatch(
    makeRequest('/api/admin/social/posts', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ caption: 'Hello WeChat', platforms: ['x', 'wechat', 'threads'] })
    })
  );
  assert.equal(create.status, 200);
  const created = await create.json();

  const publish = await dispatch(
    makeRequest('/api/admin/social/posts/' + created.id + '/publish', {
      method: 'POST',
      headers: AUTH_HEADER
    })
  );
  assert.equal(publish.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.post, 'Hello WeChat');
  assert.deepEqual(calls[0].body.platforms, ['twitter', 'wechat', 'threads']);
});

test('social posts: publish reports social_not_configured when the publisher key is missing', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM social_posts WHERE id = ? AND status')) {
      return {
        id: 'p9',
        caption: 'Hello',
        platforms: 'facebook',
        status: 'pending',
        scheduled_at: '2026-12-27 09:00:00'
      };
    }
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/admin/social/posts/p9/publish', { method: 'POST', headers: AUTH_HEADER })
  );
  assert.equal(res.status, 502);
  assert.equal((await res.json()).reason, 'social_not_configured');
});

test('social posts: a failing publisher marks the post failed', async () => {
  let updateArgs = null;
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT * FROM social_posts WHERE id = ? AND status')) {
      return {
        id: 'p10',
        caption: 'Hello',
        platforms: 'facebook',
        status: 'pending',
        scheduled_at: '2026-12-27 09:00:00'
      };
    }
    if (s.startsWith('UPDATE social_posts SET status = ?')) {
      updateArgs = args;
      return {};
    }
    return undefined;
  });
  const kv = createMockKV({
    'config:social_api_endpoint': 'https://publisher.example/api/post',
    'config:social_api_key': 'k'
  });
  const fetchMock = async () =>
    new Response(JSON.stringify({ error: 'bad gateway' }), { status: 500 });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db },
    fetchMock
  });
  const res = await dispatch(
    makeRequest('/api/admin/social/posts/p10/publish', { method: 'POST', headers: AUTH_HEADER })
  );
  assert.equal(res.status, 502);
  assert.equal(updateArgs && updateArgs[0], 'failed');
});

test('social settings: PUT filters the allowed platforms and GET reports configured state', async () => {
  const db = superAdminD1();
  const kv = createMockKV();
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const put = await dispatch(
    makeRequest('/api/admin/settings', {
      method: 'PUT',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({
        socialApiEndpoint: 'https://api.ayrshare.com/api/post',
        socialApiKey: 'key-123',
        socialPlatforms: 'facebook, WeChat, myspace, tiktok'
      })
    })
  );
  assert.equal(put.status, 200);
  assert.equal(kv.store.get('config:social_platforms'), 'facebook,wechat,tiktok');
  assert.equal(kv.store.get('config:social_api_endpoint'), 'https://api.ayrshare.com/api/post');
  assert.equal(kv.store.get('config:social_api_key'), 'key-123');

  const get = await dispatch(makeRequest('/api/admin/settings', { headers: AUTH_HEADER }));
  const data = await get.json();
  assert.equal(data.socialApiConfigured, true);
  assert.equal(data.socialPlatforms, 'facebook,wechat,tiktok');
  assert.equal(data.socialApiEndpoint, 'https://api.ayrshare.com/api/post');
});

test('social posts: configured allowed platforms restrict what can be queued', async () => {
  const posts = [];
  const db = superAdminD1((sql, args) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT INTO social_posts')) {
      posts.push({ id: args[0], platforms: args[4] });
      return {};
    }
    return undefined;
  });
  const kv = createMockKV({ 'config:social_platforms': 'facebook' });
  const { dispatch } = await setup({
    kv,
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const allowed = await dispatch(
    makeRequest('/api/admin/social/posts', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ caption: 'Filtered', platforms: ['facebook', 'tiktok'] })
    })
  );
  assert.equal(allowed.status, 200);
  assert.equal(posts[0].platforms, 'facebook');

  const blocked = await dispatch(
    makeRequest('/api/admin/social/posts', {
      method: 'POST',
      headers: { ...AUTH_HEADER, 'Content-Type': 'application/json' },
      body: jsonBody({ caption: 'Blocked', platforms: ['tiktok'] })
    })
  );
  assert.equal(blocked.status, 400);
  assert.equal((await blocked.json()).error, 'no_platforms');
});

// ---------- Hardening regression tests ----------

test('JSON responses carry baseline security headers and CORS varies on Origin', async () => {
  const { dispatch } = await setup();
  const res = await dispatch(
    makeRequest('/api/stats', { headers: { Origin: 'https://alyafie.my' } })
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(res.headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
  assert.equal(res.headers.get('Vary'), 'Origin');
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://alyafie.my');
  assert.equal(res.headers.get('Access-Control-Allow-Credentials'), 'true');
});

test('admin session cookie authenticates without an Authorization header', async () => {
  const db = superAdminD1();
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/admin/auth/me', {
      headers: { Cookie: 'ns_admin_session=cookie-session-token' }
    })
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.user.email, 'boss@northstars.my');
  // The token must come from the cookie, hashed like a Bearer token.
  const sessionQuery = db.calls.find((c) => c.sql.includes('FROM admin_sessions s'));
  assert.ok(sessionQuery);
  assert.equal(
    sessionQuery.args[0],
    createHash('sha256').update('cookie-session-token').digest('hex')
  );
});

test('admin logout clears the session cookie', async () => {
  const db = superAdminD1((sql) => {
    if (sql.includes('SELECT user_id FROM admin_sessions')) return { user_id: 'admin_test' };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/admin/auth/logout', {
      method: 'POST',
      headers: { Cookie: 'ns_admin_session=cookie-session-token', Origin: 'https://alyafie.my' }
    })
  );
  assert.equal(res.status, 200);
  const cookie = res.headers.get('Set-Cookie') || '';
  assert.match(cookie, /^ns_admin_session=;.*HttpOnly.*Secure.*SameSite=Strict.*Max-Age=0/);
});

test('oversized request bodies are rejected with 413 before parsing', async () => {
  const { dispatch } = await setup();
  const res = await dispatch(
    makeRequest('/api/lead', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://alyafie.my',
        'Content-Length': String(1024 * 1024 + 1)
      },
      body: '{}'
    })
  );
  assert.equal(res.status, 413);
  assert.equal((await res.json()).error, 'payload_too_large');
});

test('customer auth routes are covered by per-IP rate limits', async () => {
  const future = new Date(Date.now() + 120000).toISOString();
  const db = createMockD1((sql, args) => {
    const s = normalizeSql(sql);
    if (
      s.startsWith('SELECT quantity, expires_at FROM rate_limits') &&
      String(args[0] || '').startsWith('rl:')
    ) {
      return { quantity: 999, expires_at: future };
    }
    if (s.startsWith('SELECT id FROM users')) return null;
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  for (const [path, body] of [
    ['/api/auth/register', { email: 'a@example.com', password: 'password123' }],
    ['/api/auth/login', { email: 'a@example.com', password: 'password123' }],
    ['/api/auth/forgot-password', { email: 'a@example.com' }]
  ]) {
    const res = await dispatch(
      makeRequest(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://alyafie.my' },
        body: jsonBody(body)
      })
    );
    assert.equal(res.status, 429, path + ' should be rate limited');
    assert.equal((await res.json()).error, 'rate_limited');
  }
});

test('customer passwords are length-capped to bound PBKDF2 work', async () => {
  const db = createMockD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('SELECT id FROM users')) return null;
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://alyafie.my' },
      body: jsonBody({ email: 'new@example.com', password: 'x'.repeat(201) })
    })
  );
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'password_too_long');
});

test('travel reviews: public read validates the entity params', async () => {
  const db = createMockD1();
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(makeRequest('/api/reviews?entity_type=invalid&entity_id=x'));
  assert.equal(res.status, 400);
});

test('travel reviews: valid submissions are stored as pending', async () => {
  const db = createMockD1((sql, args, kind) => {
    const s = normalizeSql(sql);
    if (s.startsWith('INSERT INTO travel_reviews')) return {};
    if (kind === 'all') return { results: [] };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://alyafie.my' },
      body: jsonBody({
        entity_type: 'hotel',
        entity_id: 'impiana-klcc',
        name: 'أحمد',
        rating: 5,
        comment: 'فندق ممتاز وقريب من البرجين',
        locale: 'ar'
      })
    })
  );
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  const insert = db.calls.find((c) => c.sql.includes('INSERT INTO travel_reviews'));
  assert.ok(insert, 'review should be inserted');
  assert.equal(insert.args[1], 'hotel');
  assert.equal(insert.args[2], 'impiana-klcc');
  assert.equal(insert.args[4], 5);
});

test('travel reviews: invalid rating or entity is rejected', async () => {
  const db = createMockD1((sql, args, kind) => (kind === 'all' ? { results: [] } : undefined));
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://alyafie.my' },
      body: jsonBody({
        entity_type: 'hotel',
        entity_id: 'impiana-klcc',
        name: 'Test',
        rating: 9,
        comment: 'bad rating'
      })
    })
  );
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'invalid_review');
});

test('travel reviews: admin moderation updates the status', async () => {
  const db = superAdminD1((sql) => {
    const s = normalizeSql(sql);
    if (s.startsWith('UPDATE travel_reviews')) return { meta: { changes: 1 } };
    return undefined;
  });
  const { dispatch } = await setup({
    bindings: { STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET, ADMIN_DB: db }
  });
  const res = await dispatch(
    makeRequest('/api/admin/travel-reviews/rev_1', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://alyafie.my',
        Authorization: 'Bearer test-session-token'
      },
      body: jsonBody({ status: 'approved' })
    })
  );
  assert.equal(res.status, 200);
  assert.match(
    db.calls.find((c) => c.sql.includes('UPDATE travel_reviews'))?.sql || '',
    /status = \?/
  );
});
