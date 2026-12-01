import {
  DEFAULT_QURAN_READER_PREFS,
  QURAN_API_BASE,
  QURAN_BOOKMARKS_KEY,
  QURAN_CACHE_PREFIX,
  QURAN_LAST_READ_KEY,
  QURAN_NOTES_KEY,
  QURAN_READER_PREFS_KEY,
  SURAH_NAMES_BN,
} from './constants';
import { OfflinePackageEngine } from './offline-package';
import type {
  ParaBundle,
  QuranBookmark,
  QuranLastRead,
  QuranNote,
  QuranReaderPrefs,
  SurahBundle,
  SurahMeta,
  UiLanguage,
} from './types';
import { safeLocalStorageGet, safeLocalStorageSet } from './utils';

interface AlquranAyahDto {
  number?: number;
  numberInSurah: number;
  juz?: number;
  text?: string;
  surah?: {
    number?: number;
    name?: string;
    englishName?: string;
  };
}

interface AlquranSurahDto {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  revelationType: string;
}

function isValidSurahMetadata(value: unknown): value is SurahMeta[] {
  if (!Array.isArray(value) || value.length !== 114) return false;
  const numbers = new Set<number>();
  return value.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const meta = item as Partial<SurahMeta>;
    if (
      !Number.isSafeInteger(meta.number) ||
      (meta.number ?? 0) < 1 ||
      (meta.number ?? 0) > 114 ||
      typeof meta.name !== 'string' ||
      typeof meta.englishName !== 'string' ||
      typeof meta.banglaName !== 'string' ||
      !Number.isSafeInteger(meta.numberOfAyahs) ||
      (meta.numberOfAyahs ?? 0) < 1 ||
      (meta.numberOfAyahs ?? 0) > 286 ||
      (meta.revelationType !== 'মাক্কী' &&
        meta.revelationType !== 'মাদানী') ||
      numbers.has(meta.number as number)
    ) {
      return false;
    }
    numbers.add(meta.number as number);
    return true;
  });
}

function isValidApiSurah(value: unknown): value is AlquranSurahDto {
  if (!value || typeof value !== 'object') return false;
  const surah = value as Partial<AlquranSurahDto>;
  return (
    Number.isSafeInteger(surah.number) &&
    (surah.number ?? 0) >= 1 &&
    (surah.number ?? 0) <= 114 &&
    typeof surah.name === 'string' &&
    typeof surah.englishName === 'string' &&
    Number.isSafeInteger(surah.numberOfAyahs) &&
    (surah.numberOfAyahs ?? 0) >= 1 &&
    (surah.numberOfAyahs ?? 0) <= 286 &&
    (surah.revelationType === 'Meccan' ||
      surah.revelationType === 'Medinan')
  );
}

export async function setQuranCache<T>(
  key: string,
  data: T
): Promise<boolean> {
  const serialized = JSON.stringify(data);
  const savedToLocalStorage =
    serialized !== undefined &&
    safeLocalStorageSet(QURAN_CACHE_PREFIX + key, serialized);
  if (savedToLocalStorage) OfflinePackageEngine.cachedKeySet.add(key);
  const savedToIndexedDB = await OfflinePackageEngine.putQuranRecord(key, data);
  return savedToLocalStorage || savedToIndexedDB;
}

export function getQuranCache<T>(key: string): T | null {
  try {
    const raw = safeLocalStorageGet(QURAN_CACHE_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function getQuranCacheAsync<T>(key: string): Promise<T | null> {
  const localHit = getQuranCache<T>(key);
  if (localHit) return localHit;
  try {
    const idbHit = await OfflinePackageEngine.getQuranRecord<T>(key);
    if (idbHit) return idbHit;
  } catch {
    // Ignore IDB errors
  }
  return null;
}

export function loadQuranReaderPrefs(): QuranReaderPrefs {
  try {
    const raw = safeLocalStorageGet(QURAN_READER_PREFS_KEY);
    if (raw) {
      return {
        ...DEFAULT_QURAN_READER_PREFS,
        ...(JSON.parse(raw) as Partial<QuranReaderPrefs>),
      };
    }
  } catch {
    // Fallback to defaults
  }
  return { ...DEFAULT_QURAN_READER_PREFS };
}

export function saveQuranReaderPrefs(prefs: QuranReaderPrefs): void {
  safeLocalStorageSet(QURAN_READER_PREFS_KEY, JSON.stringify(prefs));
}

export function getQuranBookmarks(): QuranBookmark[] {
  try {
    const raw = safeLocalStorageGet(QURAN_BOOKMARKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as QuranBookmark[]) : [];
  } catch {
    return [];
  }
}

export function saveQuranBookmarksList(list: QuranBookmark[]): void {
  safeLocalStorageSet(
    QURAN_BOOKMARKS_KEY,
    JSON.stringify(Array.isArray(list) ? list : [])
  );
}

export function getQuranNotesMap(): Record<string, QuranNote> {
  try {
    const raw = safeLocalStorageGet(QURAN_NOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, QuranNote>)
      : {};
  } catch {
    return {};
  }
}

export function saveQuranNotesMap(mapObj: Record<string, QuranNote>): void {
  safeLocalStorageSet(QURAN_NOTES_KEY, JSON.stringify(mapObj));
}

export function getQuranLastRead(): QuranLastRead | null {
  try {
    const raw = safeLocalStorageGet(QURAN_LAST_READ_KEY);
    return raw ? (JSON.parse(raw) as QuranLastRead) : null;
  } catch {
    return null;
  }
}

export function saveQuranLastReadStorage(payload: QuranLastRead): void {
  safeLocalStorageSet(QURAN_LAST_READ_KEY, JSON.stringify(payload));
}

export async function fetchVerifiedParaBundle(
  paraNum: number,
  lang: UiLanguage = 'bn'
): Promise<ParaBundle> {
  const cacheKey = `juz_${paraNum}`;
  const cached = await getQuranCacheAsync<ParaBundle>(cacheKey);
  const needsEnglishTranslation =
    lang === 'en' &&
    cached &&
    Array.isArray(cached.ayahs) &&
    cached.ayahs.length > 0 &&
    !cached.ayahs[0].english;

  if (
    cached &&
    Array.isArray(cached.ayahs) &&
    cached.ayahs.length > 0 &&
    !needsEnglishTranslation
  ) {
    return cached;
  }

  if (needsEnglishTranslation && cached) {
    try {
      const enResp = await fetch(`${QURAN_API_BASE}/juz/${paraNum}/en.sahih`);
      if (enResp.ok) {
        const enJson = await enResp.json();
        const enAyahs = (enJson?.data?.ayahs || []) as AlquranAyahDto[];
        const updated: ParaBundle = {
          ...cached,
          ayahs: cached.ayahs.map((item, i) => ({
            ...item,
            english: enAyahs[i]?.text || '',
          })),
        };
        await setQuranCache(cacheKey, updated);
        return updated;
      }
    } catch {
      // Return cached data if offline
    }
    return cached;
  }

  const [arResp, bnResp, trResp, enResp] = await Promise.all([
    fetch(`${QURAN_API_BASE}/juz/${paraNum}/quran-uthmani`),
    fetch(`${QURAN_API_BASE}/juz/${paraNum}/bn.bengali`),
    fetch(`${QURAN_API_BASE}/juz/${paraNum}/en.transliteration`),
    fetch(`${QURAN_API_BASE}/juz/${paraNum}/en.sahih`).catch(() => null),
  ]);

  if (!arResp.ok || !bnResp.ok || !trResp.ok) {
    throw new Error('Failed to fetch verified Para data');
  }

  const [arJson, bnJson, trJson, enJson] = await Promise.all([
    arResp.json(),
    bnResp.json(),
    trResp.json(),
    enResp && enResp.ok ? enResp.json() : Promise.resolve(null),
  ]);

  const arAyahs = (arJson?.data?.ayahs || []) as AlquranAyahDto[];
  const bnAyahs = (bnJson?.data?.ayahs || []) as AlquranAyahDto[];
  const trAyahs = (trJson?.data?.ayahs || []) as AlquranAyahDto[];
  const enAyahs = (enJson?.data?.ayahs || []) as AlquranAyahDto[];

  const bundle: ParaBundle = {
    para: paraNum,
    ayahs: arAyahs.map((item, i) => {
      const surahNumber = item.surah?.number || 1;
      return {
        number: item.number || i + 1,
        numberInSurah: item.numberInSurah,
        surahNumber,
        surahArabic: item.surah?.name || '',
        surahEnglish: item.surah?.englishName || '',
        surahBangla:
          SURAH_NAMES_BN[surahNumber] || item.surah?.englishName || '',
        arabic: item.text || '',
        bangla: bnAyahs[i]?.text || '',
        english: enAyahs[i]?.text || '',
        transliteration: trAyahs[i]?.text || '',
      };
    }),
  };

  await setQuranCache(cacheKey, bundle);
  return bundle;
}

export async function fetchSurahMetadataList(): Promise<SurahMeta[]> {
  const cachedMeta = await getQuranCacheAsync<unknown>('surah_meta_list');
  if (isValidSurahMetadata(cachedMeta)) {
    return cachedMeta;
  }

  const response = await fetch(`${QURAN_API_BASE}/surah`);
  if (!response.ok) {
    throw new Error('Surah directory could not be loaded.');
  }

  const json: unknown = await response.json();
  const data =
    json && typeof json === 'object' && 'data' in json
      ? json.data
      : null;
  if (
    !Array.isArray(data) ||
    data.length !== 114 ||
    !data.every(isValidApiSurah)
  ) {
    throw new Error('Surah directory response was incomplete or invalid.');
  }
  const list: SurahMeta[] = data.map((surah) => ({
    number: surah.number,
    name: surah.name,
    englishName: surah.englishName,
    banglaName: SURAH_NAMES_BN[surah.number] || '',
    numberOfAyahs: surah.numberOfAyahs,
    revelationType: surah.revelationType === 'Meccan' ? 'মাক্কী' : 'মাদানী',
  }));
  if (!isValidSurahMetadata(list)) {
    throw new Error('Surah directory response was incomplete or invalid.');
  }
  await setQuranCache('surah_meta_list', list);
  return list;
}

export async function fetchVerifiedSurahBundle(
  surahNum: number,
  lang: UiLanguage = 'bn'
): Promise<SurahBundle> {
  const cacheKey = `surah_${surahNum}`;
  const cached = await getQuranCacheAsync<SurahBundle>(cacheKey);
  const needsEnglishTranslation =
    lang === 'en' &&
    cached &&
    Array.isArray(cached.ayahs) &&
    cached.ayahs.length > 0 &&
    !cached.ayahs[0].english;

  if (
    cached &&
    Array.isArray(cached.ayahs) &&
    cached.ayahs.length > 0 &&
    !needsEnglishTranslation
  ) {
    return cached;
  }

  if (needsEnglishTranslation && cached) {
    try {
      const enResp = await fetch(
        `${QURAN_API_BASE}/surah/${surahNum}/en.sahih`
      );
      if (enResp.ok) {
        const enJson = await enResp.json();
        const enAyahs = (enJson?.data?.ayahs || []) as AlquranAyahDto[];
        const updated: SurahBundle = {
          ...cached,
          ayahs: cached.ayahs.map((item, i) => ({
            ...item,
            english: enAyahs[i]?.text || '',
          })),
        };
        await setQuranCache(cacheKey, updated);
        return updated;
      }
    } catch {
      // Return cached offline
    }
    return cached;
  }

  const [arResp, bnResp, trResp, enResp] = await Promise.all([
    fetch(`${QURAN_API_BASE}/surah/${surahNum}/quran-uthmani`),
    fetch(`${QURAN_API_BASE}/surah/${surahNum}/bn.bengali`),
    fetch(`${QURAN_API_BASE}/surah/${surahNum}/en.transliteration`),
    fetch(`${QURAN_API_BASE}/surah/${surahNum}/en.sahih`).catch(() => null),
  ]);

  if (!arResp.ok || !bnResp.ok || !trResp.ok) {
    throw new Error('Failed to fetch verified Surah data');
  }

  const [arJson, bnJson, trJson, enJson] = await Promise.all([
    arResp.json(),
    bnResp.json(),
    trResp.json(),
    enResp && enResp.ok ? enResp.json() : Promise.resolve(null),
  ]);

  const arData = arJson?.data || {};
  const arAyahs = (arData.ayahs || []) as AlquranAyahDto[];
  const bnAyahs = (bnJson?.data?.ayahs || []) as AlquranAyahDto[];
  const trAyahs = (trJson?.data?.ayahs || []) as AlquranAyahDto[];
  const enAyahs = (enJson?.data?.ayahs || []) as AlquranAyahDto[];

  const bundle: SurahBundle = {
    number: surahNum,
    arabicName: arData.name || '',
    englishName: arData.englishName || '',
    banglaName: SURAH_NAMES_BN[surahNum] || arData.englishName || '',
    revelationType:
      arData.revelationType === 'Meccan' ? 'মাক্কী' : 'মাদানী',
    numberOfAyahs: arData.numberOfAyahs || arAyahs.length,
    ayahs: arAyahs.map((item, i) => ({
      numberInSurah: item.numberInSurah,
      juz: item.juz || 1,
      arabic: item.text || '',
      bangla: bnAyahs[i]?.text || '',
      english: enAyahs[i]?.text || '',
      transliteration: trAyahs[i]?.text || '',
    })),
  };

  await setQuranCache(cacheKey, bundle);
  return bundle;
}
