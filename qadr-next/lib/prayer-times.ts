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

export interface AladhanTimings {
  Fajr?: string;
  Sunrise?: string;
  Dhuhr?: string;
  Asr?: string;
  Maghrib?: string;
  Isha?: string;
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
  now: Date
): Promise<{ timings: AladhanTimings | null; fromCache: boolean }> {
  const todayKey = getDateKey(now);
  const schoolParam = settings.madhab === 'shafii' ? 0 : 1;
  const lat = Number(settings.lat || 23.8103).toFixed(4);
  const lon = Number(settings.lon || 90.4125).toFixed(4);
  const cacheSignature = `${todayKey}_${lat}_${lon}_${schoolParam}`;

  try {
    const rawCache = safeLocalStorageGet(WAQT_DAILY_CACHE_KEY);
    if (rawCache) {
      const parsedCache = JSON.parse(rawCache) as {
        signature?: string;
        timings?: AladhanTimings;
      };
      if (
        parsedCache &&
        parsedCache.signature === cacheSignature &&
        parsedCache.timings
      ) {
        return { timings: parsedCache.timings, fromCache: true };
      }
    }
  } catch {
    // Ignore cache parse errors
  }

  const readLastCachedFallback = (): AladhanTimings | null => {
    try {
      const rawCache = safeLocalStorageGet(WAQT_DAILY_CACHE_KEY);
      if (rawCache) {
        const parsedCache = JSON.parse(rawCache) as {
          timings?: AladhanTimings;
        };
        if (parsedCache?.timings) return parsedCache.timings;
      }
    } catch {
      // Ignore
    }
    return null;
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { timings: readLastCachedFallback(), fromCache: true };
  }

  try {
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=1&school=${schoolParam}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('Aladhan API unavailable');
    const json = await resp.json();
    const timings = (json?.data?.timings || null) as AladhanTimings | null;
    if (timings) {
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
    // Fallback to cached timings
  }

  return { timings: readLastCachedFallback(), fromCache: true };
}
