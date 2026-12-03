/* eslint @typescript-eslint/no-require-imports: "off" */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const typescript = require('typescript');
require('fake-indexeddb/auto');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2022,
      esModuleInterop: true,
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
  getPrayerTimesLocalDateKey,
  hasPrayerTimesDateChanged,
  PrayerTimesRequestManager,
} = require('../lib/prayer-times.ts');
const {
  fetchVerifiedParaBundle,
  searchSurahBundle,
  verifyCompleteQuranPackage,
} = require('../lib/quran-service.ts');
const { calculateLocalPrayerTimings } = require('../lib/prayer-calculator.ts');
const { WAQT_DAILY_CACHE_KEY } = require('../lib/constants.ts');
const {
  loadGuestProfileName,
  saveGuestProfileName,
} = require('../lib/guest-profile.ts');
const {
  OFFLINE_SHELL_CACHE_NAME,
  OfflinePackageEngine,
} = require('../lib/offline-package.ts');

const originalGlobals = new Map(
  ['window', 'document', 'caches', 'fetch', 'navigator', 'indexedDB'].map((key) => [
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
    async delete(request) {
      return entries.delete(keyFor(request));
    },
    async keys() {
      return [...entries.keys()].map(
        (key) => new Request(new URL(key, 'https://qadr.test'))
      );
    },
  };
}

function responseForAsset(url, body) {
  const pathname = new URL(url, 'https://qadr.test').pathname;
  const contentType = pathname.endsWith('.jpg')
    ? 'image/jpeg'
    : pathname.endsWith('.webp')
      ? 'image/webp'
      : pathname.endsWith('.svg')
        ? 'image/svg+xml'
        : pathname.endsWith('.css')
          ? 'text/css'
          : pathname.endsWith('.js')
            ? 'text/javascript'
            : pathname.endsWith('.json')
              ? 'application/json'
              : pathname.endsWith('.woff2')
                ? 'font/woff2'
                : 'text/plain';
  return new Response(body, {
    headers: { 'content-type': contentType },
  });
}

function installOfflineTestGlobals(cache) {
  global.window = { location: { origin: 'https://qadr.test' } };
  global.document = { documentElement: { outerHTML: '' } };
  const cacheBuckets = new Map([
    [OfflinePackageEngine.ASSET_CACHE_BUCKET, cache],
    [OFFLINE_SHELL_CACHE_NAME, createMemoryCache()],
  ]);
  global.caches = {
    async open(name) {
      if (!cacheBuckets.has(name)) {
        cacheBuckets.set(name, createMemoryCache());
      }
      return cacheBuckets.get(name);
    },
    async delete(name) {
      return cacheBuckets.delete(name);
    },
  };
  OfflinePackageEngine.isPaused = false;
  OfflinePackageEngine.isRunning = false;
  OfflinePackageEngine.assetsPendingPromotion = false;
  OfflinePackageEngine.quranPackageVerified = false;
  OfflinePackageEngine.cachedKeySet.clear();
  return cacheBuckets;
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

test('guest profile completion persists only after a non-empty name is saved', () => {
  const values = new Map();
  global.window = {
    localStorage: {
      getItem(key) {
        return values.get(key) ?? null;
      },
      setItem(key, value) {
        values.set(key, value);
      },
    },
  };

  assert.equal(saveGuestProfileName('  Rifat  '), 'Rifat');
  assert.equal(loadGuestProfileName(), 'Rifat');
  assert.equal(saveGuestProfileName('   '), null);
  assert.equal(loadGuestProfileName(), 'Rifat');

  global.window.localStorage.setItem = () => {
    throw new Error('storage is full');
  };
  assert.equal(saveGuestProfileName('New name'), null);
  assert.equal(loadGuestProfileName(), 'Rifat');
  global.window.localStorage.setItem = () => {};
  assert.equal(saveGuestProfileName('Unsaved name'), null);
  assert.equal(loadGuestProfileName(), 'Rifat');

  const authSource = fs.readFileSync(
    path.join(__dirname, '..', 'components', 'sections', 'AuthSection.tsx'),
    'utf8'
  );
  assert.match(authSource, /✓ Completed/);
  assert.match(authSource, /✓ সম্পন্ন/);
  assert.match(authSource, /if \(saveGuestName\(nameInput\)\) setDraftName\(null\)/);
});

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

test('offline Quran records require every edition before counting as cached', () => {
  const surah = {
    number: 1,
    arabicName: 'الفاتحة',
    englishName: 'Al-Fatihah',
    banglaName: 'আল-ফাতিহা',
    numberOfAyahs: 1,
    ayahs: [
      {
        numberInSurah: 1,
        juz: 1,
        arabic: 'بِسْمِ اللَّهِ',
        bangla: 'পরম করুণাময়',
        english: 'In the name of Allah',
        transliteration: 'Bismillah',
      },
    ],
  };
  assert.equal(OfflinePackageEngine.isValidQuranRecord('surah_1', surah), true);
  assert.equal(
    OfflinePackageEngine.isValidQuranRecord('surah_1', {
      ...surah,
      ayahs: [{ ...surah.ayahs[0], english: '' }],
    }),
    false
  );
});

test('offline storage setup reports persistence and browser quota estimates', async () => {
  Object.defineProperty(global, 'navigator', {
    configurable: true,
    value: {
      storage: {
        async persist() {
          return true;
        },
        async estimate() {
          return { usage: 128, quota: 1024 };
        },
      },
    },
  });

  await OfflinePackageEngine.requestPersistentStorage();

  assert.equal(OfflinePackageEngine.persistentStorage, 'granted');
  assert.equal(OfflinePackageEngine.storageUsageBytes, 128);
  assert.equal(OfflinePackageEngine.storageQuotaBytes, 1024);
});

test('Dhaka and London use their own calendar dates for the same instant', () => {
  const instant = new Date('2026-12-01T20:30:00Z');
  const dhaka = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    cityKey: 'dhaka',
    lat: 23.8103,
    lon: 90.4125,
  };
  const london = {
    ...dhaka,
    cityKey: 'london',
    lat: 51.5072,
    lon: -0.1276,
  };

  assert.equal(getPrayerTimesLocalDateKey(dhaka, instant), '2026-12-02');
  assert.equal(getPrayerTimesLocalDateKey(london, instant), '2026-12-01');
});

test('Dhaka and New York use their own calendar dates for the same instant', () => {
  const instant = new Date('2026-12-02T02:00:00Z');
  const dhaka = { ...DEFAULT_WAQT_LOCATION_SETTINGS, cityKey: 'dhaka' };
  const newYork = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    cityKey: 'newyork',
    lat: 40.7128,
    lon: -74.006,
  };

  assert.equal(getPrayerTimesLocalDateKey(dhaka, instant), '2026-12-02');
  assert.equal(getPrayerTimesLocalDateKey(newYork, instant), '2026-12-01');
});

test('selected-location midnight rollover is timezone-aware', () => {
  const dhaka = { ...DEFAULT_WAQT_LOCATION_SETTINGS, cityKey: 'dhaka' };
  const beforeDhakaMidnight = new Date('2026-12-01T17:59:59Z');
  const afterDhakaMidnight = new Date('2026-12-01T18:00:01Z');
  const newYork = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    cityKey: 'newyork',
    lat: 40.7128,
    lon: -74.006,
  };
  const beforeNewYorkMidnight = new Date('2026-12-02T04:59:59Z');
  const afterNewYorkMidnight = new Date('2026-12-02T05:00:01Z');

  assert.equal(getPrayerTimesLocalDateKey(dhaka, beforeDhakaMidnight), '2026-12-01');
  assert.equal(getPrayerTimesLocalDateKey(dhaka, afterDhakaMidnight), '2026-12-02');
  assert.equal(
    hasPrayerTimesDateChanged(
      '2026-12-01',
      getPrayerTimesLocalDateKey(dhaka, afterDhakaMidnight)
    ),
    true
  );
  assert.equal(
    getPrayerTimesLocalDateKey(newYork, beforeNewYorkMidnight),
    '2026-12-01'
  );
  assert.equal(
    getPrayerTimesLocalDateKey(newYork, afterNewYorkMidnight),
    '2026-12-02'
  );
});

test('GPS coordinates and manual city switching resolve the selected timezone', () => {
  const gps = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    mode: 'gps',
    cityKey: '',
    lat: 40.7128,
    lon: -74.006,
    timeZone: undefined,
  };
  const instant = new Date('2026-12-02T02:00:00Z');

  assert.equal(getPrayerTimesLocalDateKey(gps, instant), '2026-12-01');
  assert.equal(
    getPrayerTimesLocalDateKey(
      { ...gps, mode: 'city', cityKey: 'london' },
      instant
    ),
    '2026-12-02'
  );
  assert.equal(getPrayerTimesLocalDateKey(gps, instant), '2026-12-01');
});

test('offline calculation ignores yesterday cache and calculates today locally', async () => {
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
  storage.set(
    WAQT_DAILY_CACHE_KEY,
    JSON.stringify({
      signature: '2026-12-01_23.8103_90.4125_1_karachi',
      dateKey: '2026-12-01',
      timeZone: 'Asia/Dhaka',
      latitude: '23.8103',
      longitude: '90.4125',
      schoolParam: 1,
      calculationMethod: 'karachi',
      timings: {
        Fajr: '04:00',
        Sunrise: '05:00',
        Dhuhr: '11:00',
        Asr: '14:00',
        Maghrib: '17:00',
        Isha: '18:00',
      },
    })
  );
  Object.defineProperty(global, 'navigator', {
    configurable: true,
    value: { onLine: false },
  });

  const result = await fetchDailyPrayerTimes(
    DEFAULT_WAQT_LOCATION_SETTINGS,
    new Date('2026-12-02T00:01:00Z')
  );

  assert.equal(result.source, 'calculated');
  assert.equal(result.localDateKey, '2026-12-02');
  assert.notEqual(result.timings.Fajr, '04:00');
  assert.match(result.timings.Fajr, /^([01]\d|2[0-3]):[0-5]\d$/);
});

test('offline calculation works when today has no cached schedule', async () => {
  global.window = {
    location: { origin: 'https://qadr.test' },
    localStorage: {
      getItem() {
        return null;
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
    new Date('2026-12-02T00:01:00Z')
  );

  assert.equal(result.source, 'calculated');
  assert.equal(result.localDateKey, '2026-12-02');
  assert.deepEqual(Object.keys(result.timings).sort(), [
    'Asr',
    'Dhuhr',
    'Fajr',
    'Isha',
    'Maghrib',
    'Sunrise',
  ]);
});

test('only the latest selected location request can publish calculated timings', async () => {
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

  const manager = new PrayerTimesRequestManager();
  const firstLocation = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    mode: 'gps',
    cityKey: '',
    timeZone: 'Asia/Dhaka',
    lat: 10,
    lon: 20,
  };
  const latestLocation = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    mode: 'gps',
    cityKey: '',
    timeZone: 'America/New_York',
    lat: 30,
    lon: 40,
  };
  const displayed = [];
  const firstRequest = manager.begin();
  const firstResult = fetchDailyPrayerTimes(
    firstLocation,
    new Date('2026-12-02T00:01:00Z'),
    firstRequest.signal
  );
  const latestRequest = manager.begin();
  const latestResult = await fetchDailyPrayerTimes(
    latestLocation,
    new Date('2026-12-02T00:01:00Z'),
    latestRequest.signal
  );
  const staleResult = await firstResult;
  if (manager.isCurrent(firstRequest.requestId)) {
    displayed.push(staleResult.timings.Fajr);
  }
  if (manager.isCurrent(latestRequest.requestId)) {
    displayed.push(latestResult.timings.Fajr);
  }

  assert.equal(firstRequest.signal.aborted, true);
  assert.deepEqual(displayed, [latestResult.timings.Fajr]);
  assert.equal(
    JSON.parse(storage.get(WAQT_DAILY_CACHE_KEY)).timeZone,
    'America/New_York'
  );
});

test('local calculation respects timezone, madhab and manual/GPS location switching', () => {
  const london = {
    ...DEFAULT_WAQT_LOCATION_SETTINGS,
    cityKey: 'london',
    lat: 51.5072,
    lon: -0.1276,
    timeZone: 'Europe/London',
  };
  const gpsLondon = {
    ...london,
    mode: 'gps',
    cityKey: '',
    timeZone: undefined,
  };
  const date = '2026-12-02';
  const manualTimings = calculateLocalPrayerTimings(
    london,
    date,
    'Europe/London'
  );
  const gpsTimings = calculateLocalPrayerTimings(
    gpsLondon,
    date,
    'Europe/London'
  );
  const shafiiTimings = calculateLocalPrayerTimings(
    { ...london, madhab: 'shafii' },
    date,
    'Europe/London'
  );
  const clockMinutes = (time) => {
    const [hour, minute] = time.split(':').map(Number);
    return hour * 60 + minute;
  };

  assert.deepEqual(gpsTimings, manualTimings);
  assert.ok(clockMinutes(manualTimings.Fajr) < clockMinutes(manualTimings.Sunrise));
  assert.ok(clockMinutes(manualTimings.Sunrise) < clockMinutes(manualTimings.Dhuhr));
  assert.ok(clockMinutes(manualTimings.Dhuhr) < clockMinutes(manualTimings.Asr));
  assert.ok(clockMinutes(manualTimings.Asr) < clockMinutes(manualTimings.Maghrib));
  assert.ok(clockMinutes(manualTimings.Maghrib) < clockMinutes(manualTimings.Isha));
  assert.notEqual(manualTimings.Asr, shafiiTimings.Asr);
});

test('offline Quran search matches Arabic, Bengali, English, and transliteration', () => {
  const bundle = {
    number: 1,
    arabicName: 'الفاتحة',
    englishName: 'Al-Fatihah',
    banglaName: 'আল-ফাতিহা',
    revelationType: 'মাক্কী',
    numberOfAyahs: 1,
    ayahs: [
      {
        numberInSurah: 1,
        juz: 1,
        arabic: 'بِسْمِ اللَّهِ',
        bangla: 'পরম করুণাময়',
        english: 'In the name of Allah',
        transliteration: 'Bismillah',
      },
    ],
  };

  assert.equal(searchSurahBundle(bundle, 'بسم').length, 1);
  assert.equal(searchSurahBundle(bundle, 'করুণাময়').length, 1);
  assert.equal(searchSurahBundle(bundle, 'name of allah').length, 1);
  assert.equal(searchSurahBundle(bundle, 'bismillah').length, 1);
});

test('cached Surahs produce offline Para bundles without duplicate network downloads', async (t) => {
  installOfflineTestGlobals(createMemoryCache());
  const originalDbName = OfflinePackageEngine.DB_NAME;
  OfflinePackageEngine.DB_NAME = `qadr-para-derive-${Date.now()}`;
  OfflinePackageEngine.dbPromise = null;
  t.after(async () => {
    const db = await OfflinePackageEngine.openDB();
    db?.close();
    OfflinePackageEngine.dbPromise = null;
    OfflinePackageEngine.DB_NAME = originalDbName;
    OfflinePackageEngine.cachedKeySet.clear();
  });
  for (let number = 1; number <= 114; number++) {
    const surah = {
      number,
      arabicName: `سورة ${number}`,
      englishName: `Surah ${number}`,
      banglaName: `সূরা ${number}`,
      revelationType: 'মাক্কী',
      numberOfAyahs: 2,
      ayahs: [
        {
          numberInSurah: 1,
          juz: 1,
          arabic: `আরবি ${number}-1`,
          bangla: `বাংলা ${number}-1`,
          english: `English ${number}-1`,
          transliteration: `Transliteration ${number}-1`,
        },
        {
          numberInSurah: 2,
          juz: 2,
          arabic: `আরবি ${number}-2`,
          bangla: `বাংলা ${number}-2`,
          english: `English ${number}-2`,
          transliteration: `Transliteration ${number}-2`,
        },
      ],
    };
    assert.equal(
      await OfflinePackageEngine.putQuranRecord(`surah_${number}`, surah),
      true
    );
  }
  let fetchCount = 0;
  global.fetch = async () => {
    fetchCount += 1;
    return new Response('Unexpected duplicate fetch', { status: 400 });
  };

  const paraOne = await fetchVerifiedParaBundle(1);
  const paraTwo = await fetchVerifiedParaBundle(2);
  assert.equal(paraOne.ayahs.length, 114);
  assert.equal(paraOne.ayahs[0].number, 1);
  assert.equal(paraOne.ayahs[1].number, 3);
  assert.equal(paraTwo.ayahs[0].number, 2);
  assert.equal(paraTwo.ayahs[0].surahNumber, 1);
  assert.equal(fetchCount, 0);
});

test('all local feature images are packaged and the logo bypasses Next image optimization', () => {
  const expectedImages = [
    '/images/app-logo.jpg',
    '/images/app-logo-splash.webp',
    '/images/salah-image-fallback.svg',
    ...['male', 'female'].flatMap((gender) =>
      ['takbir', 'qiyam', 'ruku', 'sajdah', 'tashahhud'].map(
        (step) => `/images/${gender}-${step}.jpg`
      )
    ),
  ].sort();
  const packagedImages = OfflinePackageEngine.APP_ASSET_URLS.filter((url) =>
    url.startsWith('/images/')
  ).sort();

  assert.deepEqual(packagedImages, expectedImages);
  for (const imagePath of packagedImages) {
    assert.equal(
      fs.existsSync(path.join(__dirname, '..', 'public', imagePath.slice(1))),
      true,
      `${imagePath} must exist locally`
    );
  }
  const sidebarSource = fs.readFileSync(
    path.join(__dirname, '..', 'components', 'SidebarNav.tsx'),
    'utf8'
  );
  assert.match(sidebarSource, /unoptimized/);
  const splashSource = fs.readFileSync(
    path.join(__dirname, '..', 'components', 'SplashScreen.tsx'),
    'utf8'
  );
  assert.match(splashSource, /app-logo-splash\.webp/);

  const manifest = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', 'public', 'manifest.json'), 'utf8')
  );
  assert.equal(manifest.background_color, '#091b32');
  assert.equal(manifest.theme_color, '#091b32');
  assert.ok(
    manifest.icons.some(
      (icon) =>
        icon.src === '/images/app-logo-splash.webp' &&
        icon.sizes === '1024x1024'
    )
  );
});

test('asset refresh reuses valid active-cache images and assets across deployments', async () => {
  const html =
    '<html><head><link href="/_next/static/css/shared.css"></head><body><script src="/_next/static/chunks/shared.js"></script><script src="/_next/static/chunks/new.js"></script></body></html>';
  const css =
    '@font-face{font-family:qadr;src:url(/_next/static/media/shared.woff2)}';
  const activeEntries = [
    ['/', new Response('<html><body>old-shell</body></html>')],
    [
      '/_next/static/css/shared.css',
      responseForAsset('/shared.css', css),
    ],
    [
      '/_next/static/chunks/shared.js',
      responseForAsset('/shared.js', 'cached-shared-js'),
    ],
    [
      '/_next/static/media/shared.woff2',
      responseForAsset('/shared.woff2', 'cached-font'),
    ],
    ...OfflinePackageEngine.APP_ASSET_URLS.filter((url) => url !== '/').map(
      (url) => [
        url,
        url === '/images/male-ruku.jpg'
          ? new Response('<html>cached error</html>', {
              headers: { 'content-type': 'text/html' },
            })
          : responseForAsset(url, `cached:${url}`),
      ]
    ),
  ];
  const activeCache = createMemoryCache(activeEntries);
  const cacheBuckets = installOfflineTestGlobals(activeCache);
  global.document = { documentElement: { outerHTML: html } };
  OfflinePackageEngine.downloadedBytes = 0;
  const requestedPaths = [];
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/') {
      return new Response(html, {
        headers: { 'content-type': 'text/html' },
      });
    }
    return responseForAsset(pathname, `fresh:${pathname}`);
  };

  await OfflinePackageEngine.preCacheAppAssets();

  assert.deepEqual(requestedPaths, [
    '/',
    '/images/male-ruku.jpg',
    '/_next/static/chunks/new.js',
  ]);
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount
  );
  const staged = cacheBuckets.get('salah-qada-full-pkg-staging-v1');
  for (const imagePath of OfflinePackageEngine.APP_ASSET_URLS.filter((url) =>
    url.startsWith('/images/')
  )) {
    assert.ok(await staged.match(imagePath), `${imagePath} should be staged`);
  }
  assert.equal(
    await (await staged.match('/_next/static/media/shared.woff2')).text(),
    'cached-font'
  );

  await OfflinePackageEngine.commitAppAssetStage();
  assert.equal(
    await (
      await activeCache.match('/_next/static/chunks/shared.js')
    ).text(),
    'cached-shared-js'
  );
  assert.equal(
    await (
      await activeCache.match('/_next/static/chunks/new.js')
    ).text(),
    'fresh:/_next/static/chunks/new.js'
  );
  assert.equal(
    (await activeCache.match('/images/male-ruku.jpg')).headers.get(
      'content-type'
    ),
    'image/jpeg'
  );

  requestedPaths.length = 0;
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/') {
      return new Response(html, {
        headers: { 'content-type': 'text/html' },
      });
    }
    throw new Error(`Unexpected repeat asset request: ${pathname}`);
  };
  await OfflinePackageEngine.preCacheAppAssets();
  assert.deepEqual(requestedPaths, ['/']);
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount
  );
  await OfflinePackageEngine.commitAppAssetStage();
});

test('offline download reuses service-worker assets and fetches only missing or corrupt resources', async (t) => {
  const html =
    '<html><body><script src="/_next/static/chunks/current.js"></script></body></html>';
  const serviceWorkerCache = createMemoryCache([
    ['/', new Response(html, { headers: { 'content-type': 'text/html' } })],
    ...OfflinePackageEngine.APP_ASSET_URLS.filter((url) => url !== '/').map(
      (url) => [
        url,
        url === '/images/male-ruku.jpg'
          ? new Response('', { headers: { 'content-type': 'image/jpeg' } })
          : responseForAsset(url, `cached:${url}`),
      ]
    ),
    [
      '/_next/static/chunks/current.js',
      responseForAsset('/current.js', 'cached-current-js'),
    ],
  ]);
  const activeCache = createMemoryCache();
  const cacheBuckets = installOfflineTestGlobals(activeCache);
  cacheBuckets.set(OFFLINE_SHELL_CACHE_NAME, serviceWorkerCache);
  const originalDbName = OfflinePackageEngine.DB_NAME;
  OfflinePackageEngine.DB_NAME = `qadr-shell-cache-${Date.now()}`;
  OfflinePackageEngine.dbPromise = null;
  t.after(async () => {
    const db = await OfflinePackageEngine.openDB();
    db?.close();
    OfflinePackageEngine.dbPromise = null;
    OfflinePackageEngine.DB_NAME = originalDbName;
    OfflinePackageEngine.cachedKeySet.clear();
  });
  global.document = { documentElement: { outerHTML: html } };
  await OfflinePackageEngine.syncIndexFromStorage();
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount - 1
  );
  const requestedPaths = [];
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/') {
      return new Response(html, {
        headers: { 'content-type': 'text/html' },
      });
    }
    return responseForAsset(pathname, `fresh:${pathname}`);
  };

  await OfflinePackageEngine.preCacheAppAssets();
  assert.deepEqual(requestedPaths, ['/', '/images/male-ruku.jpg']);
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount
  );
  await OfflinePackageEngine.commitAppAssetStage();

  await activeCache.delete('/images/male-ruku.jpg');
  await serviceWorkerCache.delete('/images/male-ruku.jpg');
  requestedPaths.length = 0;
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/') {
      return new Response(html, {
        headers: { 'content-type': 'text/html' },
      });
    }
    if (pathname === '/images/male-ruku.jpg') {
      return responseForAsset(pathname, `restored:${pathname}`);
    }
    throw new Error(`Unexpected repeat asset request: ${pathname}`);
  };
  await OfflinePackageEngine.preCacheAppAssets();
  assert.deepEqual(requestedPaths, ['/', '/images/male-ruku.jpg']);
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount
  );
  await OfflinePackageEngine.commitAppAssetStage();

  requestedPaths.length = 0;
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/') {
      return new Response(html, {
        headers: { 'content-type': 'text/html' },
      });
    }
    throw new Error(`Unexpected repeated asset request: ${pathname}`);
  };
  await OfflinePackageEngine.preCacheAppAssets();
  assert.deepEqual(requestedPaths, ['/']);
});

test('verified package progress and manifest survive repeated storage rehydration', async (t) => {
  installOfflineTestGlobals(createMemoryCache());
  const originalDbName = OfflinePackageEngine.DB_NAME;
  OfflinePackageEngine.DB_NAME = `qadr-package-reopen-${Date.now()}`;
  OfflinePackageEngine.dbPromise = null;
  const html =
    '<html><body><script src="/_next/static/chunks/app.js"></script></body></html>';
  const assetEntries = OfflinePackageEngine.APP_ASSET_URLS.map((url) => [
    url,
    url === '/'
      ? new Response(html, { headers: { 'content-type': 'text/html' } })
      : responseForAsset(url, `cached:${url}`),
  ]);
  const activeCache = createMemoryCache([
    ...assetEntries,
    [
      '/_next/static/chunks/app.js',
      responseForAsset('/app.js', 'cached-app-js'),
    ],
  ]);
  const cacheBuckets = new Map([
    [OfflinePackageEngine.ASSET_CACHE_BUCKET, activeCache],
    [OFFLINE_SHELL_CACHE_NAME, createMemoryCache()],
  ]);
  global.caches = {
    async open(name) {
      if (!cacheBuckets.has(name)) cacheBuckets.set(name, createMemoryCache());
      return cacheBuckets.get(name);
    },
    async delete(name) {
      return cacheBuckets.delete(name);
    },
  };
  global.document = { documentElement: { outerHTML: html } };
  t.after(async () => {
    const db = await OfflinePackageEngine.openDB();
    db?.close();
    OfflinePackageEngine.dbPromise = null;
    OfflinePackageEngine.DB_NAME = originalDbName;
    OfflinePackageEngine.cachedKeySet.clear();
  });

  const metadata = [];
  const paraAyahs = Array.from({ length: 30 }, () => []);
  for (let number = 1; number <= 114; number++) {
    const juz = ((number - 1) % 30) + 1;
    const names = {
      arabicName: `سورة ${number}`,
      englishName: `Surah ${number}`,
      banglaName: `সূরা ${number}`,
    };
    const ayah = {
      numberInSurah: 1,
      juz,
      arabic: `آية ${number}`,
      bangla: `আয়াত ${number}`,
      english: `Ayah ${number}`,
      transliteration: `Ayah ${number}`,
    };
    metadata.push({
      number,
      name: names.arabicName,
      englishName: names.englishName,
      banglaName: names.banglaName,
      numberOfAyahs: 1,
      revelationType: 'মাক্কী',
    });
    assert.equal(
      await OfflinePackageEngine.putQuranRecord(`surah_${number}`, {
        number,
        ...names,
        revelationType: 'মাক্কী',
        numberOfAyahs: 1,
        ayahs: [ayah],
      }),
      true
    );
    paraAyahs[juz - 1].push({
      number,
      numberInSurah: 1,
      surahNumber: number,
      surahArabic: names.arabicName,
      surahEnglish: names.englishName,
      surahBangla: names.banglaName,
      arabic: ayah.arabic,
      bangla: ayah.bangla,
      english: ayah.english,
      transliteration: ayah.transliteration,
    });
  }
  assert.equal(
    await OfflinePackageEngine.putQuranRecord('surah_meta_list', metadata),
    true
  );
  for (let para = 1; para <= 30; para++) {
    assert.equal(
      await OfflinePackageEngine.putQuranRecord(`juz_${para}`, {
        para,
        ayahs: paraAyahs[para - 1],
      }),
      true
    );
  }
  assert.equal(
    OfflinePackageEngine.isValidQuranRecord('surah_meta_list', metadata),
    true
  );
  for (let number = 1; number <= 114; number++) {
    assert.equal(
      OfflinePackageEngine.isValidQuranRecord(
        `surah_${number}`,
        await OfflinePackageEngine.getQuranRecord(`surah_${number}`)
      ),
      true
    );
  }
  for (let para = 1; para <= 30; para++) {
    assert.equal(
      OfflinePackageEngine.isValidQuranRecord(
        `juz_${para}`,
        await OfflinePackageEngine.getQuranRecord(`juz_${para}`)
      ),
      true
    );
  }
  await OfflinePackageEngine.checkpointResource(
    'package:complete',
    'Application',
    'completed'
  );

  for (let reopen = 0; reopen < 5; reopen++) {
    await OfflinePackageEngine.syncIndexFromStorage();
    await OfflinePackageEngine.initializeDownloadManifest();
    assert.equal(await verifyCompleteQuranPackage(), true);
    const stats = OfflinePackageEngine.getProgressStats();
    assert.equal(stats.percent, 100);
    assert.equal(stats.isComplete, true);

    const manifest = await OfflinePackageEngine.getDownloadManifest();
    assert.equal(manifest.some((record) => record.id === 'package:complete'), false);
    assert.equal(
      manifest.every((record) => record.status === 'completed'),
      true
    );
    const db = await OfflinePackageEngine.openDB();
    db.close();
    OfflinePackageEngine.dbPromise = null;
  }

  const requestedPaths = [];
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/') {
      return new Response(html, {
        headers: { 'content-type': 'text/html' },
      });
    }
    throw new Error(`Unexpected repeat package asset request: ${pathname}`);
  };
  await OfflinePackageEngine.preCacheAppAssets();
  assert.deepEqual(requestedPaths, ['/']);
  await OfflinePackageEngine.commitAppAssetStage();
  await OfflinePackageEngine.syncIndexFromStorage();
  await OfflinePackageEngine.initializeDownloadManifest();
  assert.equal(await verifyCompleteQuranPackage(), true);
  assert.equal(OfflinePackageEngine.getProgressStats().percent, 100);
  assert.equal(OfflinePackageEngine.getProgressStats().isComplete, true);
});

test('staged assets resume after an interrupted request without re-downloading completed assets', async () => {
  const html =
    '<html><head><link href="/_next/static/css/resume.css"></head><body><script src="/_next/static/chunks/resume.js"></script></body></html>';
  const cache = createMemoryCache([
    ['/', new Response('<html><body>previous-shell</body></html>')],
    [
      '/_next/static/chunks/resume.js',
      responseForAsset('/resume.js', 'cached-script'),
    ],
    ...OfflinePackageEngine.APP_ASSET_URLS.filter((url) => url !== '/').map(
      (url) => [url, responseForAsset(url, `cached:${url}`)]
    ),
  ]);
  const cacheBuckets = installOfflineTestGlobals(cache);
  global.document = { documentElement: { outerHTML: html } };
  let interrupted = true;
  const requestedPaths = [];
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requestedPaths.push(pathname);
    if (pathname === '/') {
      return new Response(html, {
        headers: { 'content-type': 'text/html' },
      });
    }
    if (pathname.endsWith('.css') && interrupted) {
      return new Response('temporarily unavailable', { status: 503 });
    }
    return responseForAsset(pathname, `fresh:${pathname}`);
  };

  await assert.rejects(
    OfflinePackageEngine.preCacheAppAssets(),
    /Could not save 1 required app asset/
  );
  const stage = cacheBuckets.get('salah-qada-full-pkg-staging-v1');
  assert.ok(await stage.match('/'));
  assert.equal(await (await cache.match('/')).text(), '<html><body>previous-shell</body></html>');
  assert.deepEqual(requestedPaths, [
    '/',
    '/_next/static/css/resume.css',
    '/_next/static/css/resume.css',
    '/_next/static/css/resume.css',
  ]);

  interrupted = false;
  requestedPaths.length = 0;
  await OfflinePackageEngine.preCacheAppAssets();
  assert.deepEqual(requestedPaths, ['/', '/_next/static/css/resume.css']);
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount
  );
  await OfflinePackageEngine.commitAppAssetStage();
  assert.equal(await (await cache.match('/')).text(), html);
});

test('download checkpoints reconcile against actual IndexedDB Quran records', async () => {
  installOfflineTestGlobals(createMemoryCache());
  OfflinePackageEngine.dbPromise = null;
  const surah = {
    number: 1,
    arabicName: 'الفاتحة',
    englishName: 'Al-Fatihah',
    banglaName: 'আল-ফাতিহা',
    revelationType: 'মাক্কী',
    numberOfAyahs: 1,
    ayahs: [
      {
        numberInSurah: 1,
        juz: 1,
        arabic: 'بِسْمِ اللَّهِ',
        bangla: 'পরম করুণাময়',
        english: 'In the name of Allah',
        transliteration: 'Bismillah',
      },
    ],
  };
  await OfflinePackageEngine.checkpointResource(
    'quran:surah_1',
    'Quran',
    'completed'
  );
  await OfflinePackageEngine.reconcileDownloadManifest();
  let manifest = await OfflinePackageEngine.getDownloadManifest();
  assert.equal(manifest.find((item) => item.id === 'quran:surah_1').status, 'pending');

  assert.equal(await OfflinePackageEngine.putQuranRecord('surah_1', surah), true);
  await OfflinePackageEngine.reconcileDownloadManifest();
  manifest = await OfflinePackageEngine.getDownloadManifest();
  assert.equal(manifest.find((item) => item.id === 'quran:surah_1').status, 'completed');
});

test('offline download stages current assets and promotes the shell last', async () => {
  const oldHtml = '<html><body>previous-build</body></html>';
  const currentHtml =
    '<html><head><link href="/_next/static/css/current.css"></head><body><script src="/_next/static/chunks/current.js"></script></body></html>';
  const cache = createMemoryCache([['/', new Response(oldHtml)]]);
  const requests = [];
  const cacheBuckets = installOfflineTestGlobals(cache);
  global.fetch = async (url, options) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    requests.push({ pathname, options });
    if (pathname === '/') return new Response(currentHtml);
    if (pathname.endsWith('.css')) {
      return new Response(
        '@font-face{src:url(/_next/static/media/qadr.woff2)}',
        { headers: { 'content-type': 'text/css' } }
      );
    }
    return responseForAsset(pathname, `fresh:${pathname}`);
  };

  await OfflinePackageEngine.preCacheAppAssets();

  assert.equal(await (await cache.match('/')).text(), oldHtml);
  const stage = cacheBuckets.get('salah-qada-full-pkg-staging-v1');
  assert.equal(await (await stage.match('/')).text(), currentHtml);
  assert.equal(
    await (await stage.match('/_next/static/chunks/current.js')).text(),
    'fresh:/_next/static/chunks/current.js'
  );
  assert.equal(
    await (
      await stage.match('/_next/static/media/qadr.woff2')
    ).text(),
    'fresh:/_next/static/media/qadr.woff2'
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
    requests.some(
      (request) => request.pathname === '/_next/static/media/qadr.woff2'
    ),
    true
  );
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount
  );
  await OfflinePackageEngine.commitAppAssetStage();
  assert.equal(await (await cache.match('/')).text(), currentHtml);
  assert.equal(
    await (
      await cacheBuckets.get(OFFLINE_SHELL_CACHE_NAME).match('/')
    ).text(),
    currentHtml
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
  const cacheBuckets = installOfflineTestGlobals(cache);
  global.fetch = async (url) => {
    const pathname = new URL(url, 'https://qadr.test').pathname;
    if (pathname === '/') return new Response(currentHtml);
    if (pathname === '/_next/static/css/current.css') {
      return new Response('unavailable', { status: 503 });
    }
    return responseForAsset(pathname, `fresh:${pathname}`);
  };

  await assert.rejects(
    OfflinePackageEngine.preCacheAppAssets(),
    /Could not save 1 required app asset/
  );

  assert.equal(
    await (await cache.match('/')).text(),
    '<html><body>old-shell</body></html>'
  );
  assert.equal(
    await (await cache.match('/_next/static/css/current.css')).text(),
    staleCss
  );
  assert.equal(
    OfflinePackageEngine.cachedAssetsCount,
    OfflinePackageEngine.expectedAssetsCount - 1
  );
  assert.equal(OfflinePackageEngine.getProgressStats().isComplete, false);
  assert.equal(
    await cacheBuckets.get(OFFLINE_SHELL_CACHE_NAME).match('/'),
    undefined
  );
});

test('a failed latest-shell request leaves the active offline shell untouched', async () => {
  const oldHtml = '<html><body>installed-shell</body></html>';
  const cache = createMemoryCache([['/', new Response(oldHtml)]]);
  installOfflineTestGlobals(cache);
  global.fetch = async () => {
    throw new Error('network unavailable');
  };

  await assert.rejects(
    OfflinePackageEngine.preCacheAppAssets(),
    /latest app shell could not be fetched/
  );
  assert.equal(await (await cache.match('/')).text(), oldHtml);
  assert.equal(OfflinePackageEngine.getProgressStats().isComplete, false);
});

test('service worker cleanup only removes older owned cache versions', async () => {
  const names = [
    'salah-qada-offline-v1',
    'salah-qada-offline-v2',
    'salah-qada-offline-v3',
    'salah-qada-offline-v4',
    'salah-qada-runtime-v0',
    'salah-qada-runtime-v1',
    'salah-qada-runtime-v2',
    'salah-qada-runtime-v3',
    'salah-qada-offline-install-v1',
    'salah-qada-offline-install-v2',
    'salah-qada-offline-install-v3',
    'salah-qada-offline-install-v4',
    'salah-qada-full-pkg-v1',
    'salah-qada-full-pkg-staging-v1',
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
    'salah-qada-offline-v2',
    'salah-qada-runtime-v0',
    'salah-qada-runtime-v1',
    'salah-qada-offline-install-v1',
    'salah-qada-offline-install-v2',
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
        ? new Response(freshShell, {
            headers: { 'content-type': 'text/html' },
          })
        : responseForAsset(url, `fresh:${url}`),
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
  assert.equal(cacheBuckets.has('salah-qada-offline-install-v3'), false);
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
  assert.equal(cacheBuckets.has('salah-qada-offline-install-v3'), false);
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

test('service worker does not cache unverified navigation HTML over the installed shell', async () => {
  const installedShell = '<html>verified-build</html>';
  const listeners = new Map();
  const shellCache = createMemoryCache([
    ['/', new Response(installedShell)],
  ]);
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: { async claim() {} },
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
    caches: {
      async open() {
        return shellCache;
      },
    },
    fetch: async () => new Response('<html>unverified-build</html>'),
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

  assert.equal(await (await responsePromise).text(), '<html>unverified-build</html>');
  assert.equal(await (await shellCache.match('/')).text(), installedShell);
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

test('service worker serves every package image without a network connection', async () => {
  const listeners = new Map();
  const imagePaths = OfflinePackageEngine.APP_ASSET_URLS.filter((url) =>
    url.startsWith('/images/')
  );
  let networkRequests = 0;
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: { async claim() {} },
    addEventListener(name, callback) {
      listeners.set(name, callback);
    },
  };
  const cachesMock = {
    async open(name) {
      return {
        async match(request) {
          if (
            name === 'salah-qada-full-pkg-v1' &&
            imagePaths.includes(new URL(request.url).pathname)
          ) {
            return responseForAsset(
              request.url,
              `cached:${new URL(request.url).pathname}`
            );
          }
          return undefined;
        },
        async put() {},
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
      networkRequests += 1;
      throw new Error('offline');
    },
    URL,
    Request,
    Response,
    console: { warn() {}, error() {} },
  });

  for (const imagePath of imagePaths) {
    let responsePromise;
    listeners.get('fetch')({
      request: new Request(`https://qadr.test${imagePath}`),
      respondWith(promise) {
        responsePromise = promise;
      },
    });
    assert.equal(
      await (await responsePromise).text(),
      `cached:${imagePath}`
    );
  }
  assert.equal(networkRequests, 0);
});

test('service worker does not prefer a stale package manifest over the new shell', async () => {
  const listeners = new Map();
  const manifests = {
    'salah-qada-full-pkg-v1': responseForAsset(
      '/manifest.json',
      JSON.stringify({ source: 'stale-package' })
    ),
    'salah-qada-offline-v3': responseForAsset(
      '/manifest.json',
      JSON.stringify({ source: 'current-shell' })
    ),
  };
  const self = {
    location: { origin: 'https://qadr.test' },
    clients: { async claim() {} },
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
    caches: {
      async open(name) {
        return {
          async match(request) {
            return new URL(request.url).pathname === '/manifest.json'
              ? manifests[name]?.clone()
              : undefined;
          },
        };
      },
    },
    fetch: async () => {
      throw new Error('The promoted shell should satisfy this request.');
    },
    URL,
    Request,
    Response,
    console: { warn() {}, error() {} },
  });

  let responsePromise;
  listeners.get('fetch')({
    request: new Request('https://qadr.test/manifest.json'),
    respondWith(promise) {
      responsePromise = promise;
    },
  });

  assert.deepEqual(await (await responsePromise).json(), {
    source: 'current-shell',
  });
});
