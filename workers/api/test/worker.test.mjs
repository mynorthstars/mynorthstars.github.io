// Baseline behaviour tests for the API Worker (Phase 1).
// These tests run the real Worker source with mocked Cloudflare bindings,
// so they protect the existing API contract before any refactoring.
import test from 'node:test';
import assert from 'node:assert/strict';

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
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://northstars.my');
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
    if (sql.includes('SELECT id, email, role FROM admin_users WHERE id = ?')) {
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
    if (sql.includes('SELECT id, email, role FROM admin_users WHERE id = ?')) {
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
    if (sql.includes('SELECT id, email, role FROM admin_users WHERE id = ?')) {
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
    if (sql.includes('SELECT id, email, role FROM admin_users WHERE id = ?')) {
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
