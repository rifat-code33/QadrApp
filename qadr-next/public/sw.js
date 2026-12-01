const SHELL_CACHE = 'salah-qada-offline-v2';
const RUNTIME_CACHE = 'salah-qada-runtime-v1';
const APP_SHELL_URLS = ['/', '/manifest.json', '/images/app-logo.jpg'];

function getStaticAssetUrls(html) {
  const urls = new Set();
  const pattern = /(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/g;
  for (const match of html.matchAll(pattern)) {
    try {
      const url = new URL(match[1], self.location.origin);
      if (url.origin === self.location.origin) {
        urls.add(`${url.pathname}${url.search}`);
      }
    } catch {
      continue;
    }
  }
  return [...urls];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      const shellResponse = await fetch('/');
      if (!shellResponse.ok) {
        throw new Error('Unable to fetch the app shell.');
      }
      await cache.put('/', shellResponse.clone());
      await cache.addAll(APP_SHELL_URLS.slice(1));
      const assets = getStaticAssetUrls(await shellResponse.text());
      await cache.addAll(assets);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(SHELL_CACHE);
            await cache.put('/', response.clone());
          }
          return response;
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          return (
            (await cache.match(request)) ||
            (await cache.match('/')) ||
            Response.error()
          );
        }
      })()
    );
    return;
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(RUNTIME_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      })()
    );
  }
});
