// Alyafie Group staff app service worker.
// Registered ONLY from the admin layout with scope "/admin/" – the public
// website never registers a service worker.
// API responses are never cached: chat polling and admin actions must be fresh.
const CACHE = 'northstars-staff-v1';
const MAX_ENTRIES = 60;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Never touch API traffic (auth tokens, chat messages, orders...).
  if (url.pathname.startsWith('/api/')) return;

  // Network-first for pages so staff always sees the latest build.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || Response.error()))
    );
    return;
  }

  // Cache-first for static assets, refreshed in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(async (cache) => {
              await cache.put(request, copy);
              const keys = await cache.keys();
              if (keys.length > MAX_ENTRIES) await cache.delete(keys[0]);
            });
          }
          return response;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    })
  );
});
