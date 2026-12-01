import type { WaqtLocationSettings } from './types';

export interface LocalPrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

const METHOD_ANGLES = {
  karachi: { fajr: 18, isha: 18, ishaMinutes: 0 },
  mwl: { fajr: 18, isha: 17, ishaMinutes: 0 },
  isna: { fajr: 15, isha: 15, ishaMinutes: 0 },
  egypt: { fajr: 19.5, isha: 17.5, ishaMinutes: 0 },
  ummalqura: { fajr: 18.5, isha: 0, ishaMinutes: 90 },
} as const;

const DEGREES = Math.PI / 180;

function toRadians(degrees: number): number {
  return degrees * DEGREES;
}

function normalizeHours(hours: number): number {
  return ((hours % 24) + 24) % 24;
}

function formatClock(hours: number): string {
  const minutes = Math.round(normalizeHours(hours) * 60) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function julianDay(dateKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) throw new Error('Invalid local prayer date.');
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('Invalid local prayer date.');
  }
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

function getSolarPosition(julian: number) {
  const days = julian - 2451545;
  const meanLongitude = ((280.46 + 0.98564736 * days) % 360 + 360) % 360;
  const meanAnomaly = ((357.529 + 0.98560028 * days) % 360 + 360) % 360;
  const anomalyRadians = toRadians(meanAnomaly);
  const eclipticLongitude =
    meanLongitude +
    1.915 * Math.sin(anomalyRadians) +
    0.02 * Math.sin(2 * anomalyRadians);
  const obliquity = 23.439 - 0.00000036 * days;
  const longitudeRadians = toRadians(eclipticLongitude);
  const obliquityRadians = toRadians(obliquity);
  const rightAscension =
    (Math.atan2(
      Math.cos(obliquityRadians) * Math.sin(longitudeRadians),
      Math.cos(longitudeRadians)
    ) /
      DEGREES /
      15 +
      24) %
    24;
  const normalizedMeanLongitude = meanLongitude / 15;
  let equationOfTime = normalizedMeanLongitude - rightAscension;
  if (equationOfTime > 12) equationOfTime -= 24;
  if (equationOfTime < -12) equationOfTime += 24;
  const declination = Math.asin(
    Math.sin(obliquityRadians) * Math.sin(longitudeRadians)
  );
  return { declination, equationOfTime };
}

function hourAngle(
  latitude: number,
  declination: number,
  altitude: number
): number | null {
  const numerator =
    Math.sin(toRadians(altitude)) -
    Math.sin(toRadians(latitude)) * Math.sin(declination);
  const denominator =
    Math.cos(toRadians(latitude)) * Math.cos(declination);
  if (Math.abs(denominator) < Number.EPSILON) return null;
  const cosine = numerator / denominator;
  if (cosine < -1 || cosine > 1) return null;
  return (Math.acos(cosine) / DEGREES) / 15;
}

function localUtcOffsetHours(dateKey: string, timeZone: string): number {
  const [year, month, day] = dateKey.split('-').map(Number);
  const instant = new Date(Date.UTC(year, month - 1, day, 12));
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const fields = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );
  const representedAsUtc = Date.UTC(
    Number(fields.year),
    Number(fields.month) - 1,
    Number(fields.day),
    Number(fields.hour),
    Number(fields.minute),
    Number(fields.second)
  );
  return (representedAsUtc - instant.getTime()) / 3_600_000;
}

function calculateAtLatitude(
  dateKey: string,
  timeZone: string,
  latitude: number,
  longitude: number,
  madhab: WaqtLocationSettings['madhab'],
  methodName: keyof typeof METHOD_ANGLES
): LocalPrayerTimings | null {
  const method = METHOD_ANGLES[methodName];
  const julian = julianDay(dateKey) - 0.5;
  const solar = getSolarPosition(julian + 0.5);
  const noon =
    12 +
    localUtcOffsetHours(dateKey, timeZone) -
    longitude / 15 -
    solar.equationOfTime;
  const dawnAngle = -method.fajr;
  const sunriseAngle = -0.833;
  const fajrAngle = hourAngle(latitude, solar.declination, dawnAngle);
  const sunriseAngleHours = hourAngle(
    latitude,
    solar.declination,
    sunriseAngle
  );
  const sunsetAngleHours = sunriseAngleHours;
  const asrFactor = madhab === 'hanafi' ? 2 : 1;
  const shadowAltitude =
    (Math.atan(
      1 /
        (asrFactor +
          Math.tan(
            Math.abs(toRadians(latitude) - solar.declination)
          ))
    ) /
      DEGREES);
  const asrAngle = hourAngle(latitude, solar.declination, shadowAltitude);

  if (
    sunriseAngleHours === null ||
    sunsetAngleHours === null ||
    asrAngle === null
  ) {
    return null;
  }

  const sunrise = noon - sunriseAngleHours;
  const sunset = noon + sunsetAngleHours;
  const nightLength = 24 - (sunset - sunrise);
  const fajr = fajrAngle === null
    ? sunrise - Math.min(method.fajr / 60, 0.5) * nightLength
    : noon - fajrAngle;
  const isha =
    method.ishaMinutes > 0
      ? sunset + method.ishaMinutes / 60
      : (() => {
          const angle = hourAngle(
            latitude,
            solar.declination,
            -method.isha
          );
          return angle === null
            ? sunset + Math.min(method.isha / 60, 0.5) * nightLength
            : noon + angle;
        })();

  return {
    Fajr: formatClock(fajr),
    Sunrise: formatClock(sunrise),
    Dhuhr: formatClock(noon),
    Asr: formatClock(noon + asrAngle),
    Maghrib: formatClock(sunset),
    Isha: formatClock(isha),
  };
}

export function calculateLocalPrayerTimings(
  settings: WaqtLocationSettings,
  dateKey: string,
  timeZone: string
): LocalPrayerTimings {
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

  const methodName = settings.calculationMethod || 'karachi';
  if (!(methodName in METHOD_ANGLES)) {
    throw new Error('Prayer calculation method is not supported.');
  }
  try {
    new Intl.DateTimeFormat('en', { timeZone });
  } catch {
    throw new Error('Prayer time timezone is not supported.');
  }

  const direct = calculateAtLatitude(
    dateKey,
    timeZone,
    latitude,
    longitude,
    settings.madhab,
    methodName as keyof typeof METHOD_ANGLES
  );
  if (direct) return direct;

  const referenceLatitude = Math.sign(latitude || 1) * Math.min(Math.abs(latitude), 65);
  const polarFallback = calculateAtLatitude(
    dateKey,
    timeZone,
    referenceLatitude,
    longitude,
    settings.madhab,
    methodName as keyof typeof METHOD_ANGLES
  );
  if (!polarFallback) {
    throw new Error('Prayer times cannot be calculated for this location and date.');
  }
  return polarFallback;
}
