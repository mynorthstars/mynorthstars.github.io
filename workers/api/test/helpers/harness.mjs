// Test harness for the API Worker.
//
// The Worker is deployed in the classic service-worker format
// (`addEventListener('fetch', …)`), so there is no module to import.
// This harness runs its real source in a VM context with mocked
// Cloudflare bindings (KV, secrets, fetch) – no network, no wrangler.
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const WORKER_SOURCE = new URL('../../src/worker.mjs', import.meta.url);
const SEED_SOURCE = new URL('../../src/heritageSeed.mjs', import.meta.url);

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
  // The Worker is an ES module (`export default { fetch, scheduled }`), but a VM
  // context runs plain scripts – swap the export for a global and read it back.
  // The heritage seed is a separate ES module: it is evaluated first and the
  // worker's import line is dropped (wrangler bundles it normally).
  const source = (await readFile(WORKER_SOURCE, 'utf8'))
    .replace(/^import \{ HERITAGE_SEED \} from '\.\/heritageSeed\.mjs';\s*$/m, '')
    .replace(/^export default/m, 'var __workerModule =');
  const seedSource = (await readFile(SEED_SOURCE, 'utf8')).replace(
    /^export const HERITAGE_SEED =/m,
    'var HERITAGE_SEED ='
  );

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
    ...bindings
  };
  sandbox.globalThis = sandbox;

  const context = vm.createContext(sandbox);
  vm.runInContext(seedSource, context, { filename: 'heritageSeed.mjs' });
  vm.runInContext(source, context, { filename: 'worker.mjs' });

  const workerModule = context.__workerModule;
  const handlers = {};
  if (workerModule?.fetch) handlers.fetch = workerModule.fetch;
  if (workerModule?.scheduled) handlers.scheduled = workerModule.scheduled;

  const env = { ORDERS: kv, ...bindings };

  async function dispatch(request) {
    return handlers.fetch(request, env, {
      waitUntil() {},
      passThroughOnException() {}
    });
  }

  return { handlers, dispatch, kv, env, context };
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
    },
    async formData() {
      return init.formData || new FormData();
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
