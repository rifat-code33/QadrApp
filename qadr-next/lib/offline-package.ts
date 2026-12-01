import { QURAN_CACHE_PREFIX } from './constants';
import type { OfflineProgressStats } from './types';
import { safeLocalStorageSet } from './utils';

export const OFFLINE_SHELL_CACHE_NAME = 'salah-qada-offline-v2';

function getNextStaticAssetUrls(html: string): string[] {
  const urls = new Set<string>();
  const attributePattern = /(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/g;
  for (const match of html.matchAll(attributePattern)) {
    try {
      const url = new URL(match[1], window.location.origin);
      if (url.origin === window.location.origin) {
        urls.add(`${url.pathname}${url.search}`);
      }
    } catch {
      // Ignore malformed asset references in the cached shell.
    }
  }
  return [...urls];
}

class OfflinePackageEngineClass {
  readonly DB_NAME = 'salah_qada_offline_db';
  readonly DB_VERSION = 1;
  readonly STORE_NAME = 'quran_bundles';
  readonly ASSET_CACHE_BUCKET = 'salah-qada-full-pkg-v1';
  readonly META_FLAG_KEY = 'salah_qada_full_pkg_meta_v1';

  dbPromise: Promise<IDBDatabase | null> | null = null;
  cachedKeySet = new Set<string>();
  cachedAssetsCount = 0;
  expectedAssetsCount = 1;
  isRunning = false;
  isPaused = false;
  lastError = '';

  readonly APP_ASSET_URLS = [
    '/',
    '/manifest.json',
    '/sw.js',
    '/images/app-logo.jpg',
    '/images/male-takbir.jpg',
    '/images/male-qiyam.jpg',
    '/images/male-ruku.jpg',
    '/images/male-sajdah.jpg',
    '/images/male-tashahhud.jpg',
    '/images/female-takbir.jpg',
    '/images/female-qiyam.jpg',
    '/images/female-ruku.jpg',
    '/images/female-sajdah.jpg',
    '/images/female-tashahhud.jpg',
  ];

  isBrowserSafe(): boolean {
    return typeof window !== 'undefined' && typeof document !== 'undefined';
  }

  openDB(): Promise<IDBDatabase | null> {
    if (!this.isBrowserSafe() || typeof indexedDB === 'undefined') {
      return Promise.resolve(null);
    }
    if (this.dbPromise) return this.dbPromise;

    const openingPromise = new Promise<IDBDatabase | null>((resolve) => {
      let settled = false;
      const resolveOnce = (db: IDBDatabase | null) => {
        if (settled) {
          db?.close();
          return;
        }
        settled = true;
        resolve(db);
      };
      try {
        const req = indexedDB.open(this.DB_NAME, this.DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(this.STORE_NAME)) {
            db.createObjectStore(this.STORE_NAME);
          }
        };
        req.onsuccess = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          db.onversionchange = () => {
            db.close();
            this.dbPromise = null;
          };
          resolveOnce(db);
        };
        req.onerror = () => resolveOnce(null);
        req.onblocked = () => resolveOnce(null);
      } catch {
        resolveOnce(null);
      }
    });
    this.dbPromise = openingPromise;
    void openingPromise.then((db) => {
      if (!db && this.dbPromise === openingPromise) this.dbPromise = null;
    });
    return openingPromise;
  }

  async putQuranRecord<T>(key: string, value: T): Promise<boolean> {
    const db = await this.openDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.STORE_NAME, 'readwrite');
        tx.objectStore(this.STORE_NAME).put(value, key);
        tx.oncomplete = () => {
          this.cachedKeySet.add(key);
          resolve(true);
        };
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async getQuranRecord<T>(key: string): Promise<T | null> {
    const db = await this.openDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.STORE_NAME, 'readonly');
        const req = tx.objectStore(this.STORE_NAME).get(key);
        req.onsuccess = () =>
          resolve(req.result === undefined ? null : (req.result as T));
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async syncIndexFromStorage(): Promise<void> {
    if (!this.isBrowserSafe()) return;
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(QURAN_CACHE_PREFIX)) {
          this.cachedKeySet.add(k.slice(QURAN_CACHE_PREFIX.length));
        }
      }
    } catch {
      // Ignore storage access errors
    }

    const db = await this.openDB();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(this.STORE_NAME, 'readonly');
          const req = tx.objectStore(this.STORE_NAME).getAllKeys();
          req.onsuccess = () => {
            (req.result || []).forEach((k) => this.cachedKeySet.add(String(k)));
            resolve();
          };
          req.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(this.ASSET_CACHE_BUCKET);
        const shell = await cache.match('/');
        const cachedStaticAssets = shell
          ? getNextStaticAssetUrls(await shell.clone().text())
          : [];
        const pageHtml = document.documentElement?.outerHTML || '';
        const pageStaticAssets = getNextStaticAssetUrls(pageHtml);
        const hasCurrentPageAssets = pageStaticAssets.length > 0;
        const staticAssets = hasCurrentPageAssets
          ? pageStaticAssets
          : cachedStaticAssets;
        const shellMatchesPage =
          !hasCurrentPageAssets ||
          pageStaticAssets.every((url) => cachedStaticAssets.includes(url));
        const requiredAssets = [
          ...new Set([...this.APP_ASSET_URLS, ...staticAssets]),
        ];
        this.expectedAssetsCount = requiredAssets.length;
        const cachedAssets = await Promise.all(
          requiredAssets.map((url) =>
            url === '/' && !shellMatchesPage ? Promise.resolve(undefined) : cache.match(url)
          )
        );
        this.cachedAssetsCount = cachedAssets.filter(Boolean).length;
      } catch {
        this.expectedAssetsCount = this.APP_ASSET_URLS.length;
        this.cachedAssetsCount = 0;
      }
    } else {
      this.expectedAssetsCount = this.APP_ASSET_URLS.length;
      this.cachedAssetsCount = 0;
    }
  }

  hasKey(key: string): boolean {
    return this.cachedKeySet.has(key);
  }

  getProgressStats(): OfflineProgressStats {
    const totalAssets = Math.max(1, this.expectedAssetsCount);
    const doneAssets = Math.min(totalAssets, this.cachedAssetsCount);

    let doneQuran = 0;
    if (this.cachedKeySet.has('surah_meta_list')) doneQuran += 1;
    for (let p = 1; p <= 30; p++) {
      if (this.cachedKeySet.has(`juz_${p}`)) doneQuran += 1;
    }
    for (let s = 1; s <= 114; s++) {
      if (this.cachedKeySet.has(`surah_${s}`)) doneQuran += 1;
    }
    const totalQuran = 145;
    const totalAll = totalAssets + totalQuran;
    const doneAll = doneAssets + doneQuran;
    const percent = Math.min(100, Math.round((doneAll / totalAll) * 100));
    const isComplete = doneAssets >= totalAssets && doneQuran >= totalQuran;

    return {
      doneAssets,
      totalAssets,
      doneQuran,
      totalQuran,
      percent,
      isComplete,
    };
  }

  markPackageComplete(): void {
    safeLocalStorageSet(
      this.META_FLAG_KEY,
      JSON.stringify({ completedAt: Date.now() })
    );
  }

  async preCacheAppAssets(onProgress?: () => void): Promise<void> {
    this.expectedAssetsCount = this.APP_ASSET_URLS.length;
    this.cachedAssetsCount = 0;
    if (!this.isBrowserSafe() || typeof caches === 'undefined') {
      throw new Error('Offline storage is not available in this browser.');
    }

    const cache = await caches.open(this.ASSET_CACHE_BUCKET);
    let shellResponse: Response;
    try {
      shellResponse = await fetch('/', { cache: 'no-store' });
    } catch (error) {
      throw new Error(
        'The latest app shell could not be fetched; existing offline files were kept.',
        { cause: error }
      );
    }
    if (!shellResponse.ok) {
      throw new Error('The app shell could not be cached.');
    }
    await cache.put('/', shellResponse.clone());
    const staticAssets = getNextStaticAssetUrls(
      await shellResponse.clone().text()
    );
    const requiredAssets = [
      ...new Set([...this.APP_ASSET_URLS, ...staticAssets]),
    ];
    this.expectedAssetsCount = requiredAssets.length;
    this.cachedAssetsCount = 1;
    onProgress?.();
    const failures: string[] = [];

    for (const url of requiredAssets) {
      if (this.isPaused) break;
      if (url === '/') continue;
      try {
        const requestOptions: RequestInit = { cache: 'no-store' };
        if (url.startsWith('/_next/static/')) {
          requestOptions.headers = { 'x-qadr-cache-refresh': '1' };
        }
        const response = await fetch(url, requestOptions);
        if (!response.ok) {
          throw new Error(`Asset request failed: ${url}`);
        }
        await cache.put(url, response.clone());
        this.cachedAssetsCount += 1;
      } catch {
        failures.push(url);
      }
      onProgress?.();
    }

    if (!this.isPaused && failures.length > 0) {
      throw new Error(
        `Could not save ${failures.length} required app asset${failures.length === 1 ? '' : 's'} offline.`
      );
    }
  }
}

export const OfflinePackageEngine = new OfflinePackageEngineClass();

export async function refreshOfflineShellCache(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof caches === 'undefined' || !('serviceWorker' in navigator)) {
    throw new Error('Offline cache support is not available in this browser.');
  }
  const registration =
    (await navigator.serviceWorker.getRegistration()) ||
    (await navigator.serviceWorker.register('/sw.js'));
  if (navigator.onLine !== false) {
    await registration.update();
  }
  const cache = await caches.open(OFFLINE_SHELL_CACHE_NAME);
  const urlsToCache = ['/', '/manifest.json', '/sw.js', '/images/app-logo.jpg'];
  const results = await Promise.allSettled(
    urlsToCache.map(async (url) => {
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Offline shell refresh failed: ${url}`);
      }
      await cache.put(url, response);
    })
  );
  if (results.some((result) => result.status === 'rejected')) {
    throw new Error('Some offline shell files could not be refreshed.');
  }
}
