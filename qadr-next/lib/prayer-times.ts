import {
  DEFAULT_WAQT_LOCATION_SETTINGS,
  WAQT_DAILY_CACHE_KEY,
  WAQT_SETTINGS_STORAGE_KEY,
} from './constants';
import type { UiLanguage, WaqtItem, WaqtLocationSettings } from './types';
import {
  format24To12Display,
  getDateKey,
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
  now: Date
): boolean {
  return getDateKey(now) !== previousDateKey;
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
): Promise<{ timings: AladhanTimings | null; fromCache: boolean }> {
  const todayKey = getDateKey(now);
  const schoolParam = settings.madhab === 'shafii' ? 0 : 1;
  const rawLat = Number(settings.lat);
  const rawLon = Number(settings.lon);
  const lat = (
    Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90
      ? rawLat
      : 23.8103
  ).toFixed(4);
  const lon = (
    Number.isFinite(rawLon) && rawLon >= -180 && rawLon <= 180
      ? rawLon
      : 90.4125
  ).toFixed(4);
  const cacheSignature = `${todayKey}_${lat}_${lon}_${schoolParam}`;
  const readCachedTimings = () => {
    try {
      const rawCache = safeLocalStorageGet(WAQT_DAILY_CACHE_KEY);
      if (!rawCache) return null;
      const value: unknown = JSON.parse(rawCache);
      if (!value || typeof value !== 'object') return null;
      const cache = value as {
        signature?: unknown;
        timings?: unknown;
      };
      if (
        typeof cache.signature !== 'string' ||
        !isValidTimings(cache.timings)
      ) {
        return null;
      }
      if (cache.signature === cacheSignature) {
        return cache.timings;
      }
      return null;
    } catch {
      return null;
    }
  };

  const cachedTimings = readCachedTimings();
  if (cachedTimings) {
    return { timings: cachedTimings, fromCache: true };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { timings: null, fromCache: true };
  }

  try {
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=1&school=${schoolParam}`;
    const resp = await fetch(url, signal ? { signal } : undefined);
    if (!resp.ok) throw new Error('Aladhan API unavailable');
    const json: unknown = await resp.json();
    if (signal?.aborted) return { timings: null, fromCache: true };
    const data =
      json && typeof json === 'object' && 'data' in json
        ? json.data
        : null;
    const timings =
      data && typeof data === 'object' && 'timings' in data
        ? data.timings
        : null;
    if (isValidTimings(timings)) {
      safeLocalStorageSet(
        WAQT_DAILY_CACHE_KEY,
        JSON.stringify({
          signature: cacheSignature,
          timings,
          updatedAt: Date.now(),
        })
      );
      return { timings, fromCache: false };
    }
  } catch {
    if (signal?.aborted) return { timings: null, fromCache: true };
    // Keep the current schedule when the endpoint is unavailable.
  }

  return { timings: null, fromCache: true };
}
