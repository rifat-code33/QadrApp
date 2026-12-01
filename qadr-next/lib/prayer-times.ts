import tzLookup from 'tz-lookup';
import {
  DEFAULT_WAQT_LOCATION_SETTINGS,
  PRESET_WAQT_CITIES,
  WAQT_DAILY_CACHE_KEY,
  WAQT_SETTINGS_STORAGE_KEY,
} from './constants';
import { calculateLocalPrayerTimings } from './prayer-calculator';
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

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

interface DailyPrayerCache {
  signature?: unknown;
  timings?: unknown;
  dateKey?: unknown;
  timeZone?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  schoolParam?: unknown;
  calculationMethod?: unknown;
}

export interface PrayerTimings {
  Fajr?: string;
  Sunrise?: string;
  Dhuhr?: string;
  Asr?: string;
  Maghrib?: string;
  Isha?: string;
}

export interface PrayerTimesLookupResult {
  timings: PrayerTimings;
  source: 'cache' | 'calculated';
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

function getCoordinates(settings: WaqtLocationSettings) {
  const latitude = Number(settings.lat);
  const longitude = Number(settings.lon);
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error('Prayer time coordinates are invalid.');
  }
  return {
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
  };
}

export function getPrayerTimesTimeZone(
  settings: WaqtLocationSettings
): string | null {
  if (settings.mode === 'city' && PRESET_WAQT_CITIES[settings.cityKey]) {
    const presetZone = PRESET_TIME_ZONES[settings.cityKey];
    if (isValidTimeZone(presetZone)) return presetZone;
  }
  if (isValidTimeZone(settings.timeZone)) return settings.timeZone;

  try {
    const { latitude, longitude } = getCoordinates(settings);
    const timeZone = tzLookup(Number(latitude), Number(longitude));
    return isValidTimeZone(timeZone) ? timeZone : null;
  } catch {
    return null;
  }
}

export function getPrayerTimesLocalDateKey(
  settings: WaqtLocationSettings,
  now: Date
): string | null {
  const timeZone = getPrayerTimesTimeZone(settings);
  return timeZone ? getLocalDateKey(now, timeZone) : null;
}

function isValidTimings(value: unknown): value is PrayerTimings {
  if (!value || typeof value !== 'object') return false;
  return TIMING_KEYS.every((key) => {
    const time = (value as Record<string, unknown>)[key];
    return (
      typeof time === 'string' &&
      /^([01]?\d|2[0-3]):([0-5]\d)$/.test(time.trim().split(/\s+/)[0])
    );
  });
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
      const stored: unknown = JSON.parse(raw);
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
        const savedSettings = stored as Partial<WaqtLocationSettings>;
        const settings = {
          ...DEFAULT_WAQT_LOCATION_SETTINGS,
          ...savedSettings,
        };
        const presetZone =
          settings.mode === 'city'
            ? PRESET_TIME_ZONES[settings.cityKey]
            : null;
        const timeZone =
          presetZone ||
          (isValidTimeZone(savedSettings.timeZone)
            ? savedSettings.timeZone
            : '') ||
          getPrayerTimesTimeZone({ ...settings, timeZone: undefined }) ||
          DEFAULT_WAQT_LOCATION_SETTINGS.timeZone;
        return { ...settings, timeZone };
      }
    }
  } catch {
    // Invalid saved settings are replaced by the defaults.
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
  timingsObj: PrayerTimings,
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

  return waqts.map((waqt) => {
    const slot = scheduleMap[waqt.id];
    if (!slot) return waqt;
    return {
      ...waqt,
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
  if (signal?.aborted) throw new Error('Prayer time calculation was cancelled.');
  const { latitude, longitude } = getCoordinates(settings);
  const timeZone = getPrayerTimesTimeZone(settings);
  const localDateKey = timeZone ? getLocalDateKey(now, timeZone) : null;
  if (!timeZone || !localDateKey) {
    throw new Error('A valid location and timezone are required for prayer times.');
  }

  const schoolParam = settings.madhab === 'shafii' ? 0 : 1;
  const calculationMethod = settings.calculationMethod || 'karachi';
  const signature =
    `${localDateKey}_${latitude}_${longitude}_${schoolParam}_${calculationMethod}`;
  const cache = readDailyCache();
  if (
    cache?.signature === signature &&
    cache.dateKey === localDateKey &&
    cache.timeZone === timeZone &&
    cache.latitude === latitude &&
    cache.longitude === longitude &&
    cache.schoolParam === schoolParam &&
    cache.calculationMethod === calculationMethod &&
    isValidTimings(cache.timings)
  ) {
    return { timings: cache.timings, source: 'cache', localDateKey, timeZone };
  }

  const timings = calculateLocalPrayerTimings(
    { ...settings, calculationMethod },
    localDateKey,
    timeZone
  );
  if (!isValidTimings(timings)) {
    throw new Error('The local prayer time calculation returned invalid timings.');
  }
  if (signal?.aborted) throw new Error('Prayer time calculation was cancelled.');
  safeLocalStorageSet(
    WAQT_DAILY_CACHE_KEY,
    JSON.stringify({
      signature,
      dateKey: localDateKey,
      timeZone,
      latitude,
      longitude,
      schoolParam,
      calculationMethod,
      timings,
      updatedAt: Date.now(),
    })
  );
  return { timings, source: 'calculated', localDateKey, timeZone };
}
