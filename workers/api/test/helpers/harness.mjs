// Test harness for the API Worker.
//
// The Worker is deployed in the classic service-worker format
// (`addEventListener('fetch', …)`), so there is no module to import.
// This harness runs its real source in a VM context with mocked
// Cloudflare bindings (KV, secrets, fetch) – no network, no wrangler.
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const WORKER_SOURCE = new URL('../../src/worker.mjs', import.meta.url);

export function createMockKV(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    store,
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async put(key, value) {
      store.set(key, String(value));
    },
    async delete(key) {
      store.delete(key);
    },
    async list({ prefix = '' } = {}) {
      return {
        keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })),
        list_complete: true
      };
    }
  };
}

export async function loadWorker({ kv = createMockKV(), bindings = {}, fetchMock } = {}) {
  const source = await readFile(WORKER_SOURCE, 'utf8');
  const handlers = {};

  const sandbox = {
    console,
    URL,
    URLSearchParams,
    Response,
    Headers,
    TextEncoder,
    TextDecoder,
    crypto: globalThis.crypto,
    ORDERS: kv,
    fetch:
      fetchMock ||
      (async () => {
        throw new Error('unexpected fetch call');
      }),
    addEventListener(type, handler) {
      handlers[type] = handler;
    },
    ...bindings
  };
  sandbox.globalThis = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(source, context, { filename: 'worker.mjs' });

  async function dispatch(request) {
    let result;
    const event = {
      request,
      respondWith(promise) {
        result = promise;
      },
      waitUntil(promise) {
        result = promise;
      }
    };
    handlers.fetch(event);
    return result;
  }

  return { handlers, dispatch, kv, context };
}

export function makeRequest(path, init = {}, cf = { country: 'MY' }) {
  const body = init.body;
  return {
    url: 'https://northstars.my' + path,
    method: (init.method || 'GET').toUpperCase(),
    headers: new Headers(init.headers || {}),
    cf,
    async text() {
      return typeof body === 'string' ? body : '';
    },
    async json() {
      return JSON.parse(typeof body === 'string' ? body : '{}');
    }
  };
}

export async function stripeSignature(payload, secret, timestamp = Math.floor(Date.now() / 1000)) {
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
  return `t=${timestamp},v1=${hex}`;
}
