'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  APP_UI_LANG_KEY,
  DEFAULT_QURAN_READER_PREFS,
  DEFAULT_WAQTS,
  DEFAULT_WAQT_LOCATION_SETTINGS,
  GUEST_NAME_STORAGE_KEY,
  PRESET_WAQT_CITIES,
  QURAN_LAST_READ_KEY,
  SECTIONS_META,
  STORAGE_KEY,
  SURAH_NAMES_BN,
  createInitialAppState,
} from './constants';
import {
  OfflinePackageEngine,
  refreshOfflineShellCache,
} from './offline-package';
import {
  applyTimingsToWaqts,
  fetchDailyPrayerTimes,
  loadWaqtLocationSettings,
  saveWaqtLocationSettings,
} from './prayer-times';
import {
  fetchSurahMetadataList,
  fetchVerifiedParaBundle,
  fetchVerifiedSurahBundle,
  getQuranBookmarks,
  getQuranLastRead,
  getQuranNotesMap,
  loadQuranReaderPrefs,
  saveQuranBookmarksList,
  saveQuranLastReadStorage,
  saveQuranNotesMap,
  saveQuranReaderPrefs,
} from './quran-service';
import { SoundEngine } from './sound-engine';
import type {
  AppState,
  CorrectionModalConfig,
  OfflineProgressStats,
  QadaItem,
  QuranBookmark,
  QuranLastRead,
  QuranNote,
  QuranReaderPrefs,
  QuranTheme,
  SectionId,
  SoundPreset,
  ToastMessage,
  UiLanguage,
  WaqtId,
  WaqtLocationSettings,
} from './types';
import {
  MONTHS_BN,
  getDateKey,
  getFormattedDates,
  getWaqtDisplayLabels,
  getWaqtTimingPhase,
  makeAyahRefKey,
  safeLocalStorageGet,
  safeLocalStorageRemove,
  safeLocalStorageSet,
  toBanglaDigits,
} from './utils';

interface QadrContextValue {
  mounted: boolean;
  now: Date;
  nowMs: number;
  appState: AppState;
  appUiLanguage: UiLanguage;
  isEn: boolean;
  guestName: string;
  soundEnabled: boolean;
  soundPreset: SoundPreset;
  waqtLocationSettings: WaqtLocationSettings;
  quranReaderPrefs: QuranReaderPrefs;
  quranBookmarks: QuranBookmark[];
  quranNotes: Record<string, QuranNote>;
  quranLastRead: QuranLastRead | null;
  activeParaNumber: number;
  activeSurahNumber: number | null;
  pendingScrollAyahId: string | null;
  waqtUndoDeadlines: Record<string, number>;
  qadaResolveUndoDeadlines: Record<string, number>;
  toasts: ToastMessage[];
  modalConfig: CorrectionModalConfig | null;
  offlineStats: OfflineProgressStats;
  offlineRunning: boolean;
  offlinePaused: boolean;
  offlineError: string;
  isOnline: boolean;
  quranSavedDrawerOpen: boolean;

  switchSection: (sectionId: SectionId) => void;
  setAppUiLanguage: (lang: UiLanguage) => void;
  showToast: (title: string, subtitle?: string) => void;
  openCorrectionModal: (cfg: CorrectionModalConfig) => void;
  closeCorrectionModal: () => void;
  saveGuestName: (rawName: string) => void;
  continueAsGuest: (typedName?: string) => void;
  markWaqtStatus: (waqtId: WaqtId, newStatus: 'ada' | 'qada') => void;
  undoWaqtStatus: (waqtId: WaqtId) => void;
  promptUnlockWaqt: (waqtId: WaqtId) => void;
  openAutoQadaInLedger: () => void;
  resolveQadaItem: (id: string) => void;
  undoResolvedQada: (id: string) => void;
  promptUnlockCompletedQada: (id: string) => void;
  promptEditQadaItem: (id: string) => void;
  promptDeleteQadaItem: (id: string) => void;
  selectTasbihDhikr: (arabic: string, bangla: string, target: number) => void;
  incrementTasbih: () => void;
  resetTasbihCount: () => void;
  toggleRamadanDay: (dayNum: number) => void;
  toggleNofolDate: (
    dateKey: string,
    dayNum: number,
    monthNameBn: string
  ) => void;
  clearCurrentMonthNofol: () => void;
  toggleGlobalSound: () => void;
  setSoundPreset: (preset: SoundPreset) => void;
  testSynthesizedSound: () => void;
  toggleWaqtNotif: (waqtId: WaqtId) => void;
  useGpsForPrayerTimes: () => void;
  selectManualWaqtCity: (cityKey: string) => void;
  setAsrMadhabPreference: (madhab: 'hanafi' | 'shafii') => void;
  refreshDailyPrayerTimesFromApi: (showUserToast?: boolean) => Promise<void>;
  setQuranTheme: (theme: QuranTheme) => void;
  adjustQuranFontScale: (delta: number) => void;
  toggleQuranFieldVisibility: (
    fieldKey: 'showBnPron' | 'showEnPron' | 'showMeaning'
  ) => void;
  toggleAyahBookmark: (
    sourceType: 'para' | 'surah',
    paraNum: number,
    surahNum: number,
    ayahNum: number,
    surahNameBn: string
  ) => void;
  saveAyahPersonalNote: (
    sourceType: 'para' | 'surah',
    paraNum: number,
    surahNum: number,
    ayahNum: number,
    surahNameBn: string,
    textVal: string
  ) => void;
  deleteAyahPersonalNote: (refKey: string) => void;
  setQuranSavedDrawerOpen: (open: boolean) => void;
  setActiveParaNumber: (paraNum: number) => void;
  setActiveSurahNumber: (surahNum: number | null) => void;
  jumpToSavedQuranAyah: (
    sourceType: 'para' | 'surah',
    paraNum: number,
    surahNum: number,
    ayahNum: number
  ) => void;
  resumeQuranLastRead: () => void;
  clearPendingScrollAyah: () => void;
  exportQadrBackupJson: () => void;
  importQadrBackupJson: (file: File) => void;
  refreshOfflineAppCacheSafely: () => Promise<void>;
  startFullOfflinePackageDownload: (isAutoLaunch?: boolean) => Promise<void>;
  pauseFullOfflinePackageDownload: () => void;
  refreshOfflineStats: () => void;
}

const QadrContext = createContext<QadrContextValue | null>(null);

const FIXED_SSR_DATE = new Date(2026, 10, 20, 12, 0, 0);

function applySectionCssVars(sectionId: SectionId): void {
  if (typeof document === 'undefined') return;
  const meta =
    SECTIONS_META.find((s) => s.id === sectionId) || SECTIONS_META[0];
  document.documentElement.style.setProperty('--accent', meta.accent);
  document.documentElement.style.setProperty('--accent-glow', meta.glow);
  document.documentElement.style.setProperty('--accent-soft', meta.soft);
}

function runAutoQadaTransitions(
  state: AppState,
  now: Date
): { nextState: AppState; changed: boolean } {
  const todayKey = getDateKey(now);
  const { dayBn } = getFormattedDates(now);
  const dateStr = `${toBanglaDigits(now.getDate())} ${MONTHS_BN[now.getMonth()]}, ${toBanglaDigits(now.getFullYear())}`;
  let changed = false;
  const nextQadaList = [...state.qadaList];

  const nextWaqts = state.waqts.map((w) => {
    const phase = getWaqtTimingPhase(w, now);
    if (phase === 'past' && w.status === 'pending') {
      const qadaEntryId = `${todayKey}_${w.id}`;
      const qadaLabels = getWaqtDisplayLabels(w, now, true, 'bn');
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

export function QadrProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState<Date>(FIXED_SSR_DATE);
  const [nowMs, setNowMs] = useState<number>(FIXED_SSR_DATE.getTime());

  const [appState, setAppState] = useState<AppState>(() =>
    createInitialAppState()
  );
  const [appUiLanguage, setAppUiLanguageState] = useState<UiLanguage>('bn');
  const [guestName, setGuestName] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [soundPreset, setSoundPresetState] = useState<SoundPreset>('chime');
  const [waqtLocationSettings, setWaqtLocationSettingsState] =
    useState<WaqtLocationSettings>(DEFAULT_WAQT_LOCATION_SETTINGS);
  const [quranReaderPrefs, setQuranReaderPrefsState] =
    useState<QuranReaderPrefs>(DEFAULT_QURAN_READER_PREFS);
  const [quranBookmarks, setQuranBookmarksState] = useState<QuranBookmark[]>(
    []
  );
  const [quranNotes, setQuranNotesState] = useState<Record<string, QuranNote>>(
    {}
  );
  const [quranLastRead, setQuranLastReadState] = useState<QuranLastRead | null>(
    null
  );

  const [activeParaNumber, setActiveParaNumber] = useState<number>(1);
  const [activeSurahNumber, setActiveSurahNumber] = useState<number | null>(
    null
  );
  const [pendingScrollAyahId, setPendingScrollAyahId] = useState<string | null>(
    null
  );
  const [quranSavedDrawerOpen, setQuranSavedDrawerOpen] =
    useState<boolean>(false);

  const [waqtUndoDeadlines, setWaqtUndoDeadlines] = useState<
    Record<string, number>
  >({});
  const [qadaResolveUndoDeadlines, setQadaResolveUndoDeadlines] = useState<
    Record<string, number>
  >({});

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [modalConfig, setModalConfig] = useState<CorrectionModalConfig | null>(
    null
  );

  const [offlineStats, setOfflineStats] = useState<OfflineProgressStats>({
    doneAssets: 0,
    totalAssets: OfflinePackageEngine.APP_ASSET_URLS.length,
    doneQuran: 0,
    totalQuran: 145,
    percent: 0,
    isComplete: false,
  });
  const [offlineRunning, setOfflineRunning] = useState(false);
  const [offlinePaused, setOfflinePaused] = useState(false);
  const [offlineError, setOfflineError] = useState('');
  const [isOnline, setIsOnline] = useState(true);

  const appStateRef = useRef(appState);
  const langRef = useRef(appUiLanguage);
  const locSettingsRef = useRef(waqtLocationSettings);

  useEffect(() => {
    appStateRef.current = appState;
  }, [appState]);

  useEffect(() => {
    langRef.current = appUiLanguage;
  }, [appUiLanguage]);

  useEffect(() => {
    locSettingsRef.current = waqtLocationSettings;
  }, [waqtLocationSettings]);

  const persistAppState = useCallback((next: AppState) => {
    appStateRef.current = next;
    setAppState(next);
    safeLocalStorageSet(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const showToast = useCallback((title: string, subtitle = '') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev, { id, title, subtitle }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshOfflineStats = useCallback(() => {
    setOfflineStats(OfflinePackageEngine.getProgressStats());
    setOfflineRunning(OfflinePackageEngine.isRunning);
    setOfflinePaused(OfflinePackageEngine.isPaused);
    setOfflineError(OfflinePackageEngine.lastError);
    if (typeof navigator !== 'undefined') {
      setIsOnline(navigator.onLine !== false);
    }
  }, []);

  const refreshDailyPrayerTimesFromApi = useCallback(
    async (
      showUserToast = false,
      overrideSettings?: WaqtLocationSettings,
      overrideLang?: UiLanguage
    ) => {
      const settings = overrideSettings || locSettingsRef.current;
      const lang = overrideLang || langRef.current;
      const currentNow = new Date();
      const { timings } = await fetchDailyPrayerTimes(settings, currentNow);
      if (timings) {
        const updatedWaqts = applyTimingsToWaqts(
          appStateRef.current.waqts,
          timings,
          lang
        );
        const next: AppState = { ...appStateRef.current, waqts: updatedWaqts };
        persistAppState(next);
        if (showUserToast) {
          SoundEngine.playSuccess();
          showToast(
            lang === 'en'
              ? '🕌 Daily Prayer Times Updated'
              : '🕌 আজকের ওয়াক্তের সময় আপডেট হয়েছে',
            lang === 'en' ? settings.customLabelEn : settings.customLabelBn
          );
        }
      } else if (showUserToast) {
        showToast(
          lang === 'en'
            ? 'Using offline/default Dhaka timings'
            : 'অফলাইন/ডিফল্ট ঢাকা সময় ব্যবহৃত হচ্ছে'
        );
      }
    },
    [persistAppState, showToast]
  );

  const startFullOfflinePackageDownload = useCallback(
    async (isAutoLaunch = false) => {
      if (typeof window === 'undefined' || OfflinePackageEngine.isRunning) {
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        OfflinePackageEngine.lastError =
          'আপনি বর্তমানে অফলাইনে আছেন — অনলাইন হলে স্বয়ংক্রিয়ভাবে ডাউনলোড শুরু হবে';
        refreshOfflineStats();
        return;
      }

      await OfflinePackageEngine.syncIndexFromStorage();
      const initialStats = OfflinePackageEngine.getProgressStats();
      if (initialStats.isComplete) {
        refreshOfflineStats();
        return;
      }

      OfflinePackageEngine.isRunning = true;
      OfflinePackageEngine.isPaused = false;
      OfflinePackageEngine.lastError = '';
      refreshOfflineStats();

      if (!isAutoLaunch) {
        SoundEngine.playTap();
        showToast(
          '⬇️ সম্পূর্ণ অ্যাপ অফলাইন ডাউনলোড শুরু হয়েছে',
          'সব সেকশন, ছবি ও কুরআন শরীফ সংরক্ষিত হচ্ছে'
        );
      }

      try {
        await OfflinePackageEngine.preCacheAppAssets(refreshOfflineStats);
        if (OfflinePackageEngine.isPaused) return;

        if (!OfflinePackageEngine.hasKey('surah_meta_list')) {
          await fetchSurahMetadataList();
          refreshOfflineStats();
        }

        const tasks: Array<() => Promise<unknown>> = [];
        for (let p = 1; p <= 30; p++) {
          if (!OfflinePackageEngine.hasKey(`juz_${p}`)) {
            tasks.push(() => fetchVerifiedParaBundle(p, langRef.current));
          }
        }
        for (let s = 1; s <= 114; s++) {
          if (!OfflinePackageEngine.hasKey(`surah_${s}`)) {
            tasks.push(() => fetchVerifiedSurahBundle(s, langRef.current));
          }
        }

        const BATCH_SIZE = 2;
        for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
          if (OfflinePackageEngine.isPaused) break;
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            throw new Error(
              'ইন্টারনেট সংযোগ বিচ্ছিন্ন হয়েছে — পুনরায় সংযুক্ত হলে আবার চেষ্টা করুন'
            );
          }
          const batch = tasks.slice(i, i + BATCH_SIZE);
          await Promise.all(batch.map((fn) => fn()));
          refreshOfflineStats();
          await new Promise((r) => setTimeout(r, 120));
        }

        if (!OfflinePackageEngine.isPaused) {
          OfflinePackageEngine.isRunning = false;
          refreshOfflineStats();
          if (OfflinePackageEngine.getProgressStats().isComplete) {
            SoundEngine.playSuccess();
            showToast(
              '✅ ১০০% অফলাইন রেডি!',
              'অ্যাপের সব সেকশন, ছবি ও সম্পূর্ণ কুরআন অফলাইনে সেভ হয়েছে'
            );
          }
        }
      } catch (err) {
        OfflinePackageEngine.isRunning = false;
        OfflinePackageEngine.lastError =
          err instanceof Error
            ? err.message
            : 'নেটওয়ার্ক ত্রুটির কারণে বিরতি হয়েছে — Resume বাটনে চাপ দিন';
        refreshOfflineStats();
      }
    },
    [refreshOfflineStats, showToast]
  );

  const pauseFullOfflinePackageDownload = useCallback(() => {
    OfflinePackageEngine.isPaused = true;
    OfflinePackageEngine.isRunning = false;
    refreshOfflineStats();
    SoundEngine.playTap();
  }, [refreshOfflineStats]);

  // Client initialization after mount (SSR/Hydration safe)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let disposed = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    let autoDownloadTimer: ReturnType<typeof setTimeout> | null = null;

    const handleOnline = () => {
      setIsOnline(true);
      refreshOfflineStats();
      if (
        !OfflinePackageEngine.getProgressStats().isComplete &&
        !OfflinePackageEngine.isPaused
      ) {
        startFullOfflinePackageDownload(true);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      refreshOfflineStats();
    };

    const hydrateTimer = setTimeout(() => {
      if (disposed) return;

      const currentNow = new Date();
      setNow(currentNow);
      setNowMs(currentNow.getTime());

      // 1. Load UI Language
      const savedLang = safeLocalStorageGet(APP_UI_LANG_KEY);
      const initialLang: UiLanguage = savedLang === 'en' ? 'en' : 'bn';
      setAppUiLanguageState(initialLang);
      langRef.current = initialLang;
      document.documentElement.lang = initialLang;

      // 2. Load AppState
      let loaded = createInitialAppState();
      try {
        const raw = safeLocalStorageGet(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppState>;
          loaded = {
            ...loaded,
            ...parsed,
            user: { ...loaded.user, ...(parsed.user || {}) },
            tasbih: { ...loaded.tasbih, ...(parsed.tasbih || {}) },
            notifPrefs: { ...loaded.notifPrefs, ...(parsed.notifPrefs || {}) },
          };
        }
      } catch {
        // Fallback to initial state
      }

      if (!Array.isArray(loaded.waqts) || loaded.waqts.length !== 5) {
        loaded.waqts = DEFAULT_WAQTS.map((w) => ({ ...w }));
      }
      if (!Array.isArray(loaded.qadaList)) loaded.qadaList = [];
      if (!Array.isArray(loaded.completedQadaList)) {
        loaded.completedQadaList = [];
      }

      const todayKey = getDateKey(currentNow);
      if (loaded.lastTrackedDateKey && loaded.lastTrackedDateKey !== todayKey) {
        loaded.waqts = DEFAULT_WAQTS.map((w) => ({ ...w }));
      }
      loaded.lastTrackedDateKey = todayKey;

      if (
        (loaded.activeSection as string) === 'qibla' ||
        !loaded.activeSection
      ) {
        loaded.activeSection = 'dashboard';
      }

      const autoChecked = runAutoQadaTransitions(loaded, currentNow);
      loaded = autoChecked.nextState;
      persistAppState(loaded);
      applySectionCssVars(loaded.activeSection);

      // 3. Load Guest Name, Location Settings, Quran Prefs/Bookmarks/Notes/LastRead
      setGuestName((safeLocalStorageGet(GUEST_NAME_STORAGE_KEY) || '').trim());

      const locSettings = loadWaqtLocationSettings();
      setWaqtLocationSettingsState(locSettings);
      locSettingsRef.current = locSettings;

      setQuranReaderPrefsState(loadQuranReaderPrefs());
      setQuranBookmarksState(getQuranBookmarks());
      setQuranNotesState(getQuranNotesMap());
      setQuranLastReadState(getQuranLastRead());

      setMounted(true);

      // 4. Refresh daily prayer times
      refreshDailyPrayerTimesFromApi(false, locSettings, initialLang);

      // 5. Register service worker if present
      if ('serviceWorker' in navigator) {
        fetch('/sw.js', { method: 'HEAD' })
          .then((res) => {
            if (res.ok) {
              return navigator.serviceWorker.register('/sw.js');
            }
            return undefined;
          })
          .catch(() => {});
      }

      // 6. Sync offline IndexedDB package
      OfflinePackageEngine.syncIndexFromStorage().then(() => {
        if (disposed) return;
        refreshOfflineStats();
        const stats = OfflinePackageEngine.getProgressStats();
        if (!stats.isComplete && navigator.onLine !== false) {
          autoDownloadTimer = setTimeout(() => {
            startFullOfflinePackageDownload(true);
          }, 1400);
        }
      });

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      // 7. Live 1-second clock & auto-qada transition interval
      timer = setInterval(() => {
        const tickNow = new Date();
        const tickMs = tickNow.getTime();
        setNow(tickNow);
        setNowMs(tickMs);

        // Handle day rollover at midnight
        const tickDateKey = getDateKey(tickNow);
        let current = appStateRef.current;
        if (current.lastTrackedDateKey !== tickDateKey) {
          current = {
            ...current,
            lastTrackedDateKey: tickDateKey,
            waqts: DEFAULT_WAQTS.map((w) => ({ ...w })),
          };
          persistAppState(current);
        }

        const checked = runAutoQadaTransitions(current, tickNow);
        if (checked.changed) {
          persistAppState(checked.nextState);
        }

        // Prune expired undo deadlines
        setWaqtUndoDeadlines((prev) => {
          const entries = Object.entries(prev).filter(([, dl]) => dl > tickMs);
          return entries.length === Object.keys(prev).length
            ? prev
            : Object.fromEntries(entries);
        });
        setQadaResolveUndoDeadlines((prev) => {
          const entries = Object.entries(prev).filter(([, dl]) => dl > tickMs);
          return entries.length === Object.keys(prev).length
            ? prev
            : Object.fromEntries(entries);
        });
      }, 1000);
    }, 0);

    return () => {
      disposed = true;
      clearTimeout(hydrateTimer);
      if (autoDownloadTimer) clearTimeout(autoDownloadTimer);
      if (timer) clearInterval(timer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [
    persistAppState,
    refreshDailyPrayerTimesFromApi,
    refreshOfflineStats,
    startFullOfflinePackageDownload,
  ]);

  const switchSection = useCallback(
    (sectionId: SectionId) => {
      const meta =
        SECTIONS_META.find((s) => s.id === sectionId) || SECTIONS_META[0];
      applySectionCssVars(meta.id);
      persistAppState({ ...appStateRef.current, activeSection: meta.id });
    },
    [persistAppState]
  );

  const setAppUiLanguage = useCallback(
    (lang: UiLanguage) => {
      const normalized: UiLanguage = lang === 'en' ? 'en' : 'bn';
      setAppUiLanguageState(normalized);
      langRef.current = normalized;
      safeLocalStorageSet(APP_UI_LANG_KEY, normalized);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = normalized;
      }
      SoundEngine.playTap();
      showToast(
        normalized === 'en'
          ? '🌐 Language switched to English'
          : '🌐 ভাষা বাংলায় পরিবর্তন করা হয়েছে',
        normalized === 'en'
          ? 'All sections and Quran meanings are now in English'
          : 'সব সেকশন এবং কুরআনের অর্থ এখন বাংলায় প্রদর্শিত হচ্ছে'
      );
    },
    [showToast]
  );

  const openCorrectionModal = useCallback((cfg: CorrectionModalConfig) => {
    setModalConfig(cfg);
    SoundEngine.playTap();
  }, []);

  const closeCorrectionModal = useCallback(() => {
    setModalConfig(null);
  }, []);

  const saveGuestName = useCallback(
    (rawNameInput: string) => {
      const rawName = rawNameInput.trim();
      if (rawName) {
        safeLocalStorageSet(GUEST_NAME_STORAGE_KEY, rawName);
      } else {
        safeLocalStorageRemove(GUEST_NAME_STORAGE_KEY);
      }
      setGuestName(rawName);

      const cur = appStateRef.current;
      if (!cur.user || cur.user.isGuest) {
        persistAppState({
          ...cur,
          user: {
            ...(cur.user || {}),
            name: rawName || 'গেস্ট ইউজার',
            age: '',
            contact: '',
            verified: false,
            isGuest: true,
          },
        });
      }

      SoundEngine.playSuccess();
      showToast(
        rawName ? '✓ গেস্ট নাম সেভ হয়েছে' : '↩ ডিফল্ট গেস্ট নাম সেট হয়েছে',
        rawName ? `স্বাগতম, ${rawName}` : 'গেস্ট ইউজার'
      );
    },
    [persistAppState, showToast]
  );

  const continueAsGuest = useCallback(
    (typedName?: string) => {
      const trimmed = (typedName ?? '').trim();
      let effectiveName = guestName;
      if (trimmed) {
        safeLocalStorageSet(GUEST_NAME_STORAGE_KEY, trimmed);
        setGuestName(trimmed);
        effectiveName = trimmed;
      }
      const guestDisplayName = effectiveName || 'গেস্ট ইউজার';
      persistAppState({
        ...appStateRef.current,
        activeSection: 'dashboard',
        user: {
          name: guestDisplayName,
          age: '',
          contact: '',
          verified: false,
          isGuest: true,
        },
      });
      applySectionCssVars('dashboard');
      SoundEngine.playTap();
      showToast(
        '👤 গেস্ট মোড সক্রিয়',
        effectiveName
          ? `স্বাগতম, ${effectiveName}`
          : 'আপনার সব হিসাব ব্রাউজারে সংরক্ষিত থাকবে'
      );
    },
    [guestName, persistAppState, showToast]
  );

  const markWaqtStatus = useCallback(
    (waqtId: WaqtId, newStatus: 'ada' | 'qada') => {
      const curNow = new Date();
      const cur = appStateRef.current;
      const waqt = cur.waqts.find((w) => w.id === waqtId);
      if (!waqt) return;

      const dispLabels = getWaqtDisplayLabels(
        waqt,
        curNow,
        false,
        langRef.current
      );
      const qadaLabels = getWaqtDisplayLabels(
        waqt,
        curNow,
        true,
        langRef.current
      );

      if (
        waqt.status === 'ada' ||
        waqt.status === 'qada' ||
        waqt.status === 'auto-qada'
      ) {
        SoundEngine.playAlert();
        showToast(
          '🔒 ইতিমধ্যে সংরক্ষিত হয়েছে',
          'পরিবর্তন করতে কার্ডের 🔓 আনলক / সংশোধন বাটনে চাপ দিন'
        );
        return;
      }

      const phase = getWaqtTimingPhase(waqt, curNow);
      if (phase === 'upcoming') {
        SoundEngine.playAlert();
        showToast(
          '⏳ এই ওয়াক্তের সময় এখনো শুরু হয়নি',
          `${dispLabels.bangla} ওয়াক্ত শুরু হলে আদায় বা কাজা মার্ক করতে পারবেন`
        );
        return;
      }

      const { dayBn } = getFormattedDates(curNow);
      const dateStr = `${toBanglaDigits(curNow.getDate())} ${MONTHS_BN[curNow.getMonth()]}, ${toBanglaDigits(curNow.getFullYear())}`;
      const todayKey = getDateKey(curNow);
      const qadaEntryId = `${todayKey}_${waqt.id}`;

      const nextWaqts = cur.waqts.map((w) =>
        w.id === waqtId ? { ...w, status: newStatus, autoQadaLogged: true } : w
      );

      let nextQadaList = [...cur.qadaList];
      if (newStatus === 'qada') {
        if (!nextQadaList.some((q) => q.id === qadaEntryId)) {
          nextQadaList.unshift({
            id: qadaEntryId,
            waqtId: waqt.id,
            dateKey: todayKey,
            date: dateStr,
            day: dayBn,
            arabic: qadaLabels.arabic,
            bangla: qadaLabels.bangla,
          });
        }
        SoundEngine.playAlert();
        showToast(
          '📜 কাজা খাতায় যুক্ত হয়েছে',
          'ভুল হলে ১০ সেকেন্ডের মধ্যে Undo করতে পারবেন'
        );
      } else {
        nextQadaList = nextQadaList.filter((q) => q.id !== qadaEntryId);
        SoundEngine.playSuccess();
        showToast(
          'ماشاء الله! تَقَبَّلَ اللَّهُ صَلَاتَكَ',
          'মাশাআল্লাহ! আল্লাহ তাআলা আপনার নামাজ কবুল করুন। (১০ সেকেন্ডের মধ্যে Undo করতে পারবেন)'
        );
      }

      setWaqtUndoDeadlines((prev) => ({
        ...prev,
        [waqt.id]: Date.now() + 10000,
      }));
      persistAppState({
        ...cur,
        waqts: nextWaqts,
        qadaList: nextQadaList,
      });
    },
    [persistAppState, showToast]
  );

  const undoWaqtStatus = useCallback(
    (waqtId: WaqtId) => {
      const curNow = new Date();
      const cur = appStateRef.current;
      const waqt = cur.waqts.find((w) => w.id === waqtId);
      if (!waqt) return;

      const dispLabels = getWaqtDisplayLabels(
        waqt,
        curNow,
        false,
        langRef.current
      );
      const qadaLabels = getWaqtDisplayLabels(
        waqt,
        curNow,
        true,
        langRef.current
      );
      const phase = getWaqtTimingPhase(waqt, curNow);

      const todayKey = getDateKey(curNow);
      const qadaEntryId = `${todayKey}_${waqt.id}`;
      const wasCompletedAda = waqt.status === 'ada';

      let nextCompleted = [...(cur.completedQadaList || [])];
      let nextCleared = cur.qadaClearedCount || 0;
      const hadCompletedQada = nextCompleted.some((c) => c.id === qadaEntryId);
      if (hadCompletedQada) {
        nextCompleted = nextCompleted.filter((c) => c.id !== qadaEntryId);
        nextCleared = Math.max(0, nextCleared - 1);
      }

      setWaqtUndoDeadlines((prev) => {
        const copy = { ...prev };
        delete copy[waqt.id];
        return copy;
      });

      if (wasCompletedAda && phase === 'past') {
        const { dayBn } = getFormattedDates(curNow);
        const dateStr = `${toBanglaDigits(curNow.getDate())} ${MONTHS_BN[curNow.getMonth()]}, ${toBanglaDigits(curNow.getFullYear())}`;

        const nextQadaList = [...cur.qadaList];
        if (!nextQadaList.some((q) => q.id === qadaEntryId)) {
          nextQadaList.unshift({
            id: qadaEntryId,
            waqtId: waqt.id,
            dateKey: todayKey,
            date: dateStr,
            day: dayBn,
            arabic: qadaLabels.arabic,
            bangla: qadaLabels.bangla,
            isAutoQada: true,
          });
        }

        const nextWaqts = cur.waqts.map((w) =>
          w.id === waqtId
            ? { ...w, status: 'auto-qada' as const, autoQadaLogged: true }
            : w
        );

        persistAppState({
          ...cur,
          waqts: nextWaqts,
          qadaList: nextQadaList,
          completedQadaList: nextCompleted,
          qadaClearedCount: nextCleared,
        });
        SoundEngine.playAlert();
        showToast(
          '📜 সময় অতিক্রান্ত হওয়ায় কাজা খাতায় স্থানান্তরিত হয়েছে',
          `${qadaLabels.bangla} কাজা হিসেবে যুক্ত হয়েছে`
        );
        return;
      }

      let nextQadaList = [...cur.qadaList];
      if (waqt.status === 'qada' || waqt.status === 'auto-qada') {
        nextQadaList = nextQadaList.filter((q) => q.id !== qadaEntryId);
      }

      const nextWaqts = cur.waqts.map((w) =>
        w.id === waqtId
          ? { ...w, status: 'pending' as const, autoQadaLogged: true }
          : w
      );

      persistAppState({
        ...cur,
        waqts: nextWaqts,
        qadaList: nextQadaList,
        completedQadaList: nextCompleted,
        qadaClearedCount: nextCleared,
      });
      SoundEngine.playTap();
      showToast(
        '↩ পূর্বাবস্থায় ফিরিয়ে নেওয়া হয়েছে',
        `${dispLabels.bangla} ওয়াক্ত এখন আবার নির্বাচন করতে পারবেন`
      );
    },
    [persistAppState, showToast]
  );

  const promptUnlockWaqt = useCallback(
    (waqtId: WaqtId) => {
      const curNow = new Date();
      const waqt = appStateRef.current.waqts.find((w) => w.id === waqtId);
      if (!waqt) return;

      const dispLabels = getWaqtDisplayLabels(
        waqt,
        curNow,
        false,
        langRef.current
      );
      const phase = getWaqtTimingPhase(waqt, curNow);
      const isExpiredAda = waqt.status === 'ada' && phase === 'past';

      openCorrectionModal({
        badge: '🔓 পাসওয়ার্ড ছাড়াই আনলক',
        title: `${dispLabels.bangla} (${dispLabels.arabic}) ওয়াক্ত আনলক করবেন?`,
        body: isExpiredAda
          ? 'এই ওয়াক্তের নির্ধারিত সময় ইতিমধ্যে অতিক্রান্ত হয়ে গেছে। আনলক করলে এটি স্বয়ংক্রিয়ভাবে কাজা খাতায় (Qada Ledger) স্থানান্তরিত হবে।'
          : 'আপনি কি এই ওয়াক্তের স্ট্যাটাস পরিবর্তন বা ভুল সংশোধন করতে চান? আনলক করলে আপনি পুনরায় আদায় বা কাজা নির্বাচন করতে পারবেন।',
        buttons: [
          {
            label: 'বাতিল',
            className:
              'px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-sm font-semibold',
            onClick: () => closeCorrectionModal(),
          },
          {
            label: isExpiredAda
              ? '🔓 আনলক ও কাজায় পাঠান'
              : '🔓 হ্যাঁ, আনলক করুন',
            className:
              'btn-bubble px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-sm font-extrabold shadow-lg',
            onClick: () => {
              closeCorrectionModal();
              undoWaqtStatus(waqtId);
            },
          },
        ],
      });
    },
    [closeCorrectionModal, openCorrectionModal, undoWaqtStatus]
  );

  const openAutoQadaInLedger = useCallback(() => {
    switchSection('qada');
    SoundEngine.playTap();
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    showToast(
      '📜 কাজা খাতায় নিয়ে যাওয়া হয়েছে',
      'এখান থেকে কাজা নামাজটি আদায় বা সংশোধন করুন'
    );
  }, [showToast, switchSection]);

  const syncDailyWaqtsFromQada = (
    cur: AppState,
    qadaItem: QadaItem,
    isCompleted: boolean
  ) => {
    const curNow = new Date();
    const todayKey = getDateKey(curNow);
    const itemDateKey =
      qadaItem.dateKey ||
      (typeof qadaItem.id === 'string' && qadaItem.id.includes('_')
        ? qadaItem.id.split('_')[0]
        : '');

    if (itemDateKey !== todayKey) return cur.waqts;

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

    return cur.waqts.map((w) => {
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
  };

  const resolveQadaItem = useCallback(
    (id: string) => {
      const cur = appStateRef.current;
      const target = cur.qadaList.find((q) => q.id === id);
      if (!target) return;

      const nextWaqts = syncDailyWaqtsFromQada(cur, target, true);
      setQadaResolveUndoDeadlines((prev) => ({
        ...prev,
        [target.id]: Date.now() + 10000,
      }));
      setWaqtUndoDeadlines((prev) => {
        if (!target.waqtId) return prev;
        const copy = { ...prev };
        delete copy[target.waqtId];
        return copy;
      });

      persistAppState({
        ...cur,
        waqts: nextWaqts,
        qadaList: cur.qadaList.filter((q) => q.id !== id),
        qadaClearedCount: (cur.qadaClearedCount || 0) + 1,
        completedQadaList: [target, ...(cur.completedQadaList || [])],
      });
      SoundEngine.playSuccess();
      showToast(
        'ماشاء الله! تَقَبَّلَ اللَّهُ صَلَاتَكَ',
        'মাশাআল্লাহ! আল্লাহ তাআলা আপনার নামাজ কবুল করুন। দৈনিক ওয়াক্তেও আপডেট হয়েছে।'
      );
    },
    [persistAppState, showToast]
  );

  const undoResolvedQada = useCallback(
    (id: string) => {
      const cur = appStateRef.current;
      const item = (cur.completedQadaList || []).find((q) => q.id === id);
      if (!item) return;

      const nextWaqts = syncDailyWaqtsFromQada(cur, item, false);
      setQadaResolveUndoDeadlines((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });

      persistAppState({
        ...cur,
        waqts: nextWaqts,
        completedQadaList: (cur.completedQadaList || []).filter(
          (q) => q.id !== id
        ),
        qadaList: [item, ...cur.qadaList],
        qadaClearedCount: Math.max(0, (cur.qadaClearedCount || 1) - 1),
      });
      SoundEngine.playTap();
      showToast(
        '↩ কাজা তালিকায় ফিরিয়ে নেওয়া হয়েছে',
        `${item.bangla} নামাজটি আবার বাকি কাজায় যুক্ত হয়েছে`
      );
    },
    [persistAppState, showToast]
  );

  const promptUnlockCompletedQada = useCallback(
    (id: string) => {
      const item = (appStateRef.current.completedQadaList || []).find(
        (q) => q.id === id
      );
      if (!item) return;
      openCorrectionModal({
        badge: '🔓 কাজা আনলক ও সংশোধন',
        title: `${item.bangla} (${item.arabic}) আনলক করবেন?`,
        body: 'ভুল করে আদায় হিসেবে চিহ্নিত হয়ে থাকলে এটি আনলক করে পুনরায় বাকি কাজা তালিকায় ফিরিয়ে নিতে পারেন।',
        buttons: [
          {
            label: 'বাতিল',
            className:
              'px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-sm font-semibold',
            onClick: () => closeCorrectionModal(),
          },
          {
            label: '🔓 হ্যাঁ, আনলক করুন',
            className:
              'btn-bubble px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-sm font-extrabold shadow-lg',
            onClick: () => {
              closeCorrectionModal();
              undoResolvedQada(id);
            },
          },
        ],
      });
    },
    [closeCorrectionModal, openCorrectionModal, undoResolvedQada]
  );

  const promptEditQadaItem = useCallback(
    (id: string) => {
      const item = appStateRef.current.qadaList.find((q) => q.id === id);
      if (!item) return;

      const todayKey = getDateKey(new Date());
      const isFromTodayDashboard = item.id.startsWith(`${todayKey}_`);

      const modalBtns = [
        {
          label: 'বাতিল',
          className:
            'px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs sm:text-sm font-semibold',
          onClick: () => closeCorrectionModal(),
        },
      ];

      if (isFromTodayDashboard) {
        modalBtns.push({
          label: '✅ আজকের ওয়াক্তে "আদায়" করুন',
          className:
            'btn-bubble px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs sm:text-sm font-extrabold',
          onClick: () => {
            const cur = appStateRef.current;
            const wId = item.waqtId || item.id.split('_')[1];
            const nextWaqts = cur.waqts.map((w) =>
              w.id === wId ? { ...w, status: 'ada' as const } : w
            );
            setWaqtUndoDeadlines((prev) => ({
              ...prev,
              [wId]: Date.now() + 10000,
            }));
            persistAppState({
              ...cur,
              waqts: nextWaqts,
              qadaList: cur.qadaList.filter((q) => q.id !== id),
            });
            closeCorrectionModal();
            SoundEngine.playSuccess();
            showToast(
              '✓ সংশোধন সম্পন্ন',
              `${item.bangla} ওয়াক্তটি আজকের ড্যাশবোর্ডে আদায় (أدى) করা হয়েছে`
            );
          },
        });
      }

      modalBtns.push({
        label: '💾 তথ্য সেভ করুন',
        className:
          'btn-bubble px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white text-xs sm:text-sm font-extrabold',
        onClick: () => {
          const dateEl = document.getElementById(
            'modalQadaDateInput'
          ) as HTMLInputElement | null;
          const dayEl = document.getElementById(
            'modalQadaDayInput'
          ) as HTMLInputElement | null;
          const newDate = dateEl?.value.trim() || '';
          const newDay = dayEl?.value.trim() || '';
          const cur = appStateRef.current;
          const nextQadaList = cur.qadaList.map((q) =>
            q.id === id
              ? {
                  ...q,
                  date: newDate || q.date,
                  day: newDay || q.day,
                }
              : q
          );
          persistAppState({ ...cur, qadaList: nextQadaList });
          closeCorrectionModal();
          SoundEngine.playSuccess();
          showToast('✓ কাজা তথ্য আপডেট হয়েছে');
        },
      });

      openCorrectionModal({
        badge: '🔓 কাজা সংশোধন ও এডিট',
        title: `${item.bangla} (${item.arabic}) এডিট করুন`,
        body: isFromTodayDashboard
          ? 'ভুলে কাজা বাটনে চাপ পড়ে থাকলে নিচের বাটনে চাপ দিয়ে সরাসরি আজকের ড্যাশবোর্ডে "আদায়" হিসেবে পরিবর্তন করতে পারেন, অথবা তারিখ/নোট এডিট করতে পারেন।'
          : 'এই কাজা নামাজের তারিখ বা মন্তব্য পরিবর্তন করুন:',
        showEditFields: true,
        dateVal: item.date,
        dayVal: item.day,
        buttons: modalBtns,
      });
    },
    [closeCorrectionModal, openCorrectionModal, persistAppState, showToast]
  );

  const promptDeleteQadaItem = useCallback(
    (id: string) => {
      const item = appStateRef.current.qadaList.find((q) => q.id === id);
      if (!item) return;

      openCorrectionModal({
        badge: '🗑️ ভুল এন্ট্রি অপসারণ',
        title: `${item.bangla} (${item.arabic}) কাজা তালিকা থেকে মুছবেন?`,
        body: 'ভুলে কাজা বাটনে চাপ পড়ে থাকলে এটি মুছে ফেলতে পারেন। আজকের ওয়াক্তের সাথে যুক্ত থাকলে সেটিও পুনরায় নির্বাচনযোগ্য হয়ে যাবে।',
        buttons: [
          {
            label: 'বাতিল',
            className:
              'px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-sm font-semibold',
            onClick: () => closeCorrectionModal(),
          },
          {
            label: '🗑️ হ্যাঁ, মুছে ফেলুন',
            className:
              'btn-bubble px-4 py-2 rounded-xl bg-rose-500 text-white text-sm font-extrabold shadow-lg',
            onClick: () => {
              const cur = appStateRef.current;
              const todayKey = getDateKey(new Date());
              let nextWaqts = cur.waqts;
              if (item.id.startsWith(`${todayKey}_`)) {
                const wId = item.waqtId || item.id.split('_')[1];
                nextWaqts = cur.waqts.map((w) =>
                  w.id === wId ? { ...w, status: 'pending' as const } : w
                );
                setWaqtUndoDeadlines((prev) => {
                  const copy = { ...prev };
                  delete copy[wId];
                  return copy;
                });
              }
              persistAppState({
                ...cur,
                waqts: nextWaqts,
                qadaList: cur.qadaList.filter((q) => q.id !== id),
              });
              closeCorrectionModal();
              SoundEngine.playAlert();
              showToast('🗑️ কাজা এন্ট্রি মুছে ফেলা হয়েছে');
            },
          },
        ],
      });
    },
    [closeCorrectionModal, openCorrectionModal, persistAppState, showToast]
  );

  // Tasbih actions
  const selectTasbihDhikr = useCallback(
    (arabic: string, bangla: string, target: number) => {
      const cur = appStateRef.current;
      persistAppState({
        ...cur,
        tasbih: {
          ...cur.tasbih,
          arabic,
          bangla,
          target,
          count: 0,
        },
      });
      SoundEngine.playTap();
    },
    [persistAppState]
  );

  const incrementTasbih = useCallback(() => {
    const cur = appStateRef.current;
    const nextCount = (cur.tasbih.count || 0) + 1;
    const nextLife = (cur.tasbih.lifetime || 0) + 1;
    persistAppState({
      ...cur,
      tasbih: {
        ...cur.tasbih,
        count: nextCount,
        lifetime: nextLife,
      },
    });
    if (nextCount === cur.tasbih.target) {
      SoundEngine.playSuccess();
      showToast(
        langRef.current === 'en'
          ? '🎉 Tasbih Target Completed!'
          : '🎉 তাসবিহ লক্ষ্য পূর্ণ হয়েছে!',
        langRef.current === 'en'
          ? `Completed ${cur.tasbih.target} recitations`
          : `${toBanglaDigits(cur.tasbih.target)} বার জিকির সম্পন্ন হয়েছে`
      );
    } else {
      SoundEngine.playTap();
    }
  }, [persistAppState, showToast]);

  const resetTasbihCount = useCallback(() => {
    const cur = appStateRef.current;
    persistAppState({
      ...cur,
      tasbih: { ...cur.tasbih, count: 0 },
    });
    SoundEngine.playTap();
  }, [persistAppState]);

  // Fasting actions
  const toggleRamadanDay = useCallback(
    (dayNum: number) => {
      const cur = appStateRef.current;
      const list = Array.isArray(cur.ramadanDays) ? cur.ramadanDays : [];
      const exists = list.includes(dayNum);
      const nextDays = exists
        ? list.filter((d) => d !== dayNum)
        : [...list, dayNum];
      if (exists) {
        SoundEngine.playTap();
      } else {
        SoundEngine.playSuccess();
        showToast(`الحمد لله — ${toBanglaDigits(dayNum)} রমজানের রোজা সম্পন্ন`);
      }
      persistAppState({ ...cur, ramadanDays: nextDays });
    },
    [persistAppState, showToast]
  );

  const toggleNofolDate = useCallback(
    (dateKey: string, dayNum: number, monthNameBn: string) => {
      const cur = appStateRef.current;
      const list = Array.isArray(cur.nofolDates) ? cur.nofolDates : [];
      const exists = list.includes(dateKey);
      const nextDates = exists
        ? list.filter((k) => k !== dateKey)
        : [...list, dateKey];
      if (exists) {
        SoundEngine.playTap();
      } else {
        SoundEngine.playSuccess();
        showToast(
          '🌙 নফল রোজা যুক্ত হয়েছে',
          `${toBanglaDigits(dayNum)} ${monthNameBn}`
        );
      }
      persistAppState({ ...cur, nofolDates: nextDates });
    },
    [persistAppState, showToast]
  );

  const clearCurrentMonthNofol = useCallback(() => {
    const curNow = new Date();
    const monthPrefix = `${curNow.getFullYear()}-${String(curNow.getMonth() + 1).padStart(2, '0')}`;
    const cur = appStateRef.current;
    persistAppState({
      ...cur,
      nofolDates: (cur.nofolDates || []).filter(
        (k) => !k.startsWith(monthPrefix)
      ),
    });
    SoundEngine.playAlert();
    showToast('এই মাসের নফল রোজার হিসাব রিসেট হয়েছে');
  }, [persistAppState, showToast]);

  // Sound & Notification actions
  const toggleGlobalSound = useCallback(() => {
    const next = !SoundEngine.enabled;
    SoundEngine.enabled = next;
    setSoundEnabled(next);
    const en = langRef.current === 'en';
    if (next) {
      SoundEngine.playSuccess();
      showToast(en ? '🔊 Sound enabled' : '🔊 সাউন্ড চালু করা হয়েছে');
    } else {
      showToast(en ? '🔇 Sound muted' : '🔇 সাউন্ড মিউট করা হয়েছে');
    }
  }, [showToast]);

  const setSoundPreset = useCallback((preset: SoundPreset) => {
    SoundEngine.preset = preset;
    setSoundPresetState(preset);
    SoundEngine.playSuccess();
  }, []);

  const testSynthesizedSound = useCallback(() => {
    SoundEngine.playSuccess();
    showToast('🔔 আযান ও রিমাইন্ডার সাউন্ড প্রিভিউ');
  }, [showToast]);

  const toggleWaqtNotif = useCallback(
    (waqtId: WaqtId) => {
      const cur = appStateRef.current;
      persistAppState({
        ...cur,
        notifPrefs: {
          ...cur.notifPrefs,
          [waqtId]: !(cur.notifPrefs[waqtId] !== false),
        },
      });
      SoundEngine.playTap();
    },
    [persistAppState]
  );

  // Location & Prayer Times actions
  const useGpsForPrayerTimes = useCallback(() => {
    const en = langRef.current === 'en';
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const fallback: WaqtLocationSettings = {
        ...locSettingsRef.current,
        mode: 'city',
        cityKey: 'dhaka',
        lat: PRESET_WAQT_CITIES.dhaka.lat,
        lon: PRESET_WAQT_CITIES.dhaka.lon,
        customLabelBn: PRESET_WAQT_CITIES.dhaka.labelBn,
        customLabelEn: PRESET_WAQT_CITIES.dhaka.labelEn,
      };
      setWaqtLocationSettingsState(fallback);
      locSettingsRef.current = fallback;
      saveWaqtLocationSettings(fallback);
      refreshDailyPrayerTimesFromApi(true, fallback);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const next: WaqtLocationSettings = {
          ...locSettingsRef.current,
          mode: 'gps',
          lat,
          lon,
          customLabelBn: `GPS অবস্থান (${toBanglaDigits(lat.toFixed(2))}°, ${toBanglaDigits(lon.toFixed(2))}°)`,
          customLabelEn: `GPS Location (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
        };
        setWaqtLocationSettingsState(next);
        locSettingsRef.current = next;
        saveWaqtLocationSettings(next);
        refreshDailyPrayerTimesFromApi(true, next);
      },
      () => {
        const fallback: WaqtLocationSettings = {
          ...locSettingsRef.current,
          mode: 'city',
          cityKey: 'dhaka',
          lat: PRESET_WAQT_CITIES.dhaka.lat,
          lon: PRESET_WAQT_CITIES.dhaka.lon,
          customLabelBn: PRESET_WAQT_CITIES.dhaka.labelBn,
          customLabelEn: PRESET_WAQT_CITIES.dhaka.labelEn,
        };
        setWaqtLocationSettingsState(fallback);
        locSettingsRef.current = fallback;
        saveWaqtLocationSettings(fallback);
        refreshDailyPrayerTimesFromApi(false, fallback);
        showToast(
          en
            ? '📍 Default Dhaka, Bangladesh Set'
            : '📍 ডিফল্ট ঢাকা, বাংলাদেশ নির্ধারিত আছে',
          en
            ? 'GPS permission unavailable; using Dhaka prayer times'
            : 'লোকেশন পারমিশন না থাকায় ঢাকার সময় সেট করা হয়েছে'
        );
      },
      { timeout: 8000 }
    );
  }, [refreshDailyPrayerTimesFromApi, showToast]);

  const selectManualWaqtCity = useCallback(
    (cityKey: string) => {
      const city = PRESET_WAQT_CITIES[cityKey] || PRESET_WAQT_CITIES.dhaka;
      const next: WaqtLocationSettings = {
        ...locSettingsRef.current,
        mode: 'city',
        cityKey: cityKey in PRESET_WAQT_CITIES ? cityKey : 'dhaka',
        lat: city.lat,
        lon: city.lon,
        customLabelBn: city.labelBn,
        customLabelEn: city.labelEn,
      };
      setWaqtLocationSettingsState(next);
      locSettingsRef.current = next;
      saveWaqtLocationSettings(next);
      refreshDailyPrayerTimesFromApi(true, next);
    },
    [refreshDailyPrayerTimesFromApi]
  );

  const setAsrMadhabPreference = useCallback(
    (madhab: 'hanafi' | 'shafii') => {
      const next: WaqtLocationSettings = {
        ...locSettingsRef.current,
        madhab: madhab === 'shafii' ? 'shafii' : 'hanafi',
      };
      setWaqtLocationSettingsState(next);
      locSettingsRef.current = next;
      saveWaqtLocationSettings(next);
      refreshDailyPrayerTimesFromApi(true, next);
    },
    [refreshDailyPrayerTimesFromApi]
  );

  // Quran reader actions
  const setQuranTheme = useCallback((theme: QuranTheme) => {
    setQuranReaderPrefsState((prev) => {
      const next = { ...prev, theme };
      saveQuranReaderPrefs(next);
      return next;
    });
    SoundEngine.playTap();
  }, []);

  const adjustQuranFontScale = useCallback((delta: number) => {
    setQuranReaderPrefsState((prev) => {
      const nextScale = Math.min(
        1.45,
        Math.max(0.8, Number((prev.fontScale + delta).toFixed(2)))
      );
      const next = { ...prev, fontScale: nextScale };
      saveQuranReaderPrefs(next);
      return next;
    });
    SoundEngine.playTap();
  }, []);

  const toggleQuranFieldVisibility = useCallback(
    (fieldKey: 'showBnPron' | 'showEnPron' | 'showMeaning') => {
      setQuranReaderPrefsState((prev) => {
        const next = { ...prev, [fieldKey]: !prev[fieldKey] };
        saveQuranReaderPrefs(next);
        return next;
      });
      SoundEngine.playTap();
    },
    []
  );

  const toggleAyahBookmark = useCallback(
    (
      sourceType: 'para' | 'surah',
      paraNum: number,
      surahNum: number,
      ayahNum: number,
      surahNameBn: string
    ) => {
      const refKey = makeAyahRefKey(surahNum, ayahNum);
      setQuranBookmarksState((prev) => {
        const idx = prev.findIndex((b) => b.refKey === refKey);
        if (idx >= 0) {
          const next = [...prev];
          next.splice(idx, 1);
          saveQuranBookmarksList(next);
          SoundEngine.playTap();
          showToast(
            '🗑️ বুকমার্ক সরানো হয়েছে',
            `${surahNameBn} • আয়াত ${toBanglaDigits(ayahNum)}`
          );
          return next;
        } else {
          const entry: QuranBookmark = {
            refKey,
            sourceType,
            para: Number(paraNum) || 1,
            surah: Number(surahNum) || 1,
            ayah: Number(ayahNum) || 1,
            surahNameBn:
              surahNameBn || SURAH_NAMES_BN[surahNum] || `সূরা ${surahNum}`,
            timestamp: Date.now(),
          };
          const next = [entry, ...prev];
          saveQuranBookmarksList(next);
          const lastPayload: QuranLastRead = {
            para: entry.para,
            surah: entry.surah,
            ayah: entry.ayah,
            surahNameBn: entry.surahNameBn,
            updatedAt: entry.timestamp,
          };
          saveQuranLastReadStorage(lastPayload);
          setQuranLastReadState(lastPayload);
          SoundEngine.playSuccess();
          showToast(
            '🔖 বুকমার্ক সংরক্ষিত • এখানে শেষ করেছেন',
            `${entry.surahNameBn} • আয়াত ${toBanglaDigits(entry.ayah)}`
          );
          return next;
        }
      });
    },
    [showToast]
  );

  const saveAyahPersonalNote = useCallback(
    (
      sourceType: 'para' | 'surah',
      paraNum: number,
      surahNum: number,
      ayahNum: number,
      surahNameBn: string,
      textVal: string
    ) => {
      const trimmed = textVal.trim();
      const refKey = makeAyahRefKey(surahNum, ayahNum);
      setQuranNotesState((prev) => {
        const next = { ...prev };
        if (!trimmed) {
          delete next[refKey];
          saveQuranNotesMap(next);
          SoundEngine.playTap();
          showToast('নোট মুছে ফেলা হয়েছে');
          return next;
        }
        next[refKey] = {
          refKey,
          sourceType,
          para: Number(paraNum) || 1,
          surah: Number(surahNum) || 1,
          ayah: Number(ayahNum) || 1,
          surahNameBn:
            surahNameBn || SURAH_NAMES_BN[surahNum] || `সূরা ${surahNum}`,
          text: trimmed,
          timestamp: Date.now(),
        };
        saveQuranNotesMap(next);
        SoundEngine.playSuccess();
        showToast(
          '📝 ব্যক্তিগত নোট সংরক্ষিত হয়েছে',
          `${next[refKey].surahNameBn} • আয়াত ${toBanglaDigits(ayahNum)}`
        );
        return next;
      });
    },
    [showToast]
  );

  const deleteAyahPersonalNote = useCallback(
    (refKey: string) => {
      setQuranNotesState((prev) => {
        const next = { ...prev };
        delete next[refKey];
        saveQuranNotesMap(next);
        return next;
      });
      SoundEngine.playAlert();
      showToast('🗑️ নোট মুছে ফেলা হয়েছে');
    },
    [showToast]
  );

  const jumpToSavedQuranAyah = useCallback(
    (
      sourceType: 'para' | 'surah',
      paraNum: number,
      surahNum: number,
      ayahNum: number
    ) => {
      if (
        sourceType === 'surah' ||
        appStateRef.current.activeSection === 'surahs'
      ) {
        if (appStateRef.current.activeSection !== 'surahs') {
          switchSection('surahs');
        }
        setActiveSurahNumber(Number(surahNum));
        setPendingScrollAyahId(`surah-ayah-${surahNum}-${ayahNum}`);
      } else {
        if (appStateRef.current.activeSection !== 'quran') {
          switchSection('quran');
        }
        setActiveParaNumber(Number(paraNum));
        setPendingScrollAyahId(`para-ayah-${paraNum}-${ayahNum}`);
      }
      SoundEngine.playSuccess();
    },
    [switchSection]
  );

  const resumeQuranLastRead = useCallback(() => {
    if (!quranLastRead) return;
    const para = quranLastRead.para || 1;
    setActiveParaNumber(para);
    setPendingScrollAyahId(`para-ayah-${para}-${quranLastRead.ayah}`);
  }, [quranLastRead]);

  const clearPendingScrollAyah = useCallback(() => {
    setPendingScrollAyahId(null);
  }, []);

  // Backup Export / Import
  const exportQadrBackupJson = useCallback(() => {
    const en = langRef.current === 'en';
    if (typeof window === 'undefined') return;
    try {
      const backupPayload = {
        app: 'Qadr (ক্বদর)',
        version: 1,
        exportedAt: new Date().toISOString(),
        guestName,
        appUiLanguage: langRef.current,
        waqtLocationSettings: locSettingsRef.current,
        appState: appStateRef.current,
        quranReaderPrefs,
        quranBookmarks,
        quranNotes,
        quranLastRead,
      };
      const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateTag = getDateKey(new Date());
      a.href = url;
      a.download = `Qadr-backup-${dateTag}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      SoundEngine.playSuccess();
      showToast(
        en ? '💾 Backup Exported Successfully' : '💾 ব্যাকআপ ফাইল ডাউনলোড হয়েছে',
        `Qadr-backup-${dateTag}.json`
      );
    } catch {
      SoundEngine.playAlert();
      showToast(
        en ? 'Could not export backup' : 'ব্যাকআপ তৈরি করতে সমস্যা হয়েছে'
      );
    }
  }, [
    guestName,
    quranBookmarks,
    quranLastRead,
    quranNotes,
    quranReaderPrefs,
    showToast,
  ]);

  const importQadrBackupJson = useCallback(
    (file: File) => {
      const en = langRef.current === 'en';
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(String(e.target?.result || '{}'));
          if (!parsed || typeof parsed !== 'object' || !parsed.appState) {
            throw new Error('Invalid backup format');
          }

          if (typeof parsed.guestName === 'string' && parsed.guestName.trim()) {
            const g = parsed.guestName.trim();
            safeLocalStorageSet(GUEST_NAME_STORAGE_KEY, g);
            setGuestName(g);
          }

          if (
            parsed.waqtLocationSettings &&
            typeof parsed.waqtLocationSettings === 'object'
          ) {
            const nextLoc = {
              ...locSettingsRef.current,
              ...parsed.waqtLocationSettings,
            };
            setWaqtLocationSettingsState(nextLoc);
            locSettingsRef.current = nextLoc;
            saveWaqtLocationSettings(nextLoc);
          }

          if (parsed.appState && typeof parsed.appState === 'object') {
            const cur = appStateRef.current;
            const nextState: AppState = {
              ...cur,
              ...parsed.appState,
              user: {
                ...cur.user,
                ...(parsed.appState.user || {}),
                isGuest: true,
              },
              tasbih: { ...cur.tasbih, ...(parsed.appState.tasbih || {}) },
              notifPrefs: {
                ...cur.notifPrefs,
                ...(parsed.appState.notifPrefs || {}),
              },
            };
            persistAppState(nextState);
          }

          if (
            parsed.quranReaderPrefs &&
            typeof parsed.quranReaderPrefs === 'object'
          ) {
            setQuranReaderPrefsState((prev) => {
              const next = { ...prev, ...parsed.quranReaderPrefs };
              saveQuranReaderPrefs(next);
              return next;
            });
          }

          if (Array.isArray(parsed.quranBookmarks)) {
            saveQuranBookmarksList(parsed.quranBookmarks);
            setQuranBookmarksState(parsed.quranBookmarks);
          }

          if (parsed.quranNotes && typeof parsed.quranNotes === 'object') {
            saveQuranNotesMap(parsed.quranNotes);
            setQuranNotesState(parsed.quranNotes);
          }

          if (
            parsed.quranLastRead &&
            typeof parsed.quranLastRead === 'object'
          ) {
            safeLocalStorageSet(
              QURAN_LAST_READ_KEY,
              JSON.stringify(parsed.quranLastRead)
            );
            setQuranLastReadState(parsed.quranLastRead);
          }

          refreshDailyPrayerTimesFromApi(false);
          SoundEngine.playSuccess();
          showToast(
            en
              ? '✅ Backup Restored Successfully'
              : '✅ ব্যাকআপ সফলভাবে রিস্টোর হয়েছে',
            en
              ? 'All prayer, Qada, dhikr, bookmarks & notes are restored'
              : 'সব নামাজ, কাজা, তাসবিহ, বুকমার্ক ও নোট ফিরে এসেছে'
          );
        } catch {
          SoundEngine.playAlert();
          showToast(
            en ? '❌ Invalid Backup JSON File' : '❌ সঠিক ব্যাকআপ ফাইল নয়',
            en
              ? 'Please select a valid Qadr JSON backup file'
              : 'অনুগ্রহ করে Qadr অ্যাপের বৈধ JSON ব্যাকআপ ফাইল দিন'
          );
        }
      };
      reader.readAsText(file);
    },
    [persistAppState, refreshDailyPrayerTimesFromApi, showToast]
  );

  const refreshOfflineAppCacheSafely = useCallback(async () => {
    const en = langRef.current === 'en';
    SoundEngine.playTap();
    try {
      await refreshOfflineShellCache();
      SoundEngine.playSuccess();
      showToast(
        en ? '✅ Offline Cache Refreshed' : '✅ অফলাইন ক্যাশ রিফ্রেশ সম্পন্ন',
        en
          ? 'App shell updated while keeping all your saved data safe'
          : 'আপনার সব ডেটা অক্ষত রেখেই অফলাইন ক্যাশ আপডেট করা হয়েছে'
      );
    } catch {
      showToast(
        en ? 'Offline cache check completed' : 'অফলাইন ক্যাশ চেক সম্পন্ন হয়েছে'
      );
    }
  }, [showToast]);

  const value: QadrContextValue = {
    mounted,
    now,
    nowMs,
    appState,
    appUiLanguage,
    isEn: appUiLanguage === 'en',
    guestName,
    soundEnabled,
    soundPreset,
    waqtLocationSettings,
    quranReaderPrefs,
    quranBookmarks,
    quranNotes,
    quranLastRead,
    activeParaNumber,
    activeSurahNumber,
    pendingScrollAyahId,
    waqtUndoDeadlines,
    qadaResolveUndoDeadlines,
    toasts,
    modalConfig,
    offlineStats,
    offlineRunning,
    offlinePaused,
    offlineError,
    isOnline,
    quranSavedDrawerOpen,

    switchSection,
    setAppUiLanguage,
    showToast,
    openCorrectionModal,
    closeCorrectionModal,
    saveGuestName,
    continueAsGuest,
    markWaqtStatus,
    undoWaqtStatus,
    promptUnlockWaqt,
    openAutoQadaInLedger,
    resolveQadaItem,
    undoResolvedQada,
    promptUnlockCompletedQada,
    promptEditQadaItem,
    promptDeleteQadaItem,
    selectTasbihDhikr,
    incrementTasbih,
    resetTasbihCount,
    toggleRamadanDay,
    toggleNofolDate,
    clearCurrentMonthNofol,
    toggleGlobalSound,
    setSoundPreset,
    testSynthesizedSound,
    toggleWaqtNotif,
    useGpsForPrayerTimes,
    selectManualWaqtCity,
    setAsrMadhabPreference,
    refreshDailyPrayerTimesFromApi,
    setQuranTheme,
    adjustQuranFontScale,
    toggleQuranFieldVisibility,
    toggleAyahBookmark,
    saveAyahPersonalNote,
    deleteAyahPersonalNote,
    setQuranSavedDrawerOpen,
    setActiveParaNumber,
    setActiveSurahNumber,
    jumpToSavedQuranAyah,
    resumeQuranLastRead,
    clearPendingScrollAyah,
    exportQadrBackupJson,
    importQadrBackupJson,
    refreshOfflineAppCacheSafely,
    startFullOfflinePackageDownload,
    pauseFullOfflinePackageDownload,
    refreshOfflineStats,
  };

  return <QadrContext.Provider value={value}>{children}</QadrContext.Provider>;
}

export function useQadr(): QadrContextValue {
  const ctx = useContext(QadrContext);
  if (!ctx) {
    throw new Error('useQadr must be used within a QadrProvider');
  }
  return ctx;
}
