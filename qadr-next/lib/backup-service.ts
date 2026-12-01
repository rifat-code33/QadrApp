import type {
  AppState,
  QadaItem,
  QuranBookmark,
  QuranLastRead,
  QuranNote,
  QuranReaderPrefs,
  SectionId,
  UiLanguage,
  WaqtId,
  WaqtItem,
  WaqtLocationSettings,
} from './types';
import { isValidDateKey } from './utils';

export interface QadrBackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  guestName?: string;
  appUiLanguage?: UiLanguage;
  waqtLocationSettings?: Partial<WaqtLocationSettings>;
  appState: Partial<AppState>;
  quranReaderPrefs?: Partial<QuranReaderPrefs>;
  quranBookmarks?: QuranBookmark[];
  quranNotes?: Record<string, QuranNote>;
  quranLastRead?: QuranLastRead | null;
}

const WAQT_IDS: WaqtId[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const SECTION_IDS: SectionId[] = [
  'dashboard',
  'qada',
  'learning',
  'quran',
  'surahs',
  'tasbih',
  'duas',
  'calendar',
  'fasting',
  'notifications',
  'settings',
  'auth',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maxLength = 10000): value is string {
  return typeof value === 'string' && value.length <= maxLength;
}

function isIntegerInRange(
  value: unknown,
  min: number,
  max: number
): value is number {
  return Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max;
}

function isOptional(
  record: Record<string, unknown>,
  key: string,
  validate: (value: unknown) => boolean
): boolean {
  return record[key] === undefined || validate(record[key]);
}

function isValidWaqt(value: unknown): value is WaqtItem {
  if (!isRecord(value)) return false;
  return (
    WAQT_IDS.includes(value.id as WaqtId) &&
    isText(value.arabic, 100) &&
    isText(value.bangla, 200) &&
    isText(value.time, 80) &&
    isIntegerInRange(value.startHour, 0, 23) &&
    isIntegerInRange(value.startMin, 0, 59) &&
    isIntegerInRange(value.endHour, 0, 23) &&
    isIntegerInRange(value.endMin, 0, 59) &&
    ['pending', 'ada', 'qada', 'auto-qada'].includes(String(value.status)) &&
    isOptional(value, 'autoQadaLogged', (entry) => typeof entry === 'boolean')
  );
}

function isValidQadaItem(value: unknown): value is QadaItem {
  if (!isRecord(value)) return false;
  return (
    isText(value.id, 200) &&
    value.id.length > 0 &&
    isOptional(value, 'waqtId', (entry) => WAQT_IDS.includes(entry as WaqtId)) &&
    isOptional(
      value,
      'dateKey',
      (entry) => entry === '' || isValidDateKey(entry)
    ) &&
    isText(value.date, 200) &&
    isText(value.day, 100) &&
    isText(value.arabic, 100) &&
    isText(value.bangla, 200) &&
    isOptional(value, 'isAutoQada', (entry) => typeof entry === 'boolean')
  );
}

function hasUniqueIds(items: unknown[]): boolean {
  const ids = items.map((item) => (isRecord(item) ? item.id : undefined));
  return ids.every(
    (id, index) =>
      typeof id === 'string' && ids.indexOf(id) === index
  );
}

function isValidBookmark(value: unknown): value is QuranBookmark {
  if (!isRecord(value)) return false;
  return (
    isText(value.refKey, 20) &&
    value.refKey === `${value.surah}:${value.ayah}` &&
    ['para', 'surah'].includes(String(value.sourceType)) &&
    isIntegerInRange(value.para, 1, 30) &&
    isIntegerInRange(value.surah, 1, 114) &&
    isIntegerInRange(value.ayah, 1, 300) &&
    isText(value.surahNameBn, 200) &&
    isIntegerInRange(value.timestamp, 0, Number.MAX_SAFE_INTEGER)
  );
}

function isValidNote(value: unknown, key: string): value is QuranNote {
  if (!isRecord(value)) return false;
  return (
    value.refKey === key &&
    value.refKey === `${value.surah}:${value.ayah}` &&
    ['para', 'surah'].includes(String(value.sourceType)) &&
    isIntegerInRange(value.para, 1, 30) &&
    isIntegerInRange(value.surah, 1, 114) &&
    isIntegerInRange(value.ayah, 1, 300) &&
    isText(value.surahNameBn, 200) &&
    isText(value.text) &&
    isIntegerInRange(value.timestamp, 0, Number.MAX_SAFE_INTEGER)
  );
}

function isValidLastRead(value: unknown): value is QuranLastRead {
  if (!isRecord(value)) return false;
  return (
    isIntegerInRange(value.para, 1, 30) &&
    isOptional(value, 'surah', (entry) => isIntegerInRange(entry, 1, 114)) &&
    isIntegerInRange(value.ayah, 1, 300) &&
    isOptional(value, 'surahNameBn', (entry) => isText(entry, 200)) &&
    isIntegerInRange(value.updatedAt, 0, Number.MAX_SAFE_INTEGER)
  );
}

function isValidPrefs(value: unknown): value is Partial<QuranReaderPrefs> {
  if (!isRecord(value)) return false;
  return (
    isOptional(value, 'theme', (entry) =>
      ['emerald', 'royal', 'parchment'].includes(String(entry))
    ) &&
    isOptional(value, 'fontScale', (entry) =>
      typeof entry === 'number' &&
      Number.isFinite(entry) &&
      entry >= 0.8 &&
      entry <= 1.45
    ) &&
    isOptional(value, 'showBnPron', (entry) => typeof entry === 'boolean') &&
    isOptional(value, 'showEnPron', (entry) => typeof entry === 'boolean') &&
    isOptional(value, 'showMeaning', (entry) => typeof entry === 'boolean')
  );
}

function isValidLocation(
  value: unknown
): value is Partial<WaqtLocationSettings> {
  if (!isRecord(value)) return false;
  return (
    isOptional(value, 'mode', (entry) => ['gps', 'city'].includes(String(entry))) &&
    isOptional(value, 'cityKey', (entry) => isText(entry, 80)) &&
    isOptional(
      value,
      'lat',
      (entry) =>
        typeof entry === 'number' &&
        Number.isFinite(entry) &&
        entry >= -90 &&
        entry <= 90
    ) &&
    isOptional(
      value,
      'lon',
      (entry) =>
        typeof entry === 'number' &&
        Number.isFinite(entry) &&
        entry >= -180 &&
        entry <= 180
    ) &&
    isOptional(value, 'customLabelBn', (entry) => isText(entry, 200)) &&
    isOptional(value, 'customLabelEn', (entry) => isText(entry, 200)) &&
    isOptional(value, 'madhab', (entry) =>
      ['hanafi', 'shafii'].includes(String(entry))
    ) &&
    isOptional(value, 'timeZone', (entry) => isText(entry, 100)) &&
    isOptional(value, 'calculationMethod', (entry) =>
      ['karachi', 'mwl', 'isna', 'egypt', 'ummalqura'].includes(String(entry))
    )
  );
}

function isValidAppStatePatch(value: unknown): value is Partial<AppState> {
  if (!isRecord(value) || Object.keys(value).length === 0) return false;
  if (
    !isOptional(value, 'activeSection', (entry) =>
      SECTION_IDS.includes(entry as SectionId)
    ) ||
    !isOptional(
      value,
      'lastTrackedDateKey',
      (entry) => entry === '' || isValidDateKey(entry)
    ) ||
    !isOptional(value, 'user', (entry) => {
      if (!isRecord(entry)) return false;
      return (
        isOptional(entry, 'name', (field) => isText(field, 200)) &&
        isOptional(entry, 'age', (field) => isText(field, 20)) &&
        isOptional(entry, 'contact', (field) => isText(field, 200)) &&
        isOptional(entry, 'verified', (field) => typeof field === 'boolean') &&
        isOptional(entry, 'isGuest', (field) => typeof field === 'boolean')
      );
    }) ||
    !isOptional(value, 'waqts', (entry) => {
      if (!Array.isArray(entry) || entry.length !== WAQT_IDS.length) return false;
      return (
        entry.every(isValidWaqt) &&
        hasUniqueIds(entry) &&
        WAQT_IDS.every((id) => entry.some((waqt) => waqt.id === id))
      );
    }) ||
    !isOptional(value, 'qadaList', (entry) => {
      if (!Array.isArray(entry) || !entry.every(isValidQadaItem)) return false;
      return hasUniqueIds(entry);
    }) ||
    !isOptional(value, 'completedQadaList', (entry) => {
      if (!Array.isArray(entry) || !entry.every(isValidQadaItem)) return false;
      return hasUniqueIds(entry);
    }) ||
    !isOptional(value, 'qadaClearedCount', (entry) =>
      isIntegerInRange(entry, 0, Number.MAX_SAFE_INTEGER)
    ) ||
    !isOptional(value, 'tasbih', (entry) => {
      if (!isRecord(entry)) return false;
      return (
        isOptional(entry, 'arabic', (field) => isText(field, 500)) &&
        isOptional(entry, 'bangla', (field) => isText(field, 500)) &&
        isOptional(entry, 'count', (field) =>
          isIntegerInRange(field, 0, Number.MAX_SAFE_INTEGER)
        ) &&
        isOptional(entry, 'target', (field) =>
          isIntegerInRange(field, 1, Number.MAX_SAFE_INTEGER)
        ) &&
        isOptional(entry, 'lifetime', (field) =>
          isIntegerInRange(field, 0, Number.MAX_SAFE_INTEGER)
        )
      );
    }) ||
    !isOptional(value, 'ramadanDays', (entry) => {
      if (!Array.isArray(entry)) return false;
      return (
        entry.every((day) => isIntegerInRange(day, 1, 30)) &&
        new Set(entry).size === entry.length
      );
    }) ||
    !isOptional(value, 'nofolDates', (entry) => {
      if (!Array.isArray(entry)) return false;
      return (
        entry.every(isValidDateKey) &&
        new Set(entry).size === entry.length
      );
    }) ||
    !isOptional(value, 'notifPrefs', (entry) => {
      if (!isRecord(entry)) return false;
      return Object.entries(entry).every(
        ([key, enabled]) =>
          WAQT_IDS.includes(key as WaqtId) && typeof enabled === 'boolean'
      );
    })
  ) {
    return false;
  }

  const pendingIds = new Set(
    (value.qadaList as QadaItem[] | undefined)?.map((item) => item.id) || []
  );
  return !(
    (value.completedQadaList as QadaItem[] | undefined)?.some((item) =>
      pendingIds.has(item.id)
    ) || false
  );
}

export function buildQadrBackupPayload(params: {
  guestName: string;
  appUiLanguage: UiLanguage;
  waqtLocationSettings: WaqtLocationSettings;
  appState: AppState;
  quranReaderPrefs: QuranReaderPrefs;
  quranBookmarks: QuranBookmark[];
  quranNotes: Record<string, QuranNote>;
  quranLastRead: QuranLastRead | null;
}): QadrBackupPayload {
  return {
    app: 'Qadr (ক্বদর)',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...params,
  };
}

function isValidBackupPayload(value: unknown): value is QadrBackupPayload {
  if (
    !isRecord(value) ||
    value.app !== 'Qadr (ক্বদর)' ||
    value.version !== 1 ||
    !isText(value.exportedAt, 100) ||
    !Number.isFinite(Date.parse(value.exportedAt)) ||
    (value.guestName !== undefined && !isText(value.guestName, 1000)) ||
    (value.appUiLanguage !== undefined &&
      !['bn', 'en'].includes(String(value.appUiLanguage))) ||
    (value.waqtLocationSettings !== undefined &&
      !isValidLocation(value.waqtLocationSettings)) ||
    !isValidAppStatePatch(value.appState) ||
    (value.quranReaderPrefs !== undefined &&
      !isValidPrefs(value.quranReaderPrefs)) ||
    (value.quranBookmarks !== undefined &&
      (!Array.isArray(value.quranBookmarks) ||
        !value.quranBookmarks.every(isValidBookmark) ||
        new Set(
          value.quranBookmarks.map((bookmark) => bookmark.refKey)
        ).size !== value.quranBookmarks.length)) ||
    (value.quranNotes !== undefined &&
      (!isRecord(value.quranNotes) ||
        !Object.entries(value.quranNotes).every(([key, note]) =>
          isValidNote(note, key)
        ))) ||
    (value.quranLastRead !== undefined &&
      value.quranLastRead !== null &&
      !isValidLastRead(value.quranLastRead))
  ) {
    return false;
  }
  return true;
}

export function parseQadrBackupJson(rawText: string): QadrBackupPayload {
  const parsed: unknown = JSON.parse(rawText);
  if (!isValidBackupPayload(parsed)) throw new Error('Invalid backup format');
  return parsed;
}
