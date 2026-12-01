/* eslint @typescript-eslint/no-require-imports: "off" */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const typescript = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
    },
  }).outputText;
  module._compile(output, filename);
};

const {
  createInitialAppState,
  DEFAULT_QURAN_READER_PREFS,
  DEFAULT_WAQT_LOCATION_SETTINGS,
} = require('../lib/constants.ts');
const {
  buildQadrBackupPayload,
  parseQadrBackupJson,
} = require('../lib/backup-service.ts');
const {
  resetWaqtsForNewDay,
  runAutoQadaTransitions,
} = require('../lib/qada-helpers.ts');
const {
  fetchDailyPrayerTimes,
  hasPrayerTimesDateChanged,
  PrayerTimesRequestManager,
} = require('../lib/prayer-times.ts');
const { WAQT_DAILY_CACHE_KEY } = require('../lib/constants.ts');
const {
  OFFLINE_SHELL_CACHE_NAME,
  OfflinePackageEngine,
} = require('../lib/offline-package.ts');

const originalGlobals = new Map(
  ['window', 'document', 'caches', 'fetch', 'navigator'].map((key) => [
    key,
    Object.getOwnPropertyDescriptor(global, key),
  ])
);

function restoreGlobals() {
  for (const [key, descriptor] of originalGlobals) {
    if (descriptor) {
      Object.defineProperty(global, key, descriptor);
    } else {
      delete global[key];
    }
  }
}

function createMemoryCache(initialEntries = []) {
  const entries = new Map(initialEntries);
  const keyFor = (request) => {
    const url = typeof request === 'string' ? request : request.url;
    const parsedUrl = new URL(url, 'https://qadr.test');
    return parsedUrl.pathname + parsedUrl.search;
  };
  return {
    entries,
    async match(request) {
      return entries.get(keyFor(request))?.clone();
    },
    async put(request, response) {
      entries.set(keyFor(request), response.clone());
    },
    async keys() {
      return [...entries.keys()].map(
        (key) => new Request(new URL(key, 'https://qadr.test'))
      );
    },
  };
}

function installOfflineTestGlobals(cache) {
  global.window = { location: { origin: 'https://qadr.test' } };
  global.document = { documentElement: { outerHTML: '' } };
  global.caches = {
    async open(name) {
      assert.equal(name, OfflinePackageEngine.ASSET_CACHE_BUCKET);
      return cache;
    },
  };
  OfflinePackageEngine.isPaused = false;
  OfflinePackageEngine.cachedKeySet.clear();
}

function createBackupPayload(appState = createInitialAppState()) {
  return buildQadrBackupPayload({
    guestName: 'Test',
    appUiLanguage: 'en',
    waqtLocationSettings: DEFAULT_WAQT_LOCATION_SETTINGS,
    appState,
    quranReaderPrefs: DEFAULT_QURAN_READER_PREFS,
    quranBookmarks: [],
    quranNotes: {},
    quranLastRead: null,
  });
}

test.afterEach(restoreGlobals);

test('auto-Qada transitions create one entry per overdue prayer', () => {
  const state = createInitialAppState();
  state.lastTrackedDateKey = '2026-12-01';
  state.waqts = state.waqts.map((waqt) => ({
    ...waqt,
    startHour: 0,
    startMin: 0,
    endHour: 1,
    endMin: 0,
    status: 'pending',
    autoQadaLogged: false,
  }));
  const now = new Date(2026, 11, 1, 2, 0);

  const firstPass = runAutoQadaTransitions(state, now);
  const secondPass = runAutoQadaTransitions(firstPass.nextState, now);

  assert.equal(firstPass.nextState.qadaList.length, 5);
  assert.equal(new Set(firstPass.nextState.qadaList.map((item) => item.id)).size, 5);
  assert.equal(secondPass.changed, false);
  assert.equal(secondPass.nextState.qadaList.length, 5);
});

test('daily reset archives pending prayers once and preserves history', () => {
  const state = createInitialAppState();
  state.lastTrackedDateKey = '2026-11-30';
  state.waqts = state.waqts.map((waqt, index) => ({
    ...waqt,
    status:
      index === 1 ? 'ada' : index === 2 ? 'qada' : 'pending',
    autoQadaLogged: index !== 0,
  }));
  const priorEntry = {
    id: '2026-11-30_fajr',
    waqtId: 'fajr',
    dateKey: '2026-11-30',
    date: '30 November 2026',
    day: 'Monday',
    arabic: 'الفجر',
    bangla: 'ফজর',
    isAutoQada: true,
  };
  const historyEntry = { ...priorEntry, id: 'older-history' };
  state.qadaList = [priorEntry, historyEntry];

  const reset = resetWaqtsForNewDay(state, '2026-12-01', 'en');
  const repeatedReset = resetWaqtsForNewDay(reset, '2026-12-01', 'en');

  assert.equal(reset.qadaList.length, 4);
  assert.equal(reset.qadaList.some((item) => item.id === priorEntry.id), true);
  assert.equal(reset.qadaList.some((item) => item.id === historyEntry.id), true);
  assert.equal(new Set(reset.qadaList.map((item) => item.id)).size, 4);
  assert.equal(reset.waqts.every((waqt) => waqt.status === 'pending'), true);
  assert.equal(reset.lastTrackedDateKey, '2026-12-01');
  assert.equal(repeatedReset, reset);
});

test('backup parser accepts valid export and rejects malformed or duplicate Qada data', () => {
  const payload = createBackupPayload();
  assert.equal(
    parseQadrBackupJson(JSON.stringify(payload)).app,
    'Qadr (ক্বদর)'
  );

  const invalidTime = structuredClone(payload);
  invalidTime.appState.waqts[0].startHour = 24;
  assert.throws(() => parseQadrBackupJson(JSON.stringify(invalidTime)));

  const duplicateQada = structuredClone(payload);
  const entry = {
    id: 'duplicate-entry',
    waqtId: 'fajr',
    dateKey: '2026-11-30',
    date: '30 November 2026',
    day: 'Monday',
    arabic: 'الفجر',
    bangla: 'ফজর',
  };
  duplicateQada.appState.qadaList = [entry, { ...entry }];
  assert.throws(() => parseQadrBackupJson(JSON.stringify(duplicateQada)));
});

test('prayer date rollover uses the local calendar date in both directions', () => {
  const beforeMidnight = new Date(2026, 11, 1, 23, 59, 59);
  const afterMidnight = new Date(2026, 11, 2, 0, 0, 1);
  const sameDateLater = new Date(2026, 11, 1, 23, 59, 59);

  assert.equal(
    hasPrayerTimesDateChanged('2026-12-01', sameDateLater),
    false
  );
  assert.equal(
    hasPrayerTimesDateChanged('2026-12-01', afterMidnight),
    true
  );
  assert.equal(
    hasPrayerTimesDateChanged('2026-12-02', beforeMidnight),
    true
  );
});

test('prayer-time lookup never reuses a previous local date cache', async () => {
  const staleTimings = {
    Fajr: '04:00',
    Sunrise: '05:00',
    Dhuhr: '11:00',
    Asr: '14:00',
    Maghrib: '17:00',
    Isha: '18:00',
  };
  global.window = {
    location: { origin: 'https://qadr.test' },
    localStorage: {
      getItem() {
        return JSON.stringify({
          signature: '2026-12-01_23.8103_90.4125_1',
          timings: staleTimings,
          updatedAt: Date.now(),
        });
      },
      setItem() {},
    },
  };
  Object.defineProperty(global, 'navigator', {
    configurable: true,
    value: { onLine: false },
  });

  const result = await fetchDailyPrayerTimes(
    DEFAULT_WAQT_LOCATION_SETTINGS,
    new Date(2026, 11, 2, 0, 1)
  );

  assert.equal(result.timings, null);
});

test('only the latest location request can publish prayer times', async () => {
  const storage = new Map();
  global.window = {
    location: { origin: 'https://qadr.test' },
    localStorage: {
      getItem(key) {
        return storage.get(key) ?? null;
      },
      setItem(key, value) {
        storage.set(key, value);
      },
    },
  };
  Object.defineProperty(global, 'navigator', {
    configurable: true,
    value: { onLine: true },
  });

  const pending = new Map();
  global.fetch = (url, options) =>
    new Promise((resolve) => {
      const location = new URL(url).searchParams.get('latitude');
      pending.set(location, { resolve, signal: options.signal, url });
    });

  const manager = new PrayerTimesRequestManager();
  const firstLocation = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    lat: 10,
    lon: 20,
  };
  const latestLocation = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    lat: 30,
    lon: 40,
  };
  const displayed = [];
  const runRequest = async (settings) => {
    const { requestId, signal } = manager.begin();
    const response = await fetchDailyPrayerTimes(
      settings,
      new Date(2026, 11, 2, 0, 1),
      signal
    );
    if (manager.isCurrent(requestId) && response.timings) {
      displayed.push(response.timings.Fajr);
    }
    manager.finish(requestId);
  };

  const firstRequest = runRequest(firstLocation);
  const latestRequest = runRequest(latestLocation);
  assert.equal(pending.get('10.0000').signal.aborted, true);
  const latestUrl = new URL(pending.get('30.0000').url);
  assert.equal(latestUrl.pathname.includes('/02-12-2026'), true);
  assert.equal(latestUrl.searchParams.get('latitude'), '30.0000');
  assert.equal(latestUrl.searchParams.get('longitude'), '40.0000');
  assert.equal(latestUrl.searchParams.get('school'), '1');

  const latestTimings = {
    Fajr: '05:30',
    Sunrise: '06:45',
    Dhuhr: '12:10',
    Asr: '15:40',
    Maghrib: '18:00',
    Isha: '19:20',
  };
  pending.get('30.0000').resolve(
    new Response(JSON.stringify({ data: { timings: latestTimings } }))
  );
  await latestRequest;

  pending.get('10.0000').resolve(
    new Response(
      JSON.stringify({
        data: {
          timings: {
            ...latestTimings,
            Fajr: '04:00',
          },
        },
      })
    )
  );
  await firstRequest;

  assert.deepEqual(displayed, ['05:30']);
  const savedCache = JSON.parse(storage.get(WAQT_DAILY_CACHE_KEY));
  assert.equal(savedCache.signature.startsWith('2026-12-02_'), true);
  assert.equal(savedCache.signature.includes('_30.0000_40.0000_'), true);
});

test('offline download refreshes the shell and all assets from the current response', async () => {
  const oldHtml = '<html><body>previous-build</body></html>';
  const currentHtml =
    '<html><head><link href="/_next/static/css/current.css"></head><body><script src="/_next/static/chunks/current.js"></script></body></html>';
  const cache = createMemoryCache([['/', new Response(oldHtml)]]);
  const requests = [];
  installOfflineTestGlobals(cache);
  global.fetch = async (url, options) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requests.push({ pathname, options });
    if (pathname === '/') return new Response(currentHtml);
    return new Response(`fresh:${pathname}`);
  };

  await OfflinePackageEngine.preCacheAppAssets();

  assert.equal(await (await cache.match('/')).text(), currentHtml);
  assert.equal(
    await (await cache.match('/_next/static/chunks/current.js')).text(),
    'fresh:/_next/static/chunks/current.js'
  );
  assert.equal(
    requests.every((request) => request.options.cache === 'no-store'),
    true
  );
  assert.equal(
    requests.find((request) =>
      request.pathname.startsWith('/_next/static/')
    ).options.headers['x-qadr-cache-refresh'],
    '1'
  );
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount
  );
});

test('failed current-asset fetch preserves stale bytes but does not count them as refreshed', async () => {
  const currentHtml =
    '<html><head><link href="/_next/static/css/current.css"></head><body></body></html>';
  const staleCss = 'stale-css';
  const cache = createMemoryCache([
    ['/', new Response('<html><body>old-shell</body></html>')],
    ['/_next/static/css/current.css', new Response(staleCss)],
  ]);
  installOfflineTestGlobals(cache);
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    if (pathname === '/') return new Response(currentHtml);
    if (pathname === '/_next/static/css/current.css') {
      return new Response('unavailable', { status: 503 });
    }
    return new Response(`fresh:${pathname}`);
  };

  await assert.rejects(
    OfflinePackageEngine.preCacheAppAssets(),
    /Could not save 1 required app asset/
  );

  assert.equal(await (await cache.match('/')).text(), currentHtml);
  assert.equal(
    await (await cache.match('/_next/static/css/current.css')).text(),
    staleCss
  );
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount - 1
  );
  assert.equal(OfflinePackageEngine.getProgressStats().isComplete, false);
});

test('service worker cleanup only removes older owned cache versions', async () => {
  const names = [
    'salah-qada-offline-v1',
    'salah-qada-offline-v2',
    'salah-qada-offline-v3',
    'salah-qada-runtime-v0',
    'salah-qada-runtime-v1',
    'salah-qada-runtime-v2',
    'salah-qada-full-pkg-v1',
    'salah-qada-feature-cache-v1',
    'other-app-offline-v1',
  ];
  const deleted = [];
  let claimed = false;
  const listeners = new Map();
  const cachesMock = {
    async keys() {
      return names;
    },
    async delete(name) {
      deleted.push(name);
      return true;
    },
  };
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: {
      async claim() {
        claimed = true;
      },
    },
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
  };
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'public', 'sw.js'),
    'utf8'
  );
  vm.runInNewContext(source, {
    self,
    caches: cachesMock,
    URL,
    Response,
    console: { warn() {}, error() {} },
  });

  let activation;
  listeners.get('activate')({ waitUntil(promise) { activation = promise; } });
  await activation;

  assert.deepEqual(deleted, [
    'salah-qada-offline-v1',
    'salah-qada-runtime-v0',
  ]);
  assert.equal(claimed, true);
});

test('service worker stages updates before promoting the active offline shell', async () => {
  const oldShell = '<html><body>active-build</body></html>';
  const freshShell =
    '<html><head><link href="/_next/static/css/fresh.css"></head><body>new-build</body></html>';
  const cacheBuckets = new Map([
    [OFFLINE_SHELL_CACHE_NAME, createMemoryCache([['/', new Response(oldShell)]])],
  ]);
  const cachesMock = {
    async open(name) {
      if (!cacheBuckets.has(name)) cacheBuckets.set(name, createMemoryCache());
      return cacheBuckets.get(name);
    },
    async keys() {
      return [...cacheBuckets.keys()];
    },
    async delete(name) {
      return cacheBuckets.delete(name);
    },
  };
  const listeners = new Map();
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: { async claim() {} },
    async skipWaiting() {},
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
  };
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'public', 'sw.js'),
    'utf8'
  );
  vm.runInNewContext(source, {
    self,
    caches: cachesMock,
    fetch: async (url) =>
      new URL(url, 'https://qadr.test').pathname === '/'
        ? new Response(freshShell)
        : new Response(`fresh:${url}`),
    URL,
    Request,
    Response,
    Set,
    Promise,
    Number,
    console: { warn() {}, error() {} },
  });

  let installPromise;
  listeners.get('install')({ waitUntil(promise) { installPromise = promise; } });
  await installPromise;
  assert.equal(await (await cacheBuckets.get(OFFLINE_SHELL_CACHE_NAME).match('/')).text(), oldShell);

  let activationPromise;
  listeners.get('activate')({
    waitUntil(promise) {
      activationPromise = promise;
    },
  });
  await activationPromise;

  assert.equal(
    await (
      await cacheBuckets.get(OFFLINE_SHELL_CACHE_NAME).match('/')
    ).text(),
    freshShell
  );
  assert.equal(cacheBuckets.has('salah-qada-offline-install-v2'), false);
});

test('failed service worker installation leaves the active shell untouched', async () => {
  const oldShell = '<html><body>active-build</body></html>';
  const cacheBuckets = new Map([
    [OFFLINE_SHELL_CACHE_NAME, createMemoryCache([['/', new Response(oldShell)]])],
  ]);
  const cachesMock = {
    async open(name) {
      if (!cacheBuckets.has(name)) cacheBuckets.set(name, createMemoryCache());
      return cacheBuckets.get(name);
    },
    async delete(name) {
      return cacheBuckets.delete(name);
    },
  };
  const listeners = new Map();
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: { async claim() {} },
    async skipWaiting() {},
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
  };
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'public', 'sw.js'),
    'utf8'
  );
  vm.runInNewContext(source, {
    self,
    caches: cachesMock,
    fetch: async (url) =>
      new URL(url, 'https://qadr.test').pathname === '/'
        ? new Response('<html><body>new-build</body></html>')
        : new Response('unavailable', { status: 503 }),
    URL,
    Request,
    Response,
    Set,
    Promise,
    Number,
    console: { warn() {}, error() {} },
  });

  let installPromise;
  listeners.get('install')({ waitUntil(promise) { installPromise = promise; } });
  await assert.rejects(installPromise);

  assert.equal(
    await (
      await cacheBuckets.get(OFFLINE_SHELL_CACHE_NAME).match('/')
    ).text(),
    oldShell
  );
  assert.equal(cacheBuckets.has('salah-qada-offline-install-v2'), false);
});

test('service worker serves the cached shell after a navigation network failure', async () => {
  const cachedShell = new Response('offline-shell');
  const listeners = new Map();
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: { async claim() {} },
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
  };
  const cachesMock = {
    async open(name) {
      assert.equal(name, OFFLINE_SHELL_CACHE_NAME);
      return {
        async match() {
          return cachedShell.clone();
        },
      };
    },
  };
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'public', 'sw.js'),
    'utf8'
  );
  vm.runInNewContext(source, {
    self,
    caches: cachesMock,
    fetch: async () => {
      throw new Error('offline');
    },
    URL,
    Response,
    console: { warn() {}, error() {} },
  });

  let responsePromise;
  listeners.get('fetch')({
    request: {
      method: 'GET',
      mode: 'navigate',
      url: 'https://qadr.test/',
      headers: new Headers(),
    },
    respondWith(promise) {
      responsePromise = promise;
    },
  });

  assert.equal(await (await responsePromise).text(), 'offline-shell');
});

test('service worker bypasses stale cache entries for explicit asset refreshes', async () => {
  const listeners = new Map();
  let cacheLookups = 0;
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: { async claim() {} },
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
  };
  const cachesMock = {
    async open() {
      return {
        async match() {
          cacheLookups += 1;
          return new Response('stale');
        },
      };
    },
    async match() {
      cacheLookups += 1;
      return new Response('stale');
    },
  };
  const source = fs.readFileSync(
    path.join(__dirname, '..', 'public', 'sw.js'),
    'utf8'
  );
  vm.runInNewContext(source, {
    self,
    caches: cachesMock,
    fetch: async () => new Response('fresh'),
    URL,
    Request,
    Response,
    console: { warn() {}, error() {} },
  });

  let responsePromise;
  listeners.get('fetch')({
    request: new Request(
      'https://qadr.test/_next/static/chunks/current.js',
      { headers: { 'x-qadr-cache-refresh': '1' } }
    ),
    respondWith(promise) {
      responsePromise = promise;
    },
  });

  assert.equal(await (await responsePromise).text(), 'fresh');
  assert.equal(cacheLookups, 0);
});
