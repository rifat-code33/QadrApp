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
  buildQadrBackupPayload,
  parseQadrBackupJson,
} from './backup-service';
import {
  APP_UI_LANG_KEY,
  APP_THEME_STORAGE_KEY,
  DEFAULT_QURAN_READER_PREFS,
  DEFAULT_WAQTS,
  DEFAULT_WAQT_LOCATION_SETTINGS,
  GUEST_NAME_STORAGE_KEY,
  PRESET_WAQT_CITIES,
  QURAN_BOOKMARKS_KEY,
  QURAN_LAST_READ_KEY,
  QURAN_NOTES_KEY,
  QURAN_READER_PREFS_KEY,
  SECTIONS_META,
  STORAGE_KEY,
  SURAH_NAMES_BN,
  WAQT_SETTINGS_STORAGE_KEY,
  createInitialAppState,
} from './constants';
import {
  OfflinePackageEngine,
  refreshOfflineShellCache,
  verifyNetworkConnectivity,
} from './offline-package';
import {
  applyTimingsToWaqts,
  fetchDailyPrayerTimes,
  hasPrayerTimesDateChanged,
  getPrayerTimesLocalDateKey,
  getPrayerTimesTimeZone,
  loadWaqtLocationSettings,
  PrayerTimesRequestManager,
  saveWaqtLocationSettings,
} from './prayer-times';
import {
  reformatWaqtsForLanguage,
  resetWaqtsForNewDay,
  runAutoQadaTransitions,
  syncDailyWaqtsFromQada,
} from './qada-helpers';
import {
  fetchSurahMetadataList,
  fetchVerifiedParaBundle,
  fetchVerifiedSurahBundle,
  verifyCompleteQuranPackage,
  getQuranBookmarks,
  getQuranLastRead,
  getQuranNotesMap,
  loadQuranReaderPrefs,
  saveQuranBookmarksList,
  saveQuranLastReadStorage,
  saveQuranNotesMap,
  saveQuranReaderPrefs,
} from './quran-service';
import {
  loadGuestProfileName,
  saveGuestProfileName,
} from './guest-profile';
import { SoundEngine } from './sound-engine';
import type {
  AppState,
  CorrectionModalConfig,
  OfflineProgressStats,
  PrayerCalculationMethod,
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
  isValidDateKey,
  makeAyahRefKey,
  safeLocalStorageGet,
  safeLocalStorageSet,
  toBanglaDigits,
} from './utils';

interface QadrContextValue {
  mounted: boolean;
  appTheme: 'light' | 'dark';
  now: Date;
  nowMs: number;
  appState: AppState;
  appUiLanguage: UiLanguage;
  isEn: boolean;
  guestName: string;
  soundEnabled: boolean;
  soundPreset: SoundPreset;
  waqtLocationSettings: WaqtLocationSettings;
  isDetectingLocation: boolean;
  isRefreshingPrayerTimes: boolean;
  prayerTimesError: boolean;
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
  setAppTheme: (theme: 'light' | 'dark') => void;
  setAppUiLanguage: (lang: UiLanguage) => void;
  showToast: (title: string, subtitle?: string) => void;
  openCorrectionModal: (cfg: CorrectionModalConfig) => void;
  closeCorrectionModal: () => void;
  saveGuestName: (rawName: string) => boolean;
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
  setPrayerCalculationMethod: (method: PrayerCalculationMethod) => void;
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
  startFullOfflinePackageDownload: () => Promise<void>;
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

function applyAppTheme(theme: 'light' | 'dark'): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('light', theme === 'light');
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.dataset.appTheme =
    theme === 'light' ? 'light' : 'cosmic';
}

export function QadrProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [appTheme, setAppThemeState] = useState<'light' | 'dark'>('dark');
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
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [isRefreshingPrayerTimes, setIsRefreshingPrayerTimes] = useState(false);
  const [prayerTimesError, setPrayerTimesError] = useState(false);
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
    totalAssets: 1,
    doneQuran: 0,
    totalQuran: 145,
    percent: 0,
    isComplete: false,
    downloadedBytes: 0,
    totalBytesEstimate: null,
    currentTask: '',
    failedResources: 0,
    persistentStorage: 'pending',
    storageUsageBytes: null,
    storageQuotaBytes: null,
  });
  const [offlineRunning, setOfflineRunning] = useState(false);
  const [offlinePaused, setOfflinePaused] = useState(false);
  const [offlineError, setOfflineError] = useState('');
  const [isOnline, setIsOnline] = useState(true);

  const appStateRef = useRef(appState);
  const langRef = useRef(appUiLanguage);
  const locSettingsRef = useRef(waqtLocationSettings);
  const prayerTimesDateKeyRef = useRef('');
  const prayerTimesInFlightKeyRef = useRef<string | null>(null);
  const locationSelectionIdRef = useRef(0);
  const prayerTimesReadyRef = useRef(false);
  const offlineResumeRequestedRef = useRef(false);
  const automaticOfflineResumeRef = useRef<() => void>(() => {});
  const prayerTimesRequestManagerRef = useRef(
    new PrayerTimesRequestManager()
  );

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
    const stats = OfflinePackageEngine.getProgressStats();
    if (stats.isComplete) {
      OfflinePackageEngine.markPackageComplete();
    }
    setOfflineStats(stats);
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
      const currentPrayerDateKey = getPrayerTimesLocalDateKey(
        settings,
        currentNow
      );
      if (currentPrayerDateKey) {
        prayerTimesDateKeyRef.current = currentPrayerDateKey;
      }
      const requestKey = `${currentPrayerDateKey || 'unknown'}_${settings.mode}_${settings.cityKey}_${settings.lat}_${settings.lon}_${settings.madhab}_${settings.calculationMethod || 'karachi'}_${getPrayerTimesTimeZone(settings) || ''}`;
      if (prayerTimesInFlightKeyRef.current === requestKey) return;
      prayerTimesInFlightKeyRef.current = requestKey;
      const requestManager = prayerTimesRequestManagerRef.current;
      const { requestId, signal } = requestManager.begin();
      prayerTimesReadyRef.current = false;
      setIsRefreshingPrayerTimes(true);
      setPrayerTimesError(false);
      const isSelectedLocation = () => {
        const selected = locSettingsRef.current;
        return (
          settings.mode === selected.mode &&
          settings.cityKey === selected.cityKey &&
          settings.lat === selected.lat &&
          settings.lon === selected.lon &&
          settings.madhab === selected.madhab &&
          settings.calculationMethod === selected.calculationMethod &&
          getPrayerTimesTimeZone(settings) === getPrayerTimesTimeZone(selected)
        );
      };

      try {
        const result = await fetchDailyPrayerTimes(
          settings,
          currentNow,
          signal
        );
        if (!requestManager.isCurrent(requestId) || !isSelectedLocation()) {
          return;
        }
        const updatedWaqts = applyTimingsToWaqts(
          appStateRef.current.waqts,
          result.timings,
          langRef.current
        );
        persistAppState({ ...appStateRef.current, waqts: updatedWaqts });
        prayerTimesReadyRef.current = true;
        if (result.localDateKey) {
          prayerTimesDateKeyRef.current = result.localDateKey;
        }
        setPrayerTimesError(false);
        if (showUserToast) {
          SoundEngine.playSuccess();
          showToast(
            result.source === 'cache'
              ? lang === 'en'
                ? '🕌 Saved Prayer Timings Loaded'
                : '🕌 সংরক্ষিত ওয়াক্তের সময় ব্যবহার করা হচ্ছে'
              : lang === 'en'
                ? '🕌 Daily Prayer Times Calculated'
                : '🕌 আজকের ওয়াক্তের সময় হিসাব করা হয়েছে',
            result.source === 'cache'
              ? lang === 'en'
                ? 'Using validated timings for this location and local date'
                : 'এই অবস্থান ও স্থানীয় তারিখের যাচাইকৃত সময় ব্যবহার হচ্ছে'
              : lang === 'en'
                ? settings.customLabelEn
                : settings.customLabelBn
          );
        }
      } catch (error) {
        if (
          requestManager.isCurrent(requestId) &&
          isSelectedLocation()
        ) {
          prayerTimesReadyRef.current = false;
          setPrayerTimesError(true);
          if (showUserToast) {
            showToast(
              lang === 'en' ? 'Prayer times unavailable' : 'ওয়াক্তের সময় পাওয়া যায়নি',
              error instanceof Error
                ? error.message
                : lang === 'en'
                  ? 'Could not calculate timings for this location.'
                  : 'এই অবস্থানের জন্য ওয়াক্তের সময় হিসাব করা যায়নি।'
            );
          }
        }
      } finally {
        requestManager.finish(requestId);
        if (
          requestManager.isCurrent(requestId)
        ) {
          setIsRefreshingPrayerTimes(false);
          if (prayerTimesInFlightKeyRef.current === requestKey) {
            prayerTimesInFlightKeyRef.current = null;
          }
        }
      }
    },
    [persistAppState, showToast]
  );

  const startFullOfflinePackageDownload = useCallback(
    async (askForConfirmation = true) => {
      if (typeof window === 'undefined') {
        return;
      }
      if (OfflinePackageEngine.isRunning) {
        if (!askForConfirmation) offlineResumeRequestedRef.current = true;
        return;
      }
      if (askForConfirmation && typeof navigator !== 'undefined' && navigator.onLine === false) {
        OfflinePackageEngine.lastError =
          langRef.current === 'en'
            ? 'Connect to the internet before downloading the offline package.'
            : 'অফলাইন প্যাকেজ ডাউনলোড করতে ইন্টারনেটে সংযোগ করুন।';
        refreshOfflineStats();
        return;
      }

      const en = langRef.current === 'en';
      if (
        askForConfirmation &&
        !window.confirm(
          en
            ? 'Download the app shell, required images, and the complete Quran? This may use significant mobile data and device storage.'
            : 'অ্যাপ শেল, প্রয়োজনীয় ছবি ও সম্পূর্ণ কুরআন ডাউনলোড করবেন? এতে উল্লেখযোগ্য মোবাইল ডেটা ও ডিভাইস স্টোরেজ ব্যবহার হতে পারে।'
        )
      ) {
        return;
      }

      OfflinePackageEngine.isRunning = true;
      OfflinePackageEngine.isPaused = false;
      OfflinePackageEngine.lastError = '';
      const downloadController = new AbortController();
      OfflinePackageEngine.downloadAbortController = downloadController;
      refreshOfflineStats();

      if (askForConfirmation) {
        SoundEngine.playTap();
        showToast(
          en ? '⬇️ Offline package download started' : '⬇️ সম্পূর্ণ অ্যাপ অফলাইন ডাউনলোড শুরু হয়েছে',
          en
            ? 'Saving the app shell, required images, and Quran content'
            : 'অ্যাপ শেল, প্রয়োজনীয় ছবি ও কুরআন শরীফ সংরক্ষিত হচ্ছে'
        );
      }

      try {
        if (!(await verifyNetworkConnectivity(downloadController.signal))) {
          throw new Error(
            en
              ? 'Internet disconnected — download paused. The saved resources are preserved.'
              : 'ইন্টারনেট বিচ্ছিন্ন — ডাউনলোড বিরতি হয়েছে। আগে সংরক্ষিত ডেটা অক্ষত আছে।'
          );
        }
        await OfflinePackageEngine.syncIndexFromStorage();
        await OfflinePackageEngine.initializeDownloadManifest();
        await OfflinePackageEngine.requestPersistentStorage();
        const minimumFreeSpaceBytes = 64 * 1024 * 1024;
        if (
          OfflinePackageEngine.storageUsageBytes !== null &&
          OfflinePackageEngine.storageQuotaBytes !== null &&
          OfflinePackageEngine.storageQuotaBytes -
            OfflinePackageEngine.storageUsageBytes <
            minimumFreeSpaceBytes
        ) {
          throw new Error(
            en
              ? 'Not enough browser storage is available. Free device storage and try again.'
              : 'ব্রাউজারে পর্যাপ্ত জায়গা নেই। ডিভাইসের জায়গা খালি করে আবার চেষ্টা করুন।'
          );
        }
        refreshOfflineStats();
        if (OfflinePackageEngine.isPaused) {
          OfflinePackageEngine.isRunning = false;
          OfflinePackageEngine.downloadAbortController = null;
          refreshOfflineStats();
          return;
        }
        await OfflinePackageEngine.preCacheAppAssets(
          refreshOfflineStats,
          downloadController.signal
        );
        if (OfflinePackageEngine.isPaused) {
          OfflinePackageEngine.isRunning = false;
          OfflinePackageEngine.currentTask = '';
          OfflinePackageEngine.downloadAbortController = null;
          refreshOfflineStats();
          return;
        }

        if (!OfflinePackageEngine.hasKey('surah_meta_list')) {
          await OfflinePackageEngine.checkpointResource(
            'quran:surah_meta_list',
            'Quran',
            'pending'
          );
          await fetchSurahMetadataList(downloadController.signal);
          if (
            !OfflinePackageEngine.hasKey('surah_meta_list') ||
            !(await OfflinePackageEngine.verifyStoredQuranRecord('surah_meta_list'))
          ) {
            throw new Error('Surah directory could not be saved for offline use.');
          }
          await OfflinePackageEngine.checkpointResource(
            'quran:surah_meta_list',
            'Quran',
            'completed'
          );
          refreshOfflineStats();
        }

        const tasks: Array<{
          key: string;
          load: () => Promise<unknown>;
        }> = [];
        for (let s = 1; s <= 114; s++) {
          if (!OfflinePackageEngine.hasKey(`surah_${s}`)) {
            tasks.push({
              key: `surah_${s}`,
              load: () => fetchVerifiedSurahBundle(s, downloadController.signal),
            });
          }
        }
        for (let p = 1; p <= 30; p++) {
          if (!OfflinePackageEngine.hasKey(`juz_${p}`)) {
            tasks.push({
              key: `juz_${p}`,
              load: () => fetchVerifiedParaBundle(p, downloadController.signal),
            });
          }
        }

        for (const task of tasks) {
          if (OfflinePackageEngine.isPaused) break;
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            throw new Error(
              en
                ? 'Internet disconnected — download paused. Saved resources are preserved.'
                : 'ইন্টারনেট বিচ্ছিন্ন — ডাউনলোড বিরতি হয়েছে। সংরক্ষিত ডেটা অক্ষত আছে।'
            );
          }
          const feature = 'Quran';
          await OfflinePackageEngine.checkpointResource(
            `quran:${task.key}`,
            feature,
            'pending'
          );
          OfflinePackageEngine.currentTask = `Quran content: ${task.key}`;
          refreshOfflineStats();
          try {
            await task.load();
            if (
              !OfflinePackageEngine.hasKey(task.key) ||
              !(await OfflinePackageEngine.verifyStoredQuranRecord(task.key))
            ) {
              throw new Error('Quran data could not be verified in local storage.');
            }
            await OfflinePackageEngine.checkpointResource(
              `quran:${task.key}`,
              feature,
              'completed'
            );
          } catch (error) {
            OfflinePackageEngine.failedResources += 1;
            await OfflinePackageEngine.checkpointResource(
              `quran:${task.key}`,
              feature,
              'failed'
            );
            throw error;
          }
          if (OfflinePackageEngine.isPaused) {
            OfflinePackageEngine.isRunning = false;
            OfflinePackageEngine.currentTask = '';
            OfflinePackageEngine.downloadAbortController = null;
            refreshOfflineStats();
            return;
          }
          OfflinePackageEngine.currentTask = '';
          refreshOfflineStats();
          await new Promise((resolve) => setTimeout(resolve, 50));
        }

        if (!OfflinePackageEngine.isPaused) {
          OfflinePackageEngine.currentTask = 'Verifying all Quran content';
          refreshOfflineStats();
          if (!(await verifyCompleteQuranPackage())) {
            throw new Error(
              'The Quran package is incomplete or internally inconsistent.'
            );
          }
          if (OfflinePackageEngine.isPaused) {
            OfflinePackageEngine.isRunning = false;
            OfflinePackageEngine.currentTask = '';
            OfflinePackageEngine.downloadAbortController = null;
            refreshOfflineStats();
            return;
          }
          OfflinePackageEngine.currentTask = 'Verifying and activating offline assets';
          refreshOfflineStats();
          await OfflinePackageEngine.commitAppAssetStage();
          await OfflinePackageEngine.requestPersistentStorage();
          OfflinePackageEngine.isRunning = false;
          OfflinePackageEngine.downloadAbortController = null;
          refreshOfflineStats();
          if (OfflinePackageEngine.getProgressStats().isComplete) {
            OfflinePackageEngine.markPackageComplete();
            SoundEngine.playSuccess();
            showToast(
              en ? '✅ Offline package saved' : '✅ অফলাইন প্যাকেজ সংরক্ষিত',
              en
                ? 'The app shell, required images, and complete Quran were saved.'
                : 'অ্যাপ শেল, প্রয়োজনীয় ছবি ও সম্পূর্ণ কুরআন সংরক্ষিত হয়েছে'
            );
          }
        }
        if (OfflinePackageEngine.isPaused) {
          OfflinePackageEngine.isRunning = false;
          OfflinePackageEngine.currentTask = '';
          OfflinePackageEngine.downloadAbortController = null;
          refreshOfflineStats();
        }
      } catch (err) {
        OfflinePackageEngine.isRunning = false;
        OfflinePackageEngine.downloadAbortController = null;
        if (OfflinePackageEngine.isPaused) {
          OfflinePackageEngine.currentTask = '';
          OfflinePackageEngine.lastError = '';
          refreshOfflineStats();
          return;
        }
        OfflinePackageEngine.lastError =
          err instanceof Error
            ? err.message
            : en
              ? 'The download stopped unexpectedly. Resume to try again.'
              : 'নেটওয়ার্ক ত্রুটির কারণে বিরতি হয়েছে — পুনরায় চালু করে চেষ্টা করুন।';
        refreshOfflineStats();
      } finally {
        if (offlineResumeRequestedRef.current) {
          offlineResumeRequestedRef.current = false;
          window.setTimeout(() => automaticOfflineResumeRef.current(), 0);
        }
      }
    },
    [refreshOfflineStats, showToast]
  );

  useEffect(() => {
    automaticOfflineResumeRef.current = () => {
      void startFullOfflinePackageDownload(false);
    };
  }, [startFullOfflinePackageDownload]);

  const pauseFullOfflinePackageDownload = useCallback(() => {
    OfflinePackageEngine.isPaused = true;
    OfflinePackageEngine.downloadAbortController?.abort();
    refreshOfflineStats();
    SoundEngine.playTap();
  }, [refreshOfflineStats]);

  // Client initialization after mount (SSR/Hydration safe)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prayerTimesRequestManager = prayerTimesRequestManagerRef.current;
    let disposed = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const checkServiceWorkerUpdate = (
      registration?: ServiceWorkerRegistration
    ) => {
      if (!('serviceWorker' in navigator) || navigator.onLine === false) return;

      void (registration
        ? Promise.resolve(registration)
        : navigator.serviceWorker.getRegistration('/')
      )
        .then((currentRegistration) => currentRegistration?.update())
        .catch((error: unknown) => {
          console.error('Service worker update check failed:', error);
        });
    };

    const handleOnline = () => {
      setIsOnline(true);
      checkServiceWorkerUpdate();
      refreshOfflineStats();
      void refreshDailyPrayerTimesFromApi();
      if (!OfflinePackageEngine.getProgressStats().isComplete) {
        void startFullOfflinePackageDownload(false);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      if (OfflinePackageEngine.isRunning) {
        OfflinePackageEngine.isPaused = true;
        OfflinePackageEngine.downloadAbortController?.abort();
      }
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

      const savedTheme = safeLocalStorageGet(APP_THEME_STORAGE_KEY);
      const initialTheme: 'light' | 'dark' =
        savedTheme === 'light' ? 'light' : 'dark';
      setAppThemeState(initialTheme);
      applyAppTheme(initialTheme);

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
      if (isValidDateKey(loaded.lastTrackedDateKey)) {
        if (todayKey > loaded.lastTrackedDateKey) {
          loaded = resetWaqtsForNewDay(loaded, todayKey, initialLang);
        } else {
          loaded.waqts = reformatWaqtsForLanguage(loaded.waqts, initialLang);
        }
      } else {
        loaded.lastTrackedDateKey = todayKey;
        loaded.waqts = reformatWaqtsForLanguage(loaded.waqts, initialLang);
      }

      const isValidSection = SECTIONS_META.some(
        (s) => s.id === loaded.activeSection
      );
      if (!isValidSection) {
        loaded.activeSection = 'dashboard';
      }

      persistAppState(loaded);
      applySectionCssVars(loaded.activeSection);

      // 3. Load Guest Name, Location Settings, Quran Prefs/Bookmarks/Notes/LastRead
      setGuestName(loadGuestProfileName());

      const locSettings = loadWaqtLocationSettings();
      setWaqtLocationSettingsState(locSettings);
      locSettingsRef.current = locSettings;
      prayerTimesDateKeyRef.current =
        getPrayerTimesLocalDateKey(locSettings, currentNow) || '';

      setQuranReaderPrefsState(loadQuranReaderPrefs());
      setQuranBookmarksState(getQuranBookmarks());
      setQuranNotesState(getQuranNotesMap());
      setQuranLastReadState(getQuranLastRead());

      setMounted(true);

      // 4. Refresh daily prayer times
      void refreshDailyPrayerTimesFromApi(false, locSettings, initialLang);

      // 5. Register service worker if present
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistration('/')
          .then((registration) => {
            if (!registration) {
              return navigator.serviceWorker.register('/sw.js');
            }

            checkServiceWorkerUpdate(registration);
            return registration;
          })
          .catch((error: unknown) => {
            console.error('Service worker registration failed:', error);
          });
      }

      // 6. Sync offline IndexedDB package
      OfflinePackageEngine.syncIndexFromStorage().then(() => {
        if (disposed) return;
        void (async () => {
          await OfflinePackageEngine.initializeDownloadManifest();
          const stats = OfflinePackageEngine.getProgressStats();
          if (stats.doneQuran === stats.totalQuran) {
            await verifyCompleteQuranPackage();
          }
          if (disposed) return;
          refreshOfflineStats();
          if (
            navigator.onLine !== false &&
            !OfflinePackageEngine.getProgressStats().isComplete
          ) {
            void startFullOfflinePackageDownload(false);
          }
        })();
      }).catch((error: unknown) => {
        console.error('Offline package recovery failed:', error);
        OfflinePackageEngine.lastError =
          error instanceof Error
            ? error.message
            : 'Offline package recovery failed.';
        refreshOfflineStats();
      });

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      // 7. Live 1-second clock & auto-qada transition interval
      timer = setInterval(() => {
        const tickNow = new Date();
        const tickMs = tickNow.getTime();
        setNow(tickNow);
        setNowMs(tickMs);

        const tickDateKey = getDateKey(tickNow);
        const prayerDateKey = getPrayerTimesLocalDateKey(
          locSettingsRef.current,
          tickNow
        );
        if (
          hasPrayerTimesDateChanged(
            prayerTimesDateKeyRef.current,
            prayerDateKey
          )
        ) {
          prayerTimesDateKeyRef.current = prayerDateKey || '';
          void refreshDailyPrayerTimesFromApi();
        }
        let current = appStateRef.current;
        if (
          isValidDateKey(current.lastTrackedDateKey) &&
          tickDateKey > current.lastTrackedDateKey
        ) {
          current = resetWaqtsForNewDay(
            current,
            tickDateKey,
            langRef.current
          );
          persistAppState(current);
        }

        if (prayerTimesReadyRef.current) {
          const checked = runAutoQadaTransitions(
            current,
            tickNow,
            langRef.current
          );
          if (checked.changed) {
            persistAppState(checked.nextState);
          }
        }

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
      if (timer) clearInterval(timer);
      prayerTimesRequestManager.cancel();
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

  const setAppTheme = useCallback((theme: 'light' | 'dark') => {
    setAppThemeState(theme);
    safeLocalStorageSet(APP_THEME_STORAGE_KEY, theme);
    applyAppTheme(theme);
    SoundEngine.playTap();
  }, []);

  const setAppUiLanguage = useCallback(
    (lang: UiLanguage) => {
      const normalized: UiLanguage = lang === 'en' ? 'en' : 'bn';
      setAppUiLanguageState(normalized);
      langRef.current = normalized;
      safeLocalStorageSet(APP_UI_LANG_KEY, normalized);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = normalized;
      }
      const cur = appStateRef.current;
      persistAppState({
        ...cur,
        waqts: reformatWaqtsForLanguage(cur.waqts, normalized),
      });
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
    [persistAppState, showToast]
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
      if (!rawName) {
        showToast(
          langRef.current === 'en'
            ? 'Name cannot be empty'
            : 'নাম খালি রাখা যাবে না'
        );
        return false;
      }
      const savedName = saveGuestProfileName(rawName);
      if (!savedName) {
        showToast(
          langRef.current === 'en'
            ? 'Profile could not be saved'
            : 'প্রোফাইল সংরক্ষণ করা যায়নি',
          langRef.current === 'en'
            ? 'Check available browser storage and try again.'
            : 'ব্রাউজারের স্টোরেজ যাচাই করে আবার চেষ্টা করুন।'
        );
        return false;
      }
      setGuestName(savedName);

      const cur = appStateRef.current;
      if (!cur.user || cur.user.isGuest) {
        persistAppState({
          ...cur,
          user: {
            ...(cur.user || {}),
            name: savedName,
            age: '',
            contact: '',
            verified: false,
            isGuest: true,
          },
        });
      }

      SoundEngine.playSuccess();
      showToast(
        '✓ গেস্ট নাম সেভ হয়েছে',
        `স্বাগতম, ${savedName}`
      );
      return true;
    },
    [persistAppState, showToast]
  );

  const continueAsGuest = useCallback(
    (typedName?: string) => {
      const trimmed = (typedName ?? '').trim();
      let effectiveName = guestName;
      if (trimmed) {
        const savedName = saveGuestProfileName(trimmed);
        if (savedName) {
          setGuestName(savedName);
          effectiveName = savedName;
        } else {
          showToast(
            langRef.current === 'en'
              ? 'Profile could not be saved'
              : 'প্রোফাইল সংরক্ষণ করা যায়নি',
            langRef.current === 'en'
              ? 'You can still continue as a guest without a saved name.'
              : 'নাম সংরক্ষণ না করেও গেস্ট হিসেবে চালিয়ে যেতে পারবেন।'
          );
        }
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
      if (!prayerTimesReadyRef.current) {
        showToast(
          langRef.current === 'en'
            ? 'Prayer times are still being calculated'
            : 'ওয়াক্তের সময় হিসাব হচ্ছে',
          langRef.current === 'en'
            ? 'Wait for the selected location’s timings before tracking Salah.'
            : 'নামাজের হিসাব দেওয়ার আগে নির্বাচিত অবস্থানের ওয়াক্তের সময় আসা পর্যন্ত অপেক্ষা করুন।'
        );
        return;
      }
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
              'btn-bubble px-4 py-2 rounded-xl bg-linear-to-r from-emerald-500 to-teal-500 text-slate-950 text-sm font-extrabold shadow-lg',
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

  const resolveQadaItem = useCallback(
    (id: string) => {
      const cur = appStateRef.current;
      const target = cur.qadaList.find((q) => q.id === id);
      if (!target) return;

      const nextWaqts = syncDailyWaqtsFromQada(
        cur.waqts,
        target,
        true,
        new Date()
      );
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

      const nextWaqts = syncDailyWaqtsFromQada(
        cur.waqts,
        item,
        false,
        new Date()
      );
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
              'btn-bubble px-4 py-2 rounded-xl bg-linear-to-r from-purple-500 to-indigo-500 text-white text-sm font-extrabold shadow-lg',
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

      const modalBtns: CorrectionModalConfig['buttons'] = [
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
          'btn-bubble px-4 py-2 rounded-xl bg-linear-to-r from-purple-500 to-indigo-600 text-white text-xs sm:text-sm font-extrabold',
        onClick: (editedDate?: string, editedDay?: string) => {
          const newDate = (editedDate ?? '').trim();
          const newDay = (editedDay ?? '').trim();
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
    const selectionId = ++locationSelectionIdRef.current;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setIsDetectingLocation(false);
      const fallback: WaqtLocationSettings = {
        ...locSettingsRef.current,
        mode: 'city',
        cityKey: 'dhaka',
        lat: PRESET_WAQT_CITIES.dhaka.lat,
        lon: PRESET_WAQT_CITIES.dhaka.lon,
        timeZone: 'Asia/Dhaka',
        customLabelBn: PRESET_WAQT_CITIES.dhaka.labelBn,
        customLabelEn: PRESET_WAQT_CITIES.dhaka.labelEn,
      };
      setWaqtLocationSettingsState(fallback);
      locSettingsRef.current = fallback;
      saveWaqtLocationSettings(fallback);
      refreshDailyPrayerTimesFromApi(true, fallback);
      return;
    }

    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (selectionId !== locationSelectionIdRef.current) return;
        setIsDetectingLocation(false);
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        const next: WaqtLocationSettings = {
          ...locSettingsRef.current,
          mode: 'gps',
          lat,
          lon,
          timeZone: getPrayerTimesTimeZone({
            ...locSettingsRef.current,
            mode: 'gps',
            lat,
            lon,
            timeZone: undefined,
          }) || undefined,
          customLabelBn: `GPS অবস্থান (${toBanglaDigits(lat.toFixed(2))}°, ${toBanglaDigits(lon.toFixed(2))}°)`,
          customLabelEn: `GPS Location (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
        };
        setWaqtLocationSettingsState(next);
        locSettingsRef.current = next;
        saveWaqtLocationSettings(next);
        refreshDailyPrayerTimesFromApi(true, next);
      },
      () => {
        if (selectionId !== locationSelectionIdRef.current) return;
        setIsDetectingLocation(false);
        const fallback: WaqtLocationSettings = {
          ...locSettingsRef.current,
          mode: 'city',
          cityKey: 'dhaka',
          lat: PRESET_WAQT_CITIES.dhaka.lat,
          lon: PRESET_WAQT_CITIES.dhaka.lon,
          timeZone: 'Asia/Dhaka',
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
        timeZone: getPrayerTimesTimeZone({
          ...locSettingsRef.current,
          mode: 'city',
          cityKey: cityKey in PRESET_WAQT_CITIES ? cityKey : 'dhaka',
          lat: city.lat,
          lon: city.lon,
          timeZone: undefined,
        }) || undefined,
        customLabelBn: city.labelBn,
        customLabelEn: city.labelEn,
      };
      locationSelectionIdRef.current += 1;
      setIsDetectingLocation(false);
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
      locationSelectionIdRef.current += 1;
      setIsDetectingLocation(false);
      setWaqtLocationSettingsState(next);
      locSettingsRef.current = next;
      saveWaqtLocationSettings(next);
      refreshDailyPrayerTimesFromApi(true, next);
    },
    [refreshDailyPrayerTimesFromApi]
  );

  const setPrayerCalculationMethod = useCallback(
    (method: PrayerCalculationMethod) => {
      const next: WaqtLocationSettings = {
        ...locSettingsRef.current,
        calculationMethod: method,
      };
      locationSelectionIdRef.current += 1;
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
        }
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
      const backupPayload = buildQadrBackupPayload({
        guestName,
        appUiLanguage: langRef.current,
        waqtLocationSettings: locSettingsRef.current,
        appState: appStateRef.current,
        quranReaderPrefs,
        quranBookmarks,
        quranNotes,
        quranLastRead,
      });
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
      setTimeout(() => URL.revokeObjectURL(url), 1000);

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
      if (file.size > 10 * 1024 * 1024) {
        showToast(
          en ? '❌ Backup file is too large' : '❌ ব্যাকআপ ফাইলটি অনেক বড়',
          en
            ? 'Choose a JSON backup smaller than 10 MB'
            : '১০ এমবির কম আকারের JSON ব্যাকআপ নির্বাচন করুন'
        );
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const contents = e.target?.result;
          if (typeof contents !== 'string') {
            throw new Error('Backup file could not be read as text');
          }
          const parsed = parseQadrBackupJson(contents);

          const restoredLang = parsed.appUiLanguage ?? langRef.current;
          const restoredGuestName =
            parsed.guestName === undefined ? undefined : parsed.guestName.trim();
          const restoredLocation = parsed.waqtLocationSettings
            ? {
                ...locSettingsRef.current,
                ...parsed.waqtLocationSettings,
                timeZone: parsed.waqtLocationSettings.timeZone,
              }
            : null;
          const nextLoc = restoredLocation
            ? {
                ...restoredLocation,
                timeZone:
                  getPrayerTimesTimeZone(restoredLocation) ||
                  DEFAULT_WAQT_LOCATION_SETTINGS.timeZone,
              }
            : null;
          if (nextLoc) {
            locationSelectionIdRef.current += 1;
            setIsDetectingLocation(false);
          }
          let nextState: AppState | null = null;
          if (parsed.appState) {
            const cur = appStateRef.current;
            const importedState: AppState = {
              ...cur,
              ...parsed.appState,
              waqts: parsed.appState.waqts
                ? parsed.appState.waqts.map((waqt) => ({
                    ...waqt,
                    autoQadaLogged: waqt.autoQadaLogged ?? false,
                  }))
                : cur.waqts,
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
            const validSec = SECTIONS_META.some(
              (s) => s.id === importedState.activeSection
            );
            if (!validSec) {
              importedState.activeSection = 'dashboard';
            }
            importedState.waqts = reformatWaqtsForLanguage(
              importedState.waqts,
              restoredLang
            );
            nextState = importedState;
          }

          const nextPrefs = parsed.quranReaderPrefs
            ? { ...quranReaderPrefs, ...parsed.quranReaderPrefs }
            : null;
          const storageUpdates = new Map<string, string | null>();
          if (parsed.appUiLanguage !== undefined) {
            storageUpdates.set(APP_UI_LANG_KEY, restoredLang);
          }
          if (restoredGuestName !== undefined) {
            storageUpdates.set(
              GUEST_NAME_STORAGE_KEY,
              restoredGuestName || null
            );
          }
          if (nextLoc) {
            storageUpdates.set(
              WAQT_SETTINGS_STORAGE_KEY,
              JSON.stringify(nextLoc)
            );
          }
          if (nextState) {
            storageUpdates.set(STORAGE_KEY, JSON.stringify(nextState));
          }
          if (nextPrefs) {
            storageUpdates.set(
              QURAN_READER_PREFS_KEY,
              JSON.stringify(nextPrefs)
            );
          }
          if (parsed.quranBookmarks) {
            storageUpdates.set(
              QURAN_BOOKMARKS_KEY,
              JSON.stringify(parsed.quranBookmarks)
            );
          }
          if (parsed.quranNotes) {
            storageUpdates.set(
              QURAN_NOTES_KEY,
              JSON.stringify(parsed.quranNotes)
            );
          }
          if (parsed.quranLastRead !== undefined) {
            storageUpdates.set(
              QURAN_LAST_READ_KEY,
              parsed.quranLastRead
                ? JSON.stringify(parsed.quranLastRead)
                : null
            );
          }

          const previousValues = new Map<string, string | null>();
          const appliedKeys: string[] = [];
          try {
            for (const key of storageUpdates.keys()) {
              previousValues.set(key, window.localStorage.getItem(key));
            }
            for (const [key, value] of storageUpdates) {
              if (value === null) {
                window.localStorage.removeItem(key);
              } else {
                window.localStorage.setItem(key, value);
              }
              appliedKeys.push(key);
            }
          } catch (storageError) {
            let rollbackFailed = false;
            for (const key of appliedKeys.reverse()) {
              try {
                const previousValue = previousValues.get(key);
                if (previousValue === null || previousValue === undefined) {
                  window.localStorage.removeItem(key);
                } else {
                  window.localStorage.setItem(key, previousValue);
                }
              } catch {
                rollbackFailed = true;
              }
            }
            throw new Error(
              rollbackFailed
                ? 'Backup restore failed and some prior data could not be restored.'
                : 'Backup restore failed before app state was changed.',
              { cause: storageError }
            );
          }

          if (parsed.appUiLanguage !== undefined) {
            setAppUiLanguageState(restoredLang);
            langRef.current = restoredLang;
            document.documentElement.lang = restoredLang;
          }
          if (restoredGuestName !== undefined) setGuestName(restoredGuestName);
          if (nextLoc) {
            setWaqtLocationSettingsState(nextLoc);
            locSettingsRef.current = nextLoc;
          }
          if (nextState) {
            appStateRef.current = nextState;
            setAppState(nextState);
            applySectionCssVars(nextState.activeSection);
          }
          if (nextPrefs) setQuranReaderPrefsState(nextPrefs);
          if (parsed.quranBookmarks) {
            setQuranBookmarksState(parsed.quranBookmarks);
          }
          if (parsed.quranNotes) setQuranNotesState(parsed.quranNotes);
          if (parsed.quranLastRead !== undefined) {
            setQuranLastReadState(parsed.quranLastRead);
          }
          refreshDailyPrayerTimesFromApi(false, nextLoc ?? undefined, restoredLang);
          SoundEngine.playSuccess();
          showToast(
            en
              ? '✅ Backup Restored Successfully'
              : '✅ ব্যাকআপ সফলভাবে রিস্টোর হয়েছে',
            en
              ? 'All prayer, Qada, dhikr, bookmarks & notes are restored'
              : 'সব নামাজ, কাজা, তাসবিহ, বুকমার্ক ও নোট ফিরে এসেছে'
          );
        } catch (error) {
          SoundEngine.playAlert();
          showToast(
            en ? '❌ Backup restore failed' : '❌ ব্যাকআপ রিস্টোর ব্যর্থ',
            error instanceof Error
              ? error.message
              : en
                ? 'Check the backup file and available storage, then retry'
                : 'ব্যাকআপ ফাইল ও স্টোরেজ যাচাই করে আবার চেষ্টা করুন'
          );
        }
      };
      reader.onerror = () => {
        SoundEngine.playAlert();
        showToast(
          en ? '❌ Could not read backup file' : '❌ ব্যাকআপ ফাইল পড়া যায়নি',
          en
            ? 'The file may be damaged or unavailable'
            : 'ফাইলটি ক্ষতিগ্রস্ত বা পড়ার অনুপযোগী হতে পারে'
        );
      };
      reader.onabort = () => {
        showToast(
          en ? 'Backup restore cancelled' : 'ব্যাকআপ রিস্টোর বাতিল করা হয়েছে'
        );
      };
      reader.readAsText(file);
    },
    [quranReaderPrefs, refreshDailyPrayerTimesFromApi, showToast]
  );

  const refreshOfflineAppCacheSafely = useCallback(async () => {
    const en = langRef.current === 'en';
    if (OfflinePackageEngine.isRunning) {
      showToast(
        en ? 'An offline download is already running' : 'অফলাইন ডাউনলোড চলছে',
        en
          ? 'Wait for it to finish or pause it before refreshing app files.'
          : 'অ্যাপ ফাইল রিফ্রেশের আগে ডাউনলোড শেষ বা বিরতি দিন।'
      );
      return;
    }
    SoundEngine.playTap();
    OfflinePackageEngine.isRunning = true;
    OfflinePackageEngine.isPaused = false;
    const refreshController = new AbortController();
    OfflinePackageEngine.downloadAbortController = refreshController;
    refreshOfflineStats();
    try {
      await refreshOfflineShellCache(refreshController.signal);
      SoundEngine.playSuccess();
      showToast(
        en ? '✅ Offline Cache Refreshed' : '✅ অফলাইন ক্যাশ রিফ্রেশ সম্পন্ন',
        en
          ? 'App shell updated while keeping all your saved data safe'
          : 'আপনার সব ডেটা অক্ষত রেখেই অফলাইন ক্যাশ আপডেট করা হয়েছে'
      );
    } catch (error) {
      if (OfflinePackageEngine.isPaused) {
        OfflinePackageEngine.currentTask = '';
        OfflinePackageEngine.lastError = '';
        return;
      }
      const message =
        error instanceof Error ? error.message : 'Unknown cache refresh error';
      showToast(
        en ? 'Offline cache refresh failed' : 'অফলাইন ক্যাশ রিফ্রেশ ব্যর্থ',
        message
      );
    } finally {
      OfflinePackageEngine.isRunning = false;
      OfflinePackageEngine.downloadAbortController = null;
      refreshOfflineStats();
    }
  }, [refreshOfflineStats, showToast]);

  const value: QadrContextValue = {
    mounted,
    appTheme,
    now,
    nowMs,
    appState,
    appUiLanguage,
    isEn: appUiLanguage === 'en',
    guestName,
    soundEnabled,
    soundPreset,
    waqtLocationSettings,
    isDetectingLocation,
    isRefreshingPrayerTimes,
    prayerTimesError,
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
    setAppTheme,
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
    setPrayerCalculationMethod,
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
