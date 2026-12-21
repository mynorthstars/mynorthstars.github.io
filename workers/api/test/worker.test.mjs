// Baseline behaviour tests for the API Worker (Phase 1).
// These tests run the real Worker source with mocked Cloudflare bindings,
// so they protect the existing API contract before any refactoring.
import test from 'node:test';
import assert from 'node:assert/strict';

import { loadWorker, createMockKV, makeRequest, stripeSignature } from './helpers/harness.mjs';

const ADMIN_TOKEN = 'test-admin-token';
const WEBHOOK_SECRET = 'whsec_test_secret';

function setup(overrides = {}) {
  return loadWorker({
    bindings: { ADMIN_TOKEN, STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET },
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
      ADMIN_TOKEN,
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

test('admin orders endpoint requires the admin token', async () => {
  const kv = createMockKV({
    'order:NS-1': jsonBody({
      ref: 'NS-1',
      sessionId: 'cs_1',
      amount: 490000,
      currency: 'myr',
      email: 'a@b.co',
      at: '2026-01-01T00:00:00.000Z'
    }),
    'lead:1': jsonBody({ name: 'L', phone: '1', email: 'l@b.co', at: '2026-01-02T00:00:00.000Z' })
  });
  const { dispatch } = await setup({ kv });

  const unauthorized = await dispatch(makeRequest('/api/admin/orders'));
  assert.equal(unauthorized.status, 401);

  const authorized = await dispatch(makeRequest('/api/admin/orders?token=' + ADMIN_TOKEN));
  assert.equal(authorized.status, 200);
  const data = await authorized.json();
  assert.equal(data.counts.orders, 1);
  assert.equal(data.counts.leads, 1);
  assert.equal(data.orders[0].ref, 'NS-1');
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
    currency: 'myr'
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

test('unknown routes return 404', async () => {
  const { dispatch } = await setup();
  const response = await dispatch(makeRequest('/api/does-not-exist'));
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'not found' });
});

test('the scheduled report handler stores a daily report', async () => {
  const { handlers, kv } = await setup();
  let pending;
  handlers.scheduled({
    waitUntil(promise) {
      pending = promise;
    }
  });
  await pending;

  const reports = await kv.list({ prefix: 'report:' });
  assert.equal(reports.keys.length, 1);
  const report = JSON.parse(await kv.get(reports.keys[0].name));
  assert.ok(report.date);
  assert.ok(report.funnel);
  assert.equal(report.sent, false);
});
