const SHELL_CACHE = 'salah-qada-offline-v3';
const RUNTIME_CACHE = 'salah-qada-runtime-v2';
const INSTALL_CACHE = 'salah-qada-offline-install-v3';
const PACKAGE_ASSET_CACHE = 'salah-qada-full-pkg-v1';
const APP_SHELL_URLS = [
  '/',
  '/manifest.json',
  '/images/app-logo.jpg',
  '/images/app-logo-splash.webp',
  '/images/salah-image-fallback.svg',
];
const ACTIVE_CACHE_VERSIONS = {
  offline: 3,
  runtime: 2,
  'offline-install': 3,
};
const OWNED_VERSIONED_CACHE =
  /^salah-qada-(offline-install|offline|runtime)-v(\d+)$/;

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

function isValidImageResponse(response) {
  return Boolean(
    response?.ok &&
      response.headers.get('content-type')?.toLowerCase().startsWith('image/')
  );
}

async function fetchFreshIntoCache(cache, url) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Unable to cache app asset: ${url}`);
  }
  if (
    new URL(url, self.location.origin).pathname.startsWith('/images/') &&
    !isValidImageResponse(response)
  ) {
    throw new Error(`An invalid image response was returned for ${url}`);
  }
  await cache.put(url, response);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      await caches.delete(INSTALL_CACHE);
      const cache = await caches.open(INSTALL_CACHE);
      try {
        const shellResponse = await fetch('/', { cache: 'no-store' });
        if (!shellResponse.ok) {
          throw new Error('Unable to fetch the app shell.');
        }
        await cache.put('/', shellResponse.clone());
        const assets = [
          ...new Set([
            ...APP_SHELL_URLS.slice(1),
            ...getStaticAssetUrls(await shellResponse.text()),
          ]),
        ];
        for (const asset of assets) {
          await fetchFreshIntoCache(cache, asset);
        }
        await self.skipWaiting();
      } catch (error) {
        try {
          await caches.delete(INSTALL_CACHE);
        } catch (cleanupError) {
          console.warn('Could not remove incomplete install cache:', cleanupError);
        }
        throw error;
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const installCache = await caches.open(INSTALL_CACHE);
        const requests = await installCache.keys();
        const shellCache = await caches.open(SHELL_CACHE);
        const shellRequest = requests.find(
          (request) => new URL(request.url).pathname === '/'
        );
        for (const request of requests) {
          if (request === shellRequest) continue;
          const response = await installCache.match(request);
          if (response) await shellCache.put(request, response);
        }
        if (shellRequest) {
          const response = await installCache.match(shellRequest);
          if (response) await shellCache.put(shellRequest, response);
        }
        await caches.delete(INSTALL_CACHE);
      } catch (error) {
        console.warn('Could not fully promote the new app shell:', error);
      }
      try {
        const cacheNames = await caches.keys();
        await Promise.all(
          cacheNames.map(async (cacheName) => {
            const match = OWNED_VERSIONED_CACHE.exec(cacheName);
            if (!match) return;
            const activeVersion = ACTIVE_CACHE_VERSIONS[match[1]];
            if (Number(match[2]) >= activeVersion) return;
            try {
              await caches.delete(cacheName);
            } catch (error) {
              console.warn('Could not remove outdated app cache:', cacheName, error);
            }
          })
        );
      } catch (error) {
        console.warn('Could not enumerate outdated app caches:', error);
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.headers.get('x-qadr-cache-refresh') === '1') {
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          try {
            const cache = await caches.open(SHELL_CACHE);
            return (
              (await cache.match(request)) ||
              (await cache.match('/')) ||
              Response.error()
            );
          } catch (error) {
            console.error('Offline app shell is unavailable:', error);
            return Response.error();
          }
        }
      })()
    );
    return;
  }

  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      (async () => {
        const shellCache = await caches.open(SHELL_CACHE);
        const runtimeCache = await caches.open(RUNTIME_CACHE);
        const cached =
          (await shellCache.match(request)) ||
          (await runtimeCache.match(request)) ||
          (await caches.match(request));
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(RUNTIME_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      })()
    );
    return;
  }

  if (
    url.pathname.startsWith('/images/') ||
    url.pathname === '/manifest.json'
  ) {
    event.respondWith(
      (async () => {
        try {
          const packageCache = await caches.open(PACKAGE_ASSET_CACHE);
          const shellCache = await caches.open(SHELL_CACHE);
          const runtimeCache = await caches.open(RUNTIME_CACHE);
          const cachedResponses =
            url.pathname === '/manifest.json'
              ? [
                  await shellCache.match(request),
                  await runtimeCache.match(request),
                ]
              : [
                  await packageCache.match(request),
                  await shellCache.match(request),
                  await runtimeCache.match(request),
                ];
          for (const cached of cachedResponses) {
            if (!cached) continue;
            if (
              !url.pathname.startsWith('/images/') ||
              isValidImageResponse(cached)
            ) {
              return cached;
            }
          }

          const response = await fetch(request);
          if (
            response.ok &&
            (!url.pathname.startsWith('/images/') ||
              isValidImageResponse(response))
          ) {
            await runtimeCache.put(request, response.clone());
          }
          return response;
        } catch (error) {
          console.warn('Offline resource is unavailable:', url.pathname, error);
          return Response.error();
        }
      })()
    );
  }
});
