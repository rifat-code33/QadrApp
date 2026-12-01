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
  if (!OfflinePackageEngine.isValidQuranRecord(key, data)) return false;
  const savedToIndexedDB = await OfflinePackageEngine.putQuranRecord(key, data);
  if (savedToIndexedDB) return true;

  const serialized = JSON.stringify(data);
  if (key !== 'surah_meta_list') return false;
  const savedToLocalStorage =
    serialized !== undefined &&
    safeLocalStorageSet(QURAN_CACHE_PREFIX + key, serialized);
  if (savedToLocalStorage) OfflinePackageEngine.cachedKeySet.add(key);
  return savedToLocalStorage;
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
  try {
    const idbHit = await OfflinePackageEngine.getQuranRecord<T>(key);
    if (idbHit) return idbHit;
  } catch {
    // Ignore IDB errors
  }
  return getQuranCache<T>(key);
}

async function readJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  const contentLength = Number(response.headers.get('content-length'));
  OfflinePackageEngine.recordDownloadedBytes(
    Number.isFinite(contentLength) && contentLength > 0
      ? contentLength
      : new TextEncoder().encode(text).byteLength
  );
  return JSON.parse(text) as unknown;
}

function getResponseData(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || !('data' in value)) return null;
  const data = value.data;
  return data && typeof data === 'object' && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : null;
}

function getResponseAyahs(value: unknown): AlquranAyahDto[] {
  const data = getResponseData(value);
  return data && Array.isArray(data.ayahs)
    ? (data.ayahs as AlquranAyahDto[])
    : [];
}

function compactAyahs(ayahs: AlquranAyahDto[]): AlquranAyahDto[] {
  return ayahs.map((ayah) => ({
    number: ayah.number,
    numberInSurah: ayah.numberInSurah,
    juz: ayah.juz,
    text: ayah.text,
    ...(ayah.surah
      ? {
          surah: {
            number: ayah.surah.number,
            name: ayah.surah.name,
            englishName: ayah.surah.englishName,
          },
        }
      : {}),
  }));
}

async function fetchEditionAyahs(
  url: string,
  signal?: AbortSignal
): Promise<AlquranAyahDto[]> {
  const response = await fetchQuranResponse(url, signal);
  return compactAyahs(getResponseAyahs(await readJsonResponse(response)));
}

async function fetchQuranResponse(
  url: string,
  signal?: AbortSignal
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (signal?.aborted) {
      throw new DOMException('The Quran request was aborted.', 'AbortError');
    }
    let response: Response | null = null;
    try {
      response = await fetch(url, { signal });
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = error;
    }
    if (response) {
      if (response.ok) return response;
      lastError = new Error(`Quran request failed (${response.status}).`);
      if (response.status < 500 && response.status !== 429) break;
    }
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('A Quran resource could not be fetched.');
}

function getApiSurahs(value: unknown): AlquranSurahDto[] {
  if (!value || typeof value !== 'object' || !('data' in value)) return [];
  return Array.isArray(value.data)
    ? (value.data as AlquranSurahDto[])
    : [];
}

function areAlignedAyahEditions(editions: AlquranAyahDto[][]): boolean {
  const first = editions[0];
  if (
    !first?.length ||
    editions.some(
      (edition) => !Array.isArray(edition) || edition.length !== first.length
    )
  ) {
    return false;
  }
  return first.every((ayah, index) => {
    if (
      !ayah ||
      typeof ayah !== 'object' ||
      !Number.isSafeInteger(ayah.numberInSurah) ||
      ayah.numberInSurah < 1 ||
      typeof ayah.text !== 'string' ||
      !ayah.text.trim()
    ) {
      return false;
    }
    return editions.every((edition) => {
      const editionAyah = edition[index];
      if (!editionAyah || typeof editionAyah !== 'object') return false;
      return (
        Number.isSafeInteger(editionAyah.numberInSurah) &&
        editionAyah.numberInSurah === ayah.numberInSurah &&
        typeof editionAyah.text === 'string' &&
        Boolean(editionAyah.text.trim())
      );
    });
  });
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

async function buildParaBundleFromCachedSurahs(
  paraNum: number
): Promise<ParaBundle | null> {
  const ayahs: ParaBundle['ayahs'] = [];
  let globalAyahNumber = 1;

  for (let surahNumber = 1; surahNumber <= 114; surahNumber++) {
    const key = `surah_${surahNumber}`;
    const surah = await getQuranCacheAsync<SurahBundle>(key);
    if (
      !surah ||
      !OfflinePackageEngine.isValidQuranRecord(key, surah)
    ) {
      return null;
    }

    for (const ayah of surah.ayahs) {
      if (ayah.juz === paraNum) {
        ayahs.push({
          number: globalAyahNumber,
          numberInSurah: ayah.numberInSurah,
          surahNumber,
          surahArabic: surah.arabicName,
          surahEnglish: surah.englishName,
          surahBangla: surah.banglaName,
          arabic: ayah.arabic,
          bangla: ayah.bangla,
          english: ayah.english,
          transliteration: ayah.transliteration,
        });
      }
      globalAyahNumber += 1;
    }
  }

  const bundle = { para: paraNum, ayahs };
  return ayahs.length > 0 &&
    OfflinePackageEngine.isValidQuranRecord(`juz_${paraNum}`, bundle)
    ? bundle
    : null;
}

export async function fetchVerifiedParaBundle(
  paraNum: number,
  signal?: AbortSignal
): Promise<ParaBundle> {
  const cacheKey = `juz_${paraNum}`;
  const cached = await getQuranCacheAsync<ParaBundle>(cacheKey);
  if (
    cached &&
    OfflinePackageEngine.isValidQuranRecord(cacheKey, cached)
  ) {
    return cached;
  }

  const cachedSurahBundle = await buildParaBundleFromCachedSurahs(paraNum);
  if (cachedSurahBundle) {
    if (!(await setQuranCache(cacheKey, cachedSurahBundle))) {
      throw new Error('Quran Para could not be stored for offline use.');
    }
    return cachedSurahBundle;
  }

  const arAyahs = await fetchEditionAyahs(
    `${QURAN_API_BASE}/juz/${paraNum}/quran-uthmani`,
    signal
  );
  const bnAyahs = await fetchEditionAyahs(
    `${QURAN_API_BASE}/juz/${paraNum}/bn.bengali`,
    signal
  );
  const trAyahs = await fetchEditionAyahs(
    `${QURAN_API_BASE}/juz/${paraNum}/en.transliteration`,
    signal
  );
  const enAyahs = await fetchEditionAyahs(
    `${QURAN_API_BASE}/juz/${paraNum}/en.sahih`,
    signal
  );

  if (
    !areAlignedAyahEditions([arAyahs, bnAyahs, trAyahs, enAyahs]) ||
    arAyahs.some(
      (ayah) =>
        !Number.isSafeInteger(ayah.surah?.number) ||
        (ayah.surah?.number ?? 0) < 1 ||
        (ayah.surah?.number ?? 0) > 114 ||
        typeof ayah.surah?.name !== 'string' ||
        !ayah.surah.name.trim() ||
        typeof ayah.surah.englishName !== 'string' ||
        !ayah.surah.englishName.trim()
    )
  ) {
    throw new Error('Quran Para editions were incomplete or did not align.');
  }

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

  if (!(await setQuranCache(cacheKey, bundle))) {
    throw new Error('Quran Para could not be stored for offline use.');
  }
  return bundle;
}

export async function fetchSurahMetadataList(
  signal?: AbortSignal
): Promise<SurahMeta[]> {
  const cachedMeta = await getQuranCacheAsync<unknown>('surah_meta_list');
  if (isValidSurahMetadata(cachedMeta)) {
    return cachedMeta;
  }

  const response = await fetchQuranResponse(`${QURAN_API_BASE}/surah`, signal);

  const json: unknown = await readJsonResponse(response);
  const data = getApiSurahs(json);
  if (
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
  if (!(await setQuranCache('surah_meta_list', list))) {
    throw new Error('Surah directory could not be stored for offline use.');
  }
  return list;
}

export async function fetchVerifiedSurahBundle(
  surahNum: number,
  signal?: AbortSignal
): Promise<SurahBundle> {
  const cacheKey = `surah_${surahNum}`;
  const cached = await getQuranCacheAsync<SurahBundle>(cacheKey);
  if (
    cached &&
    OfflinePackageEngine.isValidQuranRecord(cacheKey, cached)
  ) {
    return cached;
  }

  const arResponse = await fetchQuranResponse(
    `${QURAN_API_BASE}/surah/${surahNum}/quran-uthmani`,
    signal
  );
  const arJson = await readJsonResponse(arResponse);
  const bnAyahs = await fetchEditionAyahs(
    `${QURAN_API_BASE}/surah/${surahNum}/bn.bengali`,
    signal
  );
  const trAyahs = await fetchEditionAyahs(
    `${QURAN_API_BASE}/surah/${surahNum}/en.transliteration`,
    signal
  );
  const enAyahs = await fetchEditionAyahs(
    `${QURAN_API_BASE}/surah/${surahNum}/en.sahih`,
    signal
  );

  const arData = getResponseData(arJson) || {};
  const arAyahs = getResponseAyahs(arJson);
  if (
    !Number.isSafeInteger(arData.number) ||
    arData.number !== surahNum ||
    typeof arData.name !== 'string' ||
    !arData.name.trim() ||
    typeof arData.englishName !== 'string' ||
    !arData.englishName.trim() ||
    !Number.isSafeInteger(arData.numberOfAyahs) ||
    arData.numberOfAyahs !== arAyahs.length ||
    (arData.revelationType !== 'Meccan' &&
      arData.revelationType !== 'Medinan') ||
    !areAlignedAyahEditions([arAyahs, bnAyahs, trAyahs, enAyahs]) ||
    arAyahs.some(
      (ayah) =>
        !Number.isSafeInteger(ayah.juz) ||
        (ayah.juz ?? 0) < 1 ||
        (ayah.juz ?? 0) > 30
    )
  ) {
    throw new Error('Quran Surah editions were incomplete or did not align.');
  }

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

  if (!(await setQuranCache(cacheKey, bundle))) {
    throw new Error('Quran Surah could not be stored for offline use.');
  }
  return bundle;
}

export async function verifyCompleteQuranPackage(): Promise<boolean> {
  const metadata = await getQuranCacheAsync<unknown>('surah_meta_list');
  if (!isValidSurahMetadata(metadata)) {
    OfflinePackageEngine.quranPackageVerified = false;
    return false;
  }

  const expectedAyahs = new Map(
    metadata.map((surah) => [
      surah.number,
      surah.numberOfAyahs,
    ])
  );
  const ayahJuz = new Map<string, number>();
  for (let surahNumber = 1; surahNumber <= 114; surahNumber++) {
    const key = `surah_${surahNumber}`;
    const surah = await getQuranCacheAsync<SurahBundle>(key);
    if (!surah || !OfflinePackageEngine.isValidQuranRecord(key, surah)) {
      OfflinePackageEngine.quranPackageVerified = false;
      return false;
    }
    if (surah.ayahs.length !== expectedAyahs.get(surahNumber)) {
      OfflinePackageEngine.quranPackageVerified = false;
      return false;
    }
    for (const ayah of surah.ayahs) {
      const ref = `${surahNumber}:${ayah.numberInSurah}`;
      if (ayahJuz.has(ref)) {
        OfflinePackageEngine.quranPackageVerified = false;
        return false;
      }
      ayahJuz.set(ref, ayah.juz);
    }
  }

  if (
    [...expectedAyahs.values()].reduce((sum, count) => sum + count, 0) !==
    ayahJuz.size
  ) {
    OfflinePackageEngine.quranPackageVerified = false;
    return false;
  }

  for (let paraNumber = 1; paraNumber <= 30; paraNumber++) {
    const key = `juz_${paraNumber}`;
    const para = await getQuranCacheAsync<ParaBundle>(key);
    if (!para || !OfflinePackageEngine.isValidQuranRecord(key, para)) {
      OfflinePackageEngine.quranPackageVerified = false;
      return false;
    }
    for (const ayah of para.ayahs) {
      const ref = `${ayah.surahNumber}:${ayah.numberInSurah}`;
      if (ayahJuz.get(ref) !== paraNumber) {
        OfflinePackageEngine.quranPackageVerified = false;
        return false;
      }
      ayahJuz.delete(ref);
    }
  }
  OfflinePackageEngine.quranPackageVerified = ayahJuz.size === 0;
  return OfflinePackageEngine.quranPackageVerified;
}

export interface QuranSearchResult {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  arabic: string;
  bangla: string;
  english: string;
  transliteration: string;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .trim();
}

export function searchSurahBundle(
  bundle: SurahBundle,
  rawQuery: string
): QuranSearchResult[] {
  const query = normalizeSearchText(rawQuery);
  if (!query) return [];
  const results: QuranSearchResult[] = [];
  for (const ayah of bundle.ayahs) {
    const searchable = [
      ayah.arabic,
      ayah.bangla,
      ayah.english,
      ayah.transliteration,
    ].some((value) => normalizeSearchText(value).includes(query));
    if (!searchable) continue;
    results.push({
      surahNumber: bundle.number,
      surahName: bundle.banglaName || bundle.englishName,
      ayahNumber: ayah.numberInSurah,
      arabic: ayah.arabic,
      bangla: ayah.bangla,
      english: ayah.english,
      transliteration: ayah.transliteration,
    });
  }
  return results;
}

export async function searchCachedQuran(
  query: string,
  limit = 30,
  shouldContinue: () => boolean = () => true
): Promise<{ results: QuranSearchResult[]; searchedSurahs: number }> {
  const results: QuranSearchResult[] = [];
  let searchedSurahs = 0;
  for (let number = 1; number <= 114 && results.length < limit; number++) {
    if (!shouldContinue()) break;
    const key = `surah_${number}`;
    const bundle = await getQuranCacheAsync<SurahBundle>(key);
    if (!bundle || !OfflinePackageEngine.isValidQuranRecord(key, bundle)) {
      continue;
    }
    searchedSurahs += 1;
    results.push(
      ...searchSurahBundle(bundle, query).slice(0, limit - results.length)
    );
  }
  return { results, searchedSurahs };
}
