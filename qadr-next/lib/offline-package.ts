import { QURAN_CACHE_PREFIX } from './constants';
import type { OfflineProgressStats } from './types';
import { safeLocalStorageSet } from './utils';

export const OFFLINE_SHELL_CACHE_NAME = 'salah-qada-offline-v2';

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

    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(this.DB_NAME, this.DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(this.STORE_NAME)) {
            db.createObjectStore(this.STORE_NAME);
          }
        };
        req.onsuccess = (event) =>
          resolve((event.target as IDBOpenDBRequest).result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  async putQuranRecord<T>(key: string, value: T): Promise<boolean> {
    this.cachedKeySet.add(key);
    const db = await this.openDB();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(this.STORE_NAME, 'readwrite');
        tx.objectStore(this.STORE_NAME).put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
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
        req.onsuccess = () => resolve((req.result as T) || null);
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
        const keys = await cache.keys();
        this.cachedAssetsCount = keys.length;
        this.expectedAssetsCount = Math.max(1, keys.length);
      } catch {
        // Ignore Cache API errors
      }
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
    if (!this.isBrowserSafe() || typeof caches === 'undefined') {
      this.expectedAssetsCount = 1;
      this.cachedAssetsCount = 1;
      return;
    }
    try {
      const cache = await caches.open(this.ASSET_CACHE_BUCKET);
      let cachedCount = 0;
      let reachableCount = 0;

      for (const url of this.APP_ASSET_URLS) {
        if (this.isPaused) break;
        try {
          const existing = await cache.match(url);
          if (existing) {
            reachableCount += 1;
            cachedCount += 1;
          } else {
            const resp = await fetch(url, { cache: 'no-cache' });
            if (resp && (resp.ok || resp.type === 'opaque')) {
              await cache.put(url, resp.clone());
              reachableCount += 1;
              cachedCount += 1;
            }
          }
          this.expectedAssetsCount = Math.max(1, reachableCount);
          this.cachedAssetsCount = Math.max(this.cachedAssetsCount, cachedCount);
          onProgress?.();
        } catch {
          // Skip unreachable optional assets gracefully
        }
      }
    } catch {
      // Ignore Cache API errors
    }
  }
}

export const OfflinePackageEngine = new OfflinePackageEngineClass();

export async function refreshOfflineShellCache(): Promise<void> {
  if (typeof window === 'undefined') return;
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
      }
    } catch {
      // Service worker optional
    }
  }
  if (typeof caches !== 'undefined') {
    const cache = await caches.open(OFFLINE_SHELL_CACHE_NAME);
    const urlsToCache: string[] = ['/'];
    try {
      const manifestHead = await fetch('/manifest.json', { method: 'HEAD' });
      if (manifestHead.ok) {
        urlsToCache.push('/manifest.json');
      }
    } catch {
      // manifest.json optional
    }
    await Promise.allSettled(urlsToCache.map((u) => cache.add(u)));
  }
}
