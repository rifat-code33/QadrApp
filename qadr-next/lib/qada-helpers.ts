import {
  DEFAULT_WAQTS,
  WAQT_QUOTES,
  WAQT_QUOTES_EN,
} from './constants';
import type { AppState, QadaItem, UiLanguage, WaqtId, WaqtItem } from './types';
import {
  MONTHS_BN,
  format24To12Display,
  getDateKey,
  getFormattedDates,
  getWaqtDisplayLabels,
  getWaqtTimingPhase,
  isValidDateKey,
  toBanglaDigits,
} from './utils';

export function reformatWaqtsForLanguage(
  waqts: WaqtItem[],
  lang: UiLanguage
): WaqtItem[] {
  return waqts.map((w) => ({
    ...w,
    time: `${format24To12Display(w.startHour, w.startMin, lang)} - ${format24To12Display(w.endHour, w.endMin, lang)}`,
  }));
}

export function runAutoQadaTransitions(
  state: AppState,
  now: Date,
  lang: UiLanguage = 'bn'
): { nextState: AppState; changed: boolean } {
  const todayKey = getDateKey(now);
  if (
    isValidDateKey(state.lastTrackedDateKey) &&
    todayKey < state.lastTrackedDateKey
  ) {
    return { nextState: state, changed: false };
  }
  const { dayBn } = getFormattedDates(now);
  const dateStr = `${toBanglaDigits(now.getDate())} ${MONTHS_BN[now.getMonth()]}, ${toBanglaDigits(now.getFullYear())}`;
  let changed = false;
  const nextQadaList = [...state.qadaList];

  const nextWaqts = state.waqts.map((w) => {
    const phase = getWaqtTimingPhase(w, now);
    if (phase === 'past' && w.status === 'pending' && !w.autoQadaLogged) {
      const qadaEntryId = `${todayKey}_${w.id}`;
      const qadaLabels = getWaqtDisplayLabels(w, now, true, lang);
      if (!nextQadaList.some((q) => q.id === qadaEntryId)) {
        nextQadaList.unshift({
          id: qadaEntryId,
          waqtId: w.id,
          dateKey: todayKey,
          date: dateStr,
          day: dayBn,
          arabic: qadaLabels.arabic,
          bangla: qadaLabels.bangla,
          isAutoQada: true,
        });
      }
      changed = true;
      return {
        ...w,
        status: 'auto-qada' as const,
        autoQadaLogged: true,
      };
    }
    return w;
  });

  if (!changed) return { nextState: state, changed: false };
  return {
    nextState: {
      ...state,
      waqts: nextWaqts,
      qadaList: nextQadaList,
    },
    changed: true,
  };
}

export function syncDailyWaqtsFromQada(
  waqts: WaqtItem[],
  qadaItem: QadaItem,
  isCompleted: boolean,
  now: Date
): WaqtItem[] {
  const todayKey = getDateKey(now);
  const itemDateKey =
    qadaItem.dateKey ||
    (typeof qadaItem.id === 'string' && qadaItem.id.includes('_')
      ? qadaItem.id.split('_')[0]
      : '');

  if (itemDateKey !== todayKey) return waqts;

  let prayerKey =
    qadaItem.waqtId ||
    (typeof qadaItem.id === 'string' && qadaItem.id.includes('_')
      ? qadaItem.id.split('_')[1]
      : '');
  if (!prayerKey) {
    if (qadaItem.arabic === 'الفجر') prayerKey = 'fajr';
    else if (qadaItem.arabic === 'الظهر' || qadaItem.arabic === 'الجمعة')
      prayerKey = 'dhuhr';
    else if (qadaItem.arabic === 'العصر') prayerKey = 'asr';
    else if (qadaItem.arabic === 'المغرب') prayerKey = 'maghrib';
    else if (qadaItem.arabic === 'العشاء') prayerKey = 'isha';
  }

  return waqts.map((w) => {
    if (w.id !== prayerKey) return w;
    return {
      ...w,
      status: isCompleted
        ? ('ada' as const)
        : qadaItem.isAutoQada
          ? ('auto-qada' as const)
          : ('qada' as const),
      autoQadaLogged: true,
    };
  });
}

export function resetWaqtsForNewDay(
  state: AppState,
  todayKey: string,
  lang: UiLanguage
): AppState {
  const previousDateKey = state.lastTrackedDateKey;
  if (isValidDateKey(previousDateKey) && todayKey <= previousDateKey) {
    return state;
  }

  const nextQadaList = [...state.qadaList];
  if (isValidDateKey(previousDateKey)) {
    const [year, month, day] = previousDateKey.split('-').map(Number);
    const previousDate = new Date(year, month - 1, day, 12);
    const { dayBn } = getFormattedDates(previousDate);
    const date = `${toBanglaDigits(day)} ${MONTHS_BN[month - 1]}, ${toBanglaDigits(year)}`;

    for (const waqt of state.waqts) {
      if (waqt.status !== 'pending') continue;
      const id = `${previousDateKey}_${waqt.id}`;
      if (nextQadaList.some((item) => item.id === id)) continue;
      const labels = getWaqtDisplayLabels(waqt, previousDate, true, lang);
      nextQadaList.unshift({
        id,
        waqtId: waqt.id,
        dateKey: previousDateKey,
        date,
        day: dayBn,
        arabic: labels.arabic,
        bangla: labels.bangla,
        isAutoQada: true,
      });
    }
  }

  const fresh = DEFAULT_WAQTS.map((w) => {
    const existing = state.waqts.find((ew) => ew.id === w.id);
    return existing
      ? {
          ...existing,
          status: 'pending' as const,
          autoQadaLogged: false,
        }
      : { ...w };
  });
  return {
    ...state,
    lastTrackedDateKey: todayKey,
    waqts: reformatWaqtsForLanguage(fresh, lang),
    qadaList: nextQadaList,
  };
}

export function getQadaItemDisplay(
  item: QadaItem,
  isEn: boolean
): { arabic: string; bangla: string } {
  const isDhuhrQada = item.waqtId === 'dhuhr' || item.arabic === 'الجمعة';
  if (isDhuhrQada) {
    return {
      arabic: 'الظهر',
      bangla: isEn ? 'Dhuhr' : 'জোহর (Dhuhr)',
    };
  }
  const enWaqtNames: Record<string, string> = {
    fajr: 'Fajr',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
  };
  return {
    arabic: item.arabic,
    bangla:
      isEn && item.waqtId && enWaqtNames[item.waqtId]
        ? enWaqtNames[item.waqtId]
        : item.bangla,
  };
}

export function getWaqtQuote(waqtId: WaqtId, isEn: boolean): string {
  return (isEn ? WAQT_QUOTES_EN[waqtId] : WAQT_QUOTES[waqtId]) || '';
}
