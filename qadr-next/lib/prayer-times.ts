import {
  DEFAULT_WAQT_LOCATION_SETTINGS,
  PRESET_WAQT_CITIES,
  WAQT_DAILY_CACHE_KEY,
  WAQT_SETTINGS_STORAGE_KEY,
} from './constants';
import type { UiLanguage, WaqtItem, WaqtLocationSettings } from './types';
import {
  format24To12Display,
  parseApiTimeHHMM,
  safeLocalStorageGet,
  safeLocalStorageSet,
  subtractMinutesFromHM,
} from './utils';

const TIMING_KEYS = [
  'Fajr',
  'Sunrise',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
] as const;

const PRESET_TIME_ZONES: Record<string, string> = {
  dhaka: 'Asia/Dhaka',
  chittagong: 'Asia/Dhaka',
  sylhet: 'Asia/Dhaka',
  rajshahi: 'Asia/Dhaka',
  khulna: 'Asia/Dhaka',
  barishal: 'Asia/Dhaka',
  rangpur: 'Asia/Dhaka',
  mymensingh: 'Asia/Dhaka',
  makkah: 'Asia/Riyadh',
  madinah: 'Asia/Riyadh',
  london: 'Europe/London',
  newyork: 'America/New_York',
};

export const SAFE_FALLBACK_TIMINGS: AladhanTimings = {
  Fajr: '04:55',
  Sunrise: '06:12',
  Dhuhr: '12:05',
  Asr: '15:45',
  Maghrib: '17:14',
  Isha: '18:35',
};

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

interface DailyPrayerCache {
  signature?: unknown;
  timings?: unknown;
  dateKey?: unknown;
  timeZone?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  schoolParam?: unknown;
}

export interface PrayerTimesLookupResult {
  timings: AladhanTimings;
  source: 'cache' | 'network' | 'fallback';
  localDateKey: string | null;
  timeZone: string | null;
}

function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function getLocalDateKey(now: Date, timeZone: string): string | null {
  if (!Number.isFinite(now.getTime()) || !isValidTimeZone(timeZone)) return null;
  let formatter = dateFormatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    dateFormatters.set(timeZone, formatter);
  }
  const parts = formatter.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value;
  const year = part('year');
  const month = part('month');
  const day = part('day');
  return year && month && day ? `${year}-${month}-${day}` : null;
}

function readDailyCache(): DailyPrayerCache | null {
  try {
    const raw = safeLocalStorageGet(WAQT_DAILY_CACHE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object'
      ? (value as DailyPrayerCache)
      : null;
  } catch {
    return null;
  }
}

function normalizeCoordinates(settings: WaqtLocationSettings) {
  const rawLat = Number(settings.lat);
  const rawLon = Number(settings.lon);
  return {
    latitude: (
      Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90
        ? rawLat
        : 23.8103
    ).toFixed(4),
    longitude: (
      Number.isFinite(rawLon) && rawLon >= -180 && rawLon <= 180
        ? rawLon
        : 90.4125
    ).toFixed(4),
  };
}

export function getPrayerTimesTimeZone(
  settings: WaqtLocationSettings
): string | null {
  if (settings.mode === 'city' && PRESET_WAQT_CITIES[settings.cityKey]) {
    const presetZone = PRESET_TIME_ZONES[settings.cityKey];
    if (isValidTimeZone(presetZone)) return presetZone;
  }

  const { latitude, longitude } = normalizeCoordinates(settings);
  const schoolParam = settings.madhab === 'shafii' ? 0 : 1;
  const cache = readDailyCache();
  return cache &&
    cache.latitude === latitude &&
    cache.longitude === longitude &&
    cache.schoolParam === schoolParam &&
    isValidTimeZone(cache.timeZone)
    ? cache.timeZone
    : null;
}

export function getPrayerTimesLocalDateKey(
  settings: WaqtLocationSettings,
  now: Date
): string | null {
  const timeZone = getPrayerTimesTimeZone(settings);
  return timeZone ? getLocalDateKey(now, timeZone) : null;
}

function isValidTimings(value: unknown): value is AladhanTimings {
  if (!value || typeof value !== 'object') return false;
  return TIMING_KEYS.every((key) => {
    const time = (value as Record<string, unknown>)[key];
    if (typeof time !== 'string') return false;
    const clock = time.trim().split(/\s+/)[0];
    return /^([01]?\d|2[0-3]):([0-5]\d)$/.test(clock);
  });
}

export interface AladhanTimings {
  Fajr?: string;
  Sunrise?: string;
  Dhuhr?: string;
  Asr?: string;
  Maghrib?: string;
  Isha?: string;
}

export class PrayerTimesRequestManager {
  private requestId = 0;
  private activeController: AbortController | null = null;

  begin(): { requestId: number; signal?: AbortSignal } {
    this.activeController?.abort();
    this.requestId += 1;
    this.activeController =
      typeof AbortController === 'undefined' ? null : new AbortController();
    return {
      requestId: this.requestId,
      signal: this.activeController?.signal,
    };
  }

  isCurrent(requestId: number): boolean {
    return (
      requestId === this.requestId &&
      this.activeController?.signal.aborted !== true
    );
  }

  finish(requestId: number): void {
    if (requestId === this.requestId) this.activeController = null;
  }

  cancel(): void {
    this.requestId += 1;
    this.activeController?.abort();
    this.activeController = null;
  }
}

export function hasPrayerTimesDateChanged(
  previousDateKey: string,
  currentDateKey: string | null
): boolean {
  return currentDateKey !== null && currentDateKey !== previousDateKey;
}

export function loadWaqtLocationSettings(): WaqtLocationSettings {
  try {
    const raw = safeLocalStorageGet(WAQT_SETTINGS_STORAGE_KEY);
    if (raw) {
      return {
        ...DEFAULT_WAQT_LOCATION_SETTINGS,
        ...(JSON.parse(raw) as Partial<WaqtLocationSettings>),
      };
    }
  } catch {
    // Fallback to defaults
  }
  return { ...DEFAULT_WAQT_LOCATION_SETTINGS };
}

export function saveWaqtLocationSettings(
  settings: WaqtLocationSettings
): void {
  safeLocalStorageSet(WAQT_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function applyTimingsToWaqts(
  waqts: WaqtItem[],
  timingsObj: AladhanTimings,
  lang: UiLanguage
): WaqtItem[] {
  const fajrStart = parseApiTimeHHMM(timingsObj.Fajr, 4, 55);
  const sunriseEnd = parseApiTimeHHMM(timingsObj.Sunrise, 6, 12);
  const dhuhrStart = parseApiTimeHHMM(timingsObj.Dhuhr, 12, 5);
  const asrStart = parseApiTimeHHMM(timingsObj.Asr, 15, 45);
  const dhuhrEnd = subtractMinutesFromHM(asrStart.hour, asrStart.min, 2);
  const maghribStart = parseApiTimeHHMM(timingsObj.Maghrib, 17, 14);
  const asrEnd = subtractMinutesFromHM(maghribStart.hour, maghribStart.min, 2);
  const ishaStart = parseApiTimeHHMM(timingsObj.Isha, 18, 35);
  const maghribEnd = subtractMinutesFromHM(ishaStart.hour, ishaStart.min, 2);

  const scheduleMap: Record<
    string,
    {
      start: { hour: number; min: number };
      end: { hour: number; min: number };
    }
  > = {
    fajr: { start: fajrStart, end: sunriseEnd },
    dhuhr: { start: dhuhrStart, end: dhuhrEnd },
    asr: { start: asrStart, end: asrEnd },
    maghrib: { start: maghribStart, end: maghribEnd },
    isha: { start: ishaStart, end: { hour: 23, min: 59 } },
  };

  return waqts.map((w) => {
    const slot = scheduleMap[w.id];
    if (!slot) return w;
    return {
      ...w,
      startHour: slot.start.hour,
      startMin: slot.start.min,
      endHour: slot.end.hour,
      endMin: slot.end.min,
      time: `${format24To12Display(slot.start.hour, slot.start.min, lang)} - ${format24To12Display(slot.end.hour, slot.end.min, lang)}`,
    };
  });
}

export async function fetchDailyPrayerTimes(
  settings: WaqtLocationSettings,
  now: Date,
  signal?: AbortSignal
): Promise<PrayerTimesLookupResult> {
  const schoolParam = settings.madhab === 'shafii' ? 0 : 1;
  const { latitude, longitude } = normalizeCoordinates(settings);
  const timeZone = getPrayerTimesTimeZone(settings);
  const localDateKey = timeZone ? getLocalDateKey(now, timeZone) : null;
  const cacheSignature = localDateKey
    ? `${localDateKey}_${latitude}_${longitude}_${schoolParam}`
    : null;
  const cache = readDailyCache();

  if (
    cacheSignature &&
    cache?.signature === cacheSignature &&
    cache.dateKey === localDateKey &&
    cache.timeZone === timeZone &&
    cache.latitude === latitude &&
    cache.longitude === longitude &&
    cache.schoolParam === schoolParam &&
    isValidTimings(cache.timings)
  ) {
    return {
      timings: cache.timings,
      source: 'cache',
      localDateKey,
      timeZone,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      timings: SAFE_FALLBACK_TIMINGS,
      source: 'fallback',
      localDateKey,
      timeZone,
    };
  }

  try {
    const timestamp = Math.floor(now.getTime() / 1000);
    const url = `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${latitude}&longitude=${longitude}&method=1&school=${schoolParam}`;
    const resp = await fetch(url, signal ? { signal } : undefined);
    if (!resp.ok) throw new Error('Aladhan API unavailable');
    const json: unknown = await resp.json();
    if (signal?.aborted) {
      return {
        timings: SAFE_FALLBACK_TIMINGS,
        source: 'fallback',
        localDateKey,
        timeZone,
      };
    }
    const data =
      json && typeof json === 'object' && 'data' in json
        ? json.data
        : null;
    const timings =
      data && typeof data === 'object' && 'timings' in data
        ? data.timings
        : null;
    const meta =
      data && typeof data === 'object' && 'meta' in data ? data.meta : null;
    const responseTimeZone =
      meta && typeof meta === 'object' && 'timezone' in meta
        ? meta.timezone
        : null;
    const date =
      data && typeof data === 'object' && 'date' in data ? data.date : null;
    const gregorian =
      date && typeof date === 'object' && 'gregorian' in date
        ? date.gregorian
        : null;
    const responseDate =
      gregorian && typeof gregorian === 'object' && 'date' in gregorian
        ? gregorian.date
        : null;
    const dateMatch =
      typeof responseDate === 'string'
        ? /^(\d{2})-(\d{2})-(\d{4})$/.exec(responseDate)
        : null;
    const responseDateKey = dateMatch
      ? `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
      : null;
    const responseLocalDateKey = isValidTimeZone(responseTimeZone)
      ? getLocalDateKey(now, responseTimeZone)
      : null;

    if (
      isValidTimings(timings) &&
      isValidTimeZone(responseTimeZone) &&
      responseDateKey &&
      responseDateKey === responseLocalDateKey
    ) {
      const signature = `${responseDateKey}_${latitude}_${longitude}_${schoolParam}`;
      safeLocalStorageSet(
        WAQT_DAILY_CACHE_KEY,
        JSON.stringify({
          signature,
          dateKey: responseDateKey,
          timeZone: responseTimeZone,
          latitude,
          longitude,
          schoolParam,
          timings,
          updatedAt: Date.now(),
        })
      );
      return {
        timings,
        source: 'network',
        localDateKey: responseDateKey,
        timeZone: responseTimeZone,
      };
    }
  } catch {
    if (signal?.aborted) {
      return {
        timings: SAFE_FALLBACK_TIMINGS,
        source: 'fallback',
        localDateKey,
        timeZone,
      };
    }
  }

  return {
    timings: SAFE_FALLBACK_TIMINGS,
    source: 'fallback',
    localDateKey,
    timeZone,
  };
}
