import type { UiLanguage, WaqtItem, WaqtPhase } from './types';

export const MONTHS_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export const DAYS_BN = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

export const HIJRI_MONTHS_BN = [
  'মুহাররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জমাদিউল আউয়াল',
  'জমাদিউস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
];

export function toBanglaDigits(input: string | number | null | undefined): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input ?? '').replace(/\d/g, (d) => bnDigits[Number(d)]);
}

export function getDateKey(dateObj: Date): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getFormattedDates(dateObj: Date) {
  const dayBn = DAYS_BN[dateObj.getDay()];
  const gregorianBn = `${dayBn}, ${toBanglaDigits(dateObj.getDate())} ${MONTHS_BN[dateObj.getMonth()]} ${toBanglaDigits(dateObj.getFullYear())}`;

  let hijriBn = '১৩ জমাদিউস সানি, ১৪৪৮ হিজরি';
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(dateObj);
    const hDay = parseInt(parts.find((p) => p.type === 'day')?.value || '13', 10);
    const hMonth =
      parseInt(parts.find((p) => p.type === 'month')?.value || '6', 10) - 1;
    const hYear = parseInt(
      parts.find((p) => p.type === 'year')?.value || '1448',
      10
    );
    hijriBn = `${toBanglaDigits(hDay)} ${HIJRI_MONTHS_BN[hMonth] || 'জমাদিউস সানি'}, ${toBanglaDigits(hYear)} হিজরি`;
  } catch {
    // Fallback string retained
  }

  return { dayBn, gregorianBn, hijriBn };
}

export function getWaqtDisplayLabels(
  waqtObj: WaqtItem,
  dateObj: Date,
  isForQada: boolean,
  lang: UiLanguage
): { arabic: string; bangla: string } {
  const isFriday = Boolean(dateObj && dateObj.getDay() === 5);
  const en = lang === 'en';
  const enNames: Record<string, string> = {
    fajr: 'Fajr',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
  };
  if (waqtObj.id === 'dhuhr' && isFriday && !isForQada) {
    return {
      arabic: 'الجمعة',
      bangla: en ? 'Jummah (Friday)' : 'জুমা (Jummah)',
    };
  }
  return {
    arabic: waqtObj.arabic,
    bangla: en ? enNames[waqtObj.id] || waqtObj.bangla : waqtObj.bangla,
  };
}

export function getRemainingUndoSeconds(
  deadlinesMap: Record<string, number>,
  key: string,
  nowMs = Date.now()
): number {
  const deadline = deadlinesMap[key];
  if (!deadline) return 0;
  const rem = Math.ceil((deadline - nowMs) / 1000);
  if (rem <= 0) {
    delete deadlinesMap[key];
    return 0;
  }
  return rem;
}

export function getWaqtTimingPhase(waqtObj: WaqtItem, now: Date): WaqtPhase {
  const curMins = now.getHours() * 60 + now.getMinutes();
  const startMins = waqtObj.startHour * 60 + waqtObj.startMin;
  const endMins = waqtObj.endHour * 60 + waqtObj.endMin;
  if (curMins < startMins) return 'upcoming';
  if (curMins >= startMins && curMins <= endMins) return 'active';
  return 'past';
}

export function format24To12Display(
  hour24: number,
  minVal: number,
  lang: UiLanguage
): string {
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  const h12 = hour24 % 12 || 12;
  const hh = String(h12).padStart(2, '0');
  const mm = String(minVal).padStart(2, '0');
  return lang === 'en'
    ? `${hh}:${mm} ${ampm}`
    : `${toBanglaDigits(hh)}:${toBanglaDigits(mm)} ${ampm}`;
}

export function parseApiTimeHHMM(
  rawStr: string | undefined,
  fallbackH: number,
  fallbackM: number
): { hour: number; min: number } {
  if (!rawStr) return { hour: fallbackH, min: fallbackM };
  const cleaned = String(rawStr).split(' ')[0].trim();
  const parts = cleaned.split(':');
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    return { hour: fallbackH, min: fallbackM };
  }
  return { hour: h, min: m };
}

export function subtractMinutesFromHM(
  hour24: number,
  minVal: number,
  deltaMins: number
): { hour: number; min: number } {
  let total = hour24 * 60 + minVal - deltaMins;
  if (total < 0) total = 0;
  return { hour: Math.floor(total / 60), min: total % 60 };
}

export function transliterateEnToBangla(enText: string): string {
  if (!enText) return '';
  let s = String(enText).trim();
  const rules: [RegExp, string][] = [
    [/Bismillaahir/gi, 'বিসমিল্লাহির'],
    [/Rahmaanir/gi, 'রাহমানির'],
    [/Raheem/gi, 'রাহীম'],
    [/Alhamdu/gi, 'আলহামদু'],
    [/lillaahi/gi, 'লিল্লাহি'],
    [/Rabbil/gi, 'রাব্বিল'],
    [/'aalameen/gi, 'আলামীন'],
    [/Maaliki/gi, 'মালিকি'],
    [/Yawmid-Deen/gi, 'ইয়াওমিদ্দীন'],
    [/Iyyaaka/gi, 'ইয়্যাকা'],
    [/na'budu/gi, 'নাবুদু'],
    [/nasta'een/gi, 'নাস্তাঈন'],
    [/Ihdinas/gi, 'ইহদিনাস'],
    [/Siraatal/gi, 'সিরাতাল'],
    [/Mustaqeem/gi, 'মুস্তাকীম'],
    [/Allaa?hu/gi, 'আল্লাহু'],
    [/Allaa?hi/gi, 'আল্লাহি'],
    [/Allaa?ha/gi, 'আল্লাহা'],
    [/sh/gi, 'শ'],
    [/th/gi, 'স'],
    [/kh/gi, 'খ'],
    [/gh/gi, 'গ'],
    [/dh/gi, 'য'],
    [/aa/gi, 'আ'],
    [/ee/gi, 'ঈ'],
    [/oo/gi, 'ঊ'],
    [/ai/gi, 'আই'],
    [/au/gi, 'আউ'],
    [/b/gi, 'ব'],
    [/p/gi, 'প'],
    [/t/gi, 'ত'],
    [/j/gi, 'জ'],
    [/h/gi, 'হ'],
    [/d/gi, 'দ'],
    [/r/gi, 'র'],
    [/z/gi, 'য'],
    [/s/gi, 'স'],
    [/f/gi, 'ফ'],
    [/q/gi, 'ক'],
    [/k/gi, 'ক'],
    [/l/gi, 'ল'],
    [/m/gi, 'ম'],
    [/n/gi, 'ন'],
    [/w/gi, 'ও'],
    [/y/gi, 'ইয়'],
    [/a/gi, 'আ'],
    [/i/gi, 'ই'],
    [/u/gi, 'উ'],
    [/e/gi, 'এ'],
    [/o/gi, 'ও'],
    [/['`’]/g, ''],
  ];
  rules.forEach(([pattern, rep]) => {
    s = s.replace(pattern, rep);
  });
  return s;
}

export function makeAyahRefKey(surahNum: number, ayahNum: number): string {
  return `${Number(surahNum)}:${Number(ayahNum)}`;
}

export function formatBanglaShortTime(ts?: number): string {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const monthsBn = [
      'জানু',
      'ফেব্রু',
      'মার্চ',
      'এপ্রিল',
      'মে',
      'জুন',
      'জুলাই',
      'আগস্ট',
      'সেপ্টে',
      'অক্টো',
      'নভে',
      'ডিসে',
    ];
    return `${toBanglaDigits(d.getDate())} ${monthsBn[d.getMonth()]}`;
  } catch {
    return '';
  }
}

export function getSalahPostureImagePath(
  gender: 'male' | 'female',
  stepKey: string
): string {
  const safeGender = gender === 'female' ? 'female' : 'male';
  const safeStep = stepKey === 'jalsa' ? 'tashahhud' : stepKey;
  return `/images/${safeGender}-${safeStep}.jpg_2.jpg`;
}

export function safeLocalStorageGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeLocalStorageSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

export function safeLocalStorageRemove(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
