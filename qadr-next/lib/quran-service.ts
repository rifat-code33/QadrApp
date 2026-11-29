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

export function setQuranCache<T>(key: string, data: T): void {
  safeLocalStorageSet(QURAN_CACHE_PREFIX + key, JSON.stringify(data));
  OfflinePackageEngine.putQuranRecord(key, data).catch(() => {});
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
        setQuranCache(cacheKey, updated);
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

  setQuranCache(cacheKey, bundle);
  return bundle;
}

export async function fetchSurahMetadataList(): Promise<SurahMeta[]> {
  const cachedMeta = await getQuranCacheAsync<SurahMeta[]>('surah_meta_list');
  if (Array.isArray(cachedMeta) && cachedMeta.length === 114) {
    return cachedMeta;
  }

  try {
    const resp = await fetch(`${QURAN_API_BASE}/surah`);
    if (resp.ok) {
      const json = await resp.json();
      const data = (json?.data || []) as AlquranSurahDto[];
      const list: SurahMeta[] = data.map((s) => ({
        number: s.number,
        name: s.name,
        englishName: s.englishName,
        banglaName: SURAH_NAMES_BN[s.number] || s.englishName,
        numberOfAyahs: s.numberOfAyahs,
        revelationType: s.revelationType === 'Meccan' ? 'মাক্কী' : 'মাদানী',
      }));
      if (list.length > 0) {
        setQuranCache('surah_meta_list', list);
        return list;
      }
    }
  } catch {
    // Fallback below
  }

  return Object.keys(SURAH_NAMES_BN).map((k) => {
    const num = Number(k);
    return {
      number: num,
      name: '',
      englishName: `Surah ${num}`,
      banglaName: SURAH_NAMES_BN[num],
      numberOfAyahs: num >= 78 ? 10 : 50,
      revelationType: 'মাক্কী',
    };
  });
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
        setQuranCache(cacheKey, updated);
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

  setQuranCache(cacheKey, bundle);
  return bundle;
}
