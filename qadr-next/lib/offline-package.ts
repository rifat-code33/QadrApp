import { QURAN_CACHE_PREFIX } from './constants';
import type { OfflineProgressStats } from './types';
import { safeLocalStorageSet } from './utils';

export const OFFLINE_SHELL_CACHE_NAME = 'salah-qada-offline-v3';
const INSTALL_ASSET_CACHE_BUCKET = 'salah-qada-full-pkg-staging-v1';
const DOWNLOAD_MANIFEST_STORE = 'offline_download_manifest';
const PACKAGE_VERSION = 'offline-package-v3';

export interface OfflineResourceRecord {
  id: string;
  feature: string;
  status: 'pending' | 'completed' | 'failed';
  packageVersion: string;
  updatedAt: number;
  bytes?: number;
}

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

function getCssStaticAssetUrls(css: string): string[] {
  const urls = new Set<string>();
  const pattern = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
  for (const match of css.matchAll(pattern)) {
    try {
      const url = new URL(match[2], window.location.origin);
      if (
        url.origin === window.location.origin &&
        url.pathname.startsWith('/_next/static/')
      ) {
        urls.add(`${url.pathname}${url.search}`);
      }
    } catch {
      continue;
    }
  }
  return [...urls];
}

function isCssAsset(url: string): boolean {
  try {
    return new URL(url, window.location.origin).pathname.endsWith('.css');
  } catch {
    return false;
  }
}

async function isValidAssetResponse(
  url: string,
  response: Response | undefined
): Promise<boolean> {
  if (!response?.ok) return false;

  const pathname = new URL(url, window.location.origin).pathname;
  if (pathname === '/') {
    const html = await response.clone().text();
    return /<html[\s>]/i.test(html) && html.includes('_next');
  }

  const contentType = (
    response.headers.get('content-type') || ''
  ).split(';')[0].trim().toLowerCase();
  if (!contentType || contentType === 'text/html') return false;
  if (/\.(?:avif|gif|jpe?g|png|svg|webp|ico)$/i.test(pathname)) {
    if (!contentType.startsWith('image/')) return false;
  } else if (pathname.endsWith('.css') && contentType !== 'text/css') {
    return false;
  } else if (
    pathname.endsWith('.js') &&
    !contentType.includes('javascript')
  ) {
    return false;
  }

  const contentLength = response.headers.get('content-length');
  if (contentLength !== null && Number(contentLength) <= 0) return false;
  try {
    return (await response.clone().arrayBuffer()).byteLength > 0;
  } catch {
    return false;
  }
}

async function findValidCachedAsset(
  url: string,
  responses: Array<Response | undefined>
): Promise<Response | undefined> {
  for (const response of responses) {
    if (response && (await isValidAssetResponse(url, response))) {
      return response;
    }
  }
  return undefined;
}

export async function verifyNetworkConnectivity(
  signal?: AbortSignal
): Promise<boolean> {
  try {
    const response = await fetch(
      `/manifest.json?connectivity-check=${Date.now()}`,
      { cache: 'no-store', signal }
    );
    if (!response.ok) return false;
    const manifest: unknown = await response.json();
    return Boolean(
      manifest &&
        typeof manifest === 'object' &&
        'name' in manifest &&
        manifest.name === 'Qadr (ক্বদর)' &&
        'start_url' in manifest &&
        manifest.start_url === '/'
    );
  } catch {
    return false;
  }
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  attempts = 3
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (options.signal?.aborted) {
      throw new DOMException('The request was aborted.', 'AbortError');
    }
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      const error = new Error(`Request failed (${response.status}): ${url}`);
      if (response.status < 500 && response.status !== 429) throw error;
      lastError = error;
    } catch (error) {
      if (options.signal?.aborted) throw error;
      lastError = error;
    }
    if (attempt + 1 < attempts) {
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error(`Request failed: ${url}`);
}

class OfflinePackageEngineClass {
  readonly DB_NAME = 'salah_qada_offline_db';
  readonly DB_VERSION = 2;
  readonly STORE_NAME = 'quran_bundles';
  readonly ASSET_CACHE_BUCKET = 'salah-qada-full-pkg-v1';
  readonly META_FLAG_KEY = 'salah_qada_full_pkg_meta_v1';

  dbPromise: Promise<IDBDatabase | null> | null = null;
  cachedKeySet = new Set<string>();
  cachedAssetsCount = 0;
  expectedAssetsCount = 1;
  downloadedBytes = 0;
  totalBytesEstimate: number | null = null;
  persistentStorage: 'pending' | 'granted' | 'not-granted' | 'unsupported' =
    'pending';
  storageUsageBytes: number | null = null;
  storageQuotaBytes: number | null = null;
  currentTask = '';
  failedResources = 0;
  assetsPendingPromotion = false;
  quranPackageVerified = false;
  downloadAbortController: AbortController | null = null;
  isRunning = false;
  isPaused = false;
  lastError = '';

  readonly APP_ASSET_URLS = [
    '/',
    '/manifest.json',
    '/sw.js',
    '/images/app-logo.jpg',
    '/images/app-logo-splash.webp',
    '/images/salah-image-fallback.svg',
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
          if (!db.objectStoreNames.contains(DOWNLOAD_MANIFEST_STORE)) {
            db.createObjectStore(DOWNLOAD_MANIFEST_STORE, { keyPath: 'id' });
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

  async verifyStoredQuranRecord(key: string): Promise<boolean> {
    if (!this.isBrowserSafe()) return false;
    const stored = await this.getQuranRecord<unknown>(key);
    if (stored !== null && this.isValidQuranRecord(key, stored)) return true;
    try {
      const raw = window.localStorage.getItem(QURAN_CACHE_PREFIX + key);
      return Boolean(
        raw && this.isValidQuranRecord(key, JSON.parse(raw) as unknown)
      );
    } catch {
      return false;
    }
  }

  async checkpointResource(
    id: string,
    feature: string,
    status: OfflineResourceRecord['status'],
    bytes?: number
  ): Promise<void> {
    const db = await this.openDB();
    if (!db) throw new Error('Persistent download storage is unavailable.');
    const record: OfflineResourceRecord = {
      id,
      feature,
      status,
      packageVersion: PACKAGE_VERSION,
      updatedAt: Date.now(),
      ...(bytes === undefined ? {} : { bytes }),
    };
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(DOWNLOAD_MANIFEST_STORE, 'readwrite');
        tx.objectStore(DOWNLOAD_MANIFEST_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error || new Error('Download checkpoint failed.'));
        tx.onabort = () =>
          reject(tx.error || new Error('Download checkpoint was aborted.'));
      } catch (error) {
        reject(error);
      }
    });
  }

  async deleteDownloadManifestRecord(id: string): Promise<void> {
    const db = await this.openDB();
    if (!db) throw new Error('Persistent download storage is unavailable.');
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(DOWNLOAD_MANIFEST_STORE, 'readwrite');
        tx.objectStore(DOWNLOAD_MANIFEST_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error || new Error('Download checkpoint cleanup failed.'));
        tx.onabort = () =>
          reject(tx.error || new Error('Download checkpoint cleanup was aborted.'));
      } catch (error) {
        reject(error);
      }
    });
  }

  async getDownloadManifest(): Promise<OfflineResourceRecord[]> {
    const db = await this.openDB();
    if (!db) return [];
    return new Promise((resolve, reject) => {
      try {
        const tx = db.transaction(DOWNLOAD_MANIFEST_STORE, 'readonly');
        const request = tx.objectStore(DOWNLOAD_MANIFEST_STORE).getAll();
        request.onsuccess = () =>
          resolve((request.result || []) as OfflineResourceRecord[]);
        request.onerror = () =>
          reject(request.error || new Error('Download manifest could not be read.'));
      } catch (error) {
        reject(error);
      }
    });
  }

  async hasCachedAsset(url: string): Promise<boolean> {
    if (typeof caches === 'undefined') return false;
    try {
      const active = await caches.open(this.ASSET_CACHE_BUCKET);
      const staged = await caches.open(INSTALL_ASSET_CACHE_BUCKET);
      const serviceWorkerCache = await caches.open(OFFLINE_SHELL_CACHE_NAME);
      return Boolean(
        await findValidCachedAsset(url, [
          await staged.match(url),
          await active.match(url),
          await serviceWorkerCache.match(url),
        ])
      );
    } catch {
      return false;
    }
  }

  async reconcileDownloadManifest(): Promise<void> {
    const existing = await this.getDownloadManifest();
    for (const record of existing) {
      if (record.id === 'package:complete') {
        await this.deleteDownloadManifestRecord(record.id);
        continue;
      }
      const isAsset = record.id.startsWith('asset:');
      const resource = record.id.slice(record.id.indexOf(':') + 1);
      const exists = isAsset
        ? await this.hasCachedAsset(resource)
        : await this.verifyStoredQuranRecord(resource);
      const status = exists ? 'completed' : 'pending';
      if (
        record.status !== status ||
        record.packageVersion !== PACKAGE_VERSION
      ) {
        await this.checkpointResource(
          record.id,
          record.feature,
          status,
          exists ? record.bytes : undefined
        );
      }
    }
  }

  async initializeDownloadManifest(): Promise<void> {
    const records = await this.getDownloadManifest();
    const knownIds = new Set(records.map((record) => record.id));
    const resources: Array<{ id: string; feature: string; exists: boolean }> = [];
    resources.push({
      id: 'quran:surah_meta_list',
      feature: 'Quran',
      exists: this.hasKey('surah_meta_list'),
    });
    for (let para = 1; para <= 30; para++) {
      resources.push({
        id: `quran:juz_${para}`,
        feature: 'Quran',
        exists: this.hasKey(`juz_${para}`),
      });
    }
    for (let surah = 1; surah <= 114; surah++) {
      resources.push({
        id: `quran:surah_${surah}`,
        feature: 'Quran',
        exists: this.hasKey(`surah_${surah}`),
      });
    }
    for (const url of this.APP_ASSET_URLS) {
      resources.push({
        id: `asset:${url}`,
        feature: 'Application',
        exists: await this.hasCachedAsset(url),
      });
    }
    if (typeof document !== 'undefined' && typeof caches !== 'undefined') {
      const currentHtml = document.documentElement?.outerHTML || '';
      const staticAssets = getNextStaticAssetUrls(currentHtml);
      const cache = await caches.open(this.ASSET_CACHE_BUCKET);
      const stagedCache = await caches.open(INSTALL_ASSET_CACHE_BUCKET);
      const serviceWorkerCache = await caches.open(OFFLINE_SHELL_CACHE_NAME);
      const cssAssets: string[][] = [];
      for (const url of staticAssets.filter(isCssAsset)) {
        const response = await findValidCachedAsset(url, [
          await stagedCache.match(url),
          await cache.match(url),
          await serviceWorkerCache.match(url),
        ]);
        cssAssets.push(
          response ? getCssStaticAssetUrls(await response.clone().text()) : []
        );
      }
      for (const url of new Set([...staticAssets, ...cssAssets.flat()])) {
        resources.push({
          id: `asset:${url}`,
          feature: 'Application',
          exists: await this.hasCachedAsset(url),
        });
      }
    }
    for (const resource of resources) {
      if (!knownIds.has(resource.id)) {
        await this.checkpointResource(
          resource.id,
          resource.feature,
          resource.exists ? 'completed' : 'pending'
        );
      }
    }
  }

  async syncIndexFromStorage(): Promise<void> {
    if (!this.isBrowserSafe()) return;
    this.cachedKeySet.clear();
    this.currentTask = '';
    this.failedResources = 0;
    this.quranPackageVerified = false;
    try {
      const metaRaw = window.localStorage.getItem(this.META_FLAG_KEY);
      if (metaRaw) {
        const meta: unknown = JSON.parse(metaRaw);
        if (
          meta &&
          typeof meta === 'object' &&
          'downloadedBytes' in meta &&
          typeof meta.downloadedBytes === 'number' &&
          Number.isFinite(meta.downloadedBytes) &&
          meta.downloadedBytes >= 0
        ) {
          this.downloadedBytes = meta.downloadedBytes;
        }
      }
    } catch {
      this.downloadedBytes = 0;
    }

    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(QURAN_CACHE_PREFIX)) {
          try {
            const raw = window.localStorage.getItem(k);
            if (
              raw &&
              this.isValidQuranRecord(
                k.slice(QURAN_CACHE_PREFIX.length),
                JSON.parse(raw)
              )
            ) {
              this.cachedKeySet.add(k.slice(QURAN_CACHE_PREFIX.length));
            }
          } catch {
            continue;
          }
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
          const store = tx.objectStore(this.STORE_NAME);
          const cursorRequest = store.openCursor();
          cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) return;
            const normalizedKey = String(cursor.key);
            if (this.isValidQuranRecord(normalizedKey, cursor.value)) {
              this.cachedKeySet.add(normalizedKey);
            }
            cursor.continue();
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        } catch {
          resolve();
        }
      });
    }

    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(this.ASSET_CACHE_BUCKET);
        const stagedCache = await caches.open(INSTALL_ASSET_CACHE_BUCKET);
        const serviceWorkerCache = await caches.open(OFFLINE_SHELL_CACHE_NAME);
        const stagedKeys = await stagedCache.keys();
        this.assetsPendingPromotion = stagedKeys.length > 0;
        const pageHtml = document.documentElement?.outerHTML || '';
        const pageStaticAssets = getNextStaticAssetUrls(pageHtml);
        const hasCurrentPageAssets = pageStaticAssets.length > 0;
        const stagedShell = await stagedCache.match('/');
        const activeShell = await cache.match('/');
        const serviceWorkerShell = await serviceWorkerCache.match('/');
        const shell = (await isValidAssetResponse('/', stagedShell))
          ? stagedShell
          : (await isValidAssetResponse('/', activeShell))
            ? activeShell
            : (await isValidAssetResponse('/', serviceWorkerShell))
              ? serviceWorkerShell
              : undefined;
        const cachedStaticAssets = shell
          ? getNextStaticAssetUrls(await shell.clone().text())
          : [];
        const staticAssets = hasCurrentPageAssets
          ? pageStaticAssets
          : cachedStaticAssets;
        const cssAssets: string[][] = [];
        for (const url of staticAssets.filter(isCssAsset)) {
          const response = await findValidCachedAsset(url, [
            await stagedCache.match(url),
            await cache.match(url),
            await serviceWorkerCache.match(url),
          ]);
          cssAssets.push(
            response ? getCssStaticAssetUrls(await response.clone().text()) : []
          );
        }
        const requiredAssets = [
          ...new Set([
            ...this.APP_ASSET_URLS,
            ...staticAssets,
            ...cssAssets.flat(),
          ]),
        ];
        this.expectedAssetsCount = requiredAssets.length;
        let cachedAssets = 0;
        for (const url of requiredAssets) {
          if (url === '/' && hasCurrentPageAssets) {
            let hasCurrentAssets = true;
            for (const asset of pageStaticAssets) {
              if (!(await this.hasCachedAsset(asset))) {
                hasCurrentAssets = false;
                break;
              }
            }
            if (!hasCurrentAssets) continue;
          }
          if (await this.hasCachedAsset(url)) cachedAssets += 1;
        }
        this.cachedAssetsCount = cachedAssets;
      } catch {
        this.expectedAssetsCount = this.APP_ASSET_URLS.length;
        this.cachedAssetsCount = 0;
        this.assetsPendingPromotion = false;
      }
    } else {
      this.expectedAssetsCount = this.APP_ASSET_URLS.length;
      this.cachedAssetsCount = 0;
      this.assetsPendingPromotion = false;
    }
    await this.reconcileDownloadManifest();
  }

  isValidQuranRecord(key: string, value: unknown): boolean {
    if (!value || typeof value !== 'object') return false;
    if (key === 'surah_meta_list') {
      if (!Array.isArray(value) || value.length !== 114) return false;
      const numbers = new Set<number>();
      return value.every((item) => {
        if (!item || typeof item !== 'object') return false;
        const meta = item as Record<string, unknown>;
        if (
          !Number.isInteger(meta.number) ||
          Number(meta.number) < 1 ||
          Number(meta.number) > 114 ||
          numbers.has(Number(meta.number)) ||
          typeof meta.name !== 'string' ||
          !meta.name.trim() ||
          typeof meta.englishName !== 'string' ||
          !meta.englishName.trim() ||
          typeof meta.banglaName !== 'string' ||
          !meta.banglaName.trim() ||
          !Number.isInteger(meta.numberOfAyahs) ||
          Number(meta.numberOfAyahs) < 1
        ) {
          return false;
        }
        numbers.add(Number(meta.number));
        return true;
      });
    }

    const paraMatch = /^juz_(\d+)$/.exec(key);
    const surahMatch = /^surah_(\d+)$/.exec(key);
    const bundle = value as Record<string, unknown>;
    const ayahs = bundle.ayahs;
    if (!Array.isArray(ayahs) || ayahs.length === 0) return false;

    if (paraMatch) {
      if (
        !Number.isSafeInteger(bundle.para) ||
        bundle.para !== Number(paraMatch[1])
      ) {
        return false;
      }
      const refs = new Set<string>();
      return ayahs.every((ayah) => {
        if (!ayah || typeof ayah !== 'object') return false;
        const item = ayah as Record<string, unknown>;
        const ref = `${item.surahNumber}:${item.numberInSurah}`;
        if (
          !Number.isInteger(item.surahNumber) ||
          Number(item.surahNumber) < 1 ||
          Number(item.surahNumber) > 114 ||
          !Number.isInteger(item.numberInSurah) ||
          Number(item.numberInSurah) < 1 ||
          refs.has(ref) ||
          typeof item.surahArabic !== 'string' ||
          !item.surahArabic.trim() ||
          typeof item.surahEnglish !== 'string' ||
          !item.surahEnglish.trim() ||
          typeof item.surahBangla !== 'string' ||
          !item.surahBangla.trim() ||
          !this.hasCompleteTranslations(item)
        ) {
          return false;
        }
        refs.add(ref);
        return true;
      });
    }

    if (surahMatch) {
      const surahNumber = Number(surahMatch[1]);
      if (
        !Number.isSafeInteger(bundle.number) ||
        bundle.number !== surahNumber ||
        !Number.isSafeInteger(bundle.numberOfAyahs) ||
        bundle.numberOfAyahs !== ayahs.length
      ) {
        return false;
      }
      return (
        typeof bundle.arabicName === 'string' &&
        bundle.arabicName.trim().length > 0 &&
        typeof bundle.englishName === 'string' &&
        bundle.englishName.trim().length > 0 &&
        typeof bundle.banglaName === 'string' &&
        bundle.banglaName.trim().length > 0 &&
        ayahs.every((ayah, index) => {
          if (!ayah || typeof ayah !== 'object') return false;
          const item = ayah as Record<string, unknown>;
          return (
            Number(item.numberInSurah) === index + 1 &&
            Number.isInteger(item.juz) &&
            Number(item.juz) >= 1 &&
            Number(item.juz) <= 30 &&
            this.hasCompleteTranslations(item)
          );
        })
      );
    }

    return false;
  }

  private hasCompleteTranslations(value: Record<string, unknown>): boolean {
    return ['arabic', 'bangla', 'english', 'transliteration'].every(
      (field) =>
        typeof value[field] === 'string' &&
        (value[field] as string).trim().length > 0
    );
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
    const isComplete =
      doneAssets >= totalAssets &&
      doneQuran >= totalQuran &&
      !this.assetsPendingPromotion &&
      this.quranPackageVerified &&
      this.failedResources === 0;

    return {
      doneAssets,
      totalAssets,
      doneQuran,
      totalQuran,
      percent,
      isComplete,
      downloadedBytes: this.downloadedBytes,
      totalBytesEstimate: this.totalBytesEstimate,
      currentTask: this.currentTask,
      failedResources: this.failedResources,
      persistentStorage: this.persistentStorage,
      storageUsageBytes: this.storageUsageBytes,
      storageQuotaBytes: this.storageQuotaBytes,
    };
  }

  markPackageComplete(): void {
    safeLocalStorageSet(this.META_FLAG_KEY, JSON.stringify({
      completedAt: Date.now(),
      downloadedBytes: this.downloadedBytes,
    }));
  }

  async preCacheAppAssets(
    onProgress?: () => void,
    signal?: AbortSignal
  ): Promise<void> {
    this.expectedAssetsCount = this.APP_ASSET_URLS.length;
    this.cachedAssetsCount = 0;
    this.failedResources = 0;
    this.assetsPendingPromotion = true;
    if (!this.isBrowserSafe() || typeof caches === 'undefined') {
      throw new Error('Offline storage is not available in this browser.');
    }

    const cache = await caches.open(INSTALL_ASSET_CACHE_BUCKET);
    this.currentTask = 'Fetching the latest application shell';
    await this.checkpointResource('asset:/', 'Application', 'pending');
    let shellResponse: Response;
    try {
      shellResponse = await fetchWithRetry(
        '/',
        { cache: 'no-store', signal },
        3
      );
    } catch (error) {
      throw new Error(
        'The latest app shell could not be fetched; existing offline files were kept.',
        { cause: error }
      );
    }
    const shellHtml = await shellResponse.clone().text();
    if (!/<html[\s>]/i.test(shellHtml) || !shellHtml.includes('_next')) {
      throw new Error('The latest app shell response was not a valid application page.');
    }
    const shellBytes = await shellResponse.clone().arrayBuffer();
    this.recordDownloadedBytes(shellBytes.byteLength);
    await cache.put('/', shellResponse.clone());
    if (!(await this.hasCachedAsset('/'))) {
      throw new Error('The latest app shell could not be verified in cache.');
    }
    await this.checkpointResource(
      'asset:/',
      'Application',
      'completed',
      shellBytes.byteLength
    );
    const staticAssets = getNextStaticAssetUrls(shellHtml);
    const requiredAssets = [
      ...new Set([...this.APP_ASSET_URLS, ...staticAssets]),
    ];
    this.expectedAssetsCount = requiredAssets.length;
    this.cachedAssetsCount = 1;
    const requiredAssetSet = new Set(requiredAssets);
    for (const request of await cache.keys()) {
      const requestUrl = new URL(request.url);
      const key = `${requestUrl.pathname}${requestUrl.search}`;
      if (!requiredAssetSet.has(key)) await cache.delete(request);
    }
    onProgress?.();
    const failures: string[] = [];
    const activeCache = await caches.open(this.ASSET_CACHE_BUCKET);
    const addCssDependencies = async (url: string, response: Response) => {
      if (!isCssAsset(url)) return;
      for (const cssAsset of getCssStaticAssetUrls(
        await response.clone().text()
      )) {
        if (requiredAssets.includes(cssAsset)) continue;
        requiredAssets.push(cssAsset);
        this.expectedAssetsCount += 1;
      }
    };

    for (let index = 0; index < requiredAssets.length; index++) {
      const url = requiredAssets[index];
      if (this.isPaused) break;
      if (url === '/') continue;
      this.currentTask = url;
      const resourceId = `asset:${url}`;
      try {
        const requestOptions: RequestInit = { cache: 'no-store', signal };
        if (
          url.startsWith('/_next/static/') ||
          url.startsWith('/images/')
        ) {
          requestOptions.headers = { 'x-qadr-cache-refresh': '1' };
        }
        const stagedResponse = await cache.match(url);
        if (
          stagedResponse &&
          (await isValidAssetResponse(url, stagedResponse))
        ) {
          await addCssDependencies(url, stagedResponse);
          this.cachedAssetsCount += 1;
          await this.checkpointResource(resourceId, 'Application', 'completed');
          onProgress?.();
          continue;
        }
        if (stagedResponse) await cache.delete(url);

        const activeResponse = await activeCache.match(url);
        const serviceWorkerCache = await caches.open(OFFLINE_SHELL_CACHE_NAME);
        const serviceWorkerResponse = await serviceWorkerCache.match(url);
        const reusableResponse = await findValidCachedAsset(url, [
          activeResponse,
          serviceWorkerResponse,
        ]);
        if (reusableResponse) {
          await cache.put(url, reusableResponse.clone());
          await addCssDependencies(url, reusableResponse);
          this.cachedAssetsCount += 1;
          const byteLength = Number(
            reusableResponse.headers.get('content-length')
          );
          await this.checkpointResource(
            resourceId,
            'Application',
            'completed',
            Number.isFinite(byteLength) && byteLength > 0
              ? byteLength
              : undefined
          );
          onProgress?.();
          continue;
        }
        await this.checkpointResource(resourceId, 'Application', 'pending');
        const response = await fetchWithRetry(url, requestOptions, 3);
        if (!(await isValidAssetResponse(url, response))) {
          throw new Error(`An invalid or empty asset response was returned for ${url}.`);
        }
        const transferred = await response.clone().arrayBuffer();
        this.recordDownloadedBytes(transferred.byteLength);
        await cache.put(url, response.clone());
        const stored = await cache.match(url);
        if (!stored || !(await isValidAssetResponse(url, stored))) {
          throw new Error(`Asset could not be verified: ${url}`);
        }
        const byteLength = Number(stored.headers.get('content-length'));
        await this.checkpointResource(
          resourceId,
          'Application',
          'completed',
          Number.isFinite(byteLength) && byteLength > 0
            ? byteLength
            : undefined
        );
        await addCssDependencies(url, stored);
        this.cachedAssetsCount += 1;
      } catch (error) {
        await this.checkpointResource(resourceId, 'Application', 'failed');
        failures.push(url);
        this.failedResources = failures.length;
        if (signal?.aborted || this.isPaused) break;
        console.error(`Offline asset download failed for ${url}:`, error);
      }
      onProgress?.();
    }

    this.currentTask = '';
    if (!this.isPaused && failures.length > 0) {
      throw new Error(
        `Could not save ${failures.length} required app asset${failures.length === 1 ? '' : 's'} offline.`
      );
    }
  }

  async requestPersistentStorage(): Promise<void> {
    if (
      typeof navigator === 'undefined' ||
      !('storage' in navigator) ||
      !navigator.storage
    ) {
      this.persistentStorage = 'unsupported';
      return;
    }

    try {
      this.persistentStorage =
        typeof navigator.storage.persist === 'function' &&
        (await navigator.storage.persist())
          ? 'granted'
          : 'not-granted';
      const estimate = await navigator.storage.estimate();
      this.storageUsageBytes =
        typeof estimate.usage === 'number' ? estimate.usage : null;
      this.storageQuotaBytes =
        typeof estimate.quota === 'number' ? estimate.quota : null;
    } catch (error) {
      this.persistentStorage = 'not-granted';
      console.warn('Persistent browser storage could not be confirmed:', error);
    }
  }

  async commitAppAssetStage(): Promise<void> {
    if (typeof caches === 'undefined') {
      throw new Error('Offline storage is not available in this browser.');
    }
    const staged = await caches.open(INSTALL_ASSET_CACHE_BUCKET);
    const active = await caches.open(this.ASSET_CACHE_BUCKET);
    const shellCache = await caches.open(OFFLINE_SHELL_CACHE_NAME);
    const requests = await staged.keys();
    const shellRequest = requests.find(
      (request) => new URL(request.url).pathname === '/'
    );
    if (!shellRequest) {
      throw new Error('The staged app shell is missing; existing files were kept.');
    }
    for (const request of requests) {
      if (request === shellRequest) continue;
      const response = await staged.match(request);
      if (!response) {
        throw new Error('A staged app asset is missing; existing files were kept.');
      }
      await active.put(request, response.clone());
      await shellCache.put(request, response);
    }
    const shellResponse = await staged.match(shellRequest);
    if (!shellResponse) {
      throw new Error('The staged app shell is missing; existing files were kept.');
    }
    await active.put('/', shellResponse.clone());
    await shellCache.put('/', shellResponse);
    await caches.delete(INSTALL_ASSET_CACHE_BUCKET);
    this.assetsPendingPromotion = false;
    this.currentTask = '';
  }

  recordDownloadedBytes(bytes: number): void {
    if (!Number.isFinite(bytes) || bytes <= 0) return;
    this.downloadedBytes += bytes;
    safeLocalStorageSet(this.META_FLAG_KEY, JSON.stringify({
      downloadedBytes: this.downloadedBytes,
    }));
  }
}

export const OfflinePackageEngine = new OfflinePackageEngineClass();

export async function refreshOfflineShellCache(
  signal?: AbortSignal
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof caches === 'undefined' || !('serviceWorker' in navigator)) {
    throw new Error('Offline cache support is not available in this browser.');
  }
  if (navigator.onLine === false) {
    throw new Error('Connect to the internet before refreshing offline files.');
  }
  const registration =
    (await navigator.serviceWorker.getRegistration()) ||
    (await navigator.serviceWorker.register('/sw.js'));
  await registration.update();
  await OfflinePackageEngine.requestPersistentStorage();
  await OfflinePackageEngine.preCacheAppAssets(undefined, signal);
  if (OfflinePackageEngine.isPaused) {
    throw new Error('Offline cache refresh was paused.');
  }
  await OfflinePackageEngine.commitAppAssetStage();
}
