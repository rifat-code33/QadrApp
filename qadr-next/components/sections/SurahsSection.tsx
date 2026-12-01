'use client';

import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { SURAH_NAMES_BN } from '@/lib/constants';
import { useQadr } from '@/lib/app-context';
import { OfflinePackageEngine } from '@/lib/offline-package';
import {
  fetchSurahMetadataList,
  fetchVerifiedSurahBundle,
  searchCachedQuran,
  type QuranSearchResult,
} from '@/lib/quran-service';
import { SoundEngine } from '@/lib/sound-engine';
import type { SurahBundle, SurahMeta } from '@/lib/types';
import { toBanglaDigits } from '@/lib/utils';
import {
  AyahCard,
  QuranReadingToolbar,
  QuranSavedDrawer,
  QuranThemeSwitcher,
} from './QuranToolbar';

export default function SurahsSection() {
  const {
    mounted,
    isEn,
    appUiLanguage,
    quranReaderPrefs,
    activeSurahNumber,
    setActiveSurahNumber,
    pendingScrollAyahId,
    clearPendingScrollAyah,
    refreshOfflineStats,
  } = useQadr();

  const [surahList, setSurahList] = useState<SurahMeta[]>([]);
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [metadataError, setMetadataError] = useState(false);
  const [metadataReloadTick, setMetadataReloadTick] = useState(0);
  const [lengthFilter, setLengthFilter] = useState<'all' | 'large' | 'short'>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [textSearch, setTextSearch] = useState<{
    query: string;
    results: QuranSearchResult[];
    searchedSurahs: number;
    loading: boolean;
    error: boolean;
  }>({ query: '', results: [], searchedSurahs: 0, loading: false, error: false });
  const [searchTarget, setSearchTarget] = useState<{
    surahNumber: number;
    ayahNumber: number;
  } | null>(null);
  const query = searchQuery.trim().toLowerCase();

  const [reloadTick, setReloadTick] = useState(0);
  const currentKey = activeSurahNumber
    ? `${activeSurahNumber}_${appUiLanguage}_${reloadTick}`
    : '';
  const [fetchState, setFetchState] = useState<{
    loadedKey: string;
    bundle: SurahBundle | null;
    error: boolean;
  }>({ loadedKey: '', bundle: null, error: false });

  const loadingSurah =
    Boolean(activeSurahNumber) && fetchState.loadedKey !== currentKey;
  const surahBundle = activeSurahNumber ? fetchState.bundle : null;
  const surahError =
    Boolean(activeSurahNumber) &&
    fetchState.loadedKey === currentKey &&
    fetchState.error;

  useEffect(() => {
    let cancelled = false;
    fetchSurahMetadataList()
      .then((list) => {
        if (!cancelled) setSurahList(list);
      })
      .catch(() => {
        if (!cancelled) setMetadataError(true);
      })
      .finally(() => {
        if (!cancelled) setMetadataLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [metadataReloadTick]);

  useEffect(() => {
    if (!mounted || query.length < 3) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      setTextSearch({
        query,
        results: [],
        searchedSurahs: 0,
        loading: true,
        error: false,
      });
      void searchCachedQuran(query, 24, () => !cancelled)
        .then((result) => {
          if (!cancelled) {
            setTextSearch({ query, ...result, loading: false, error: false });
          }
        })
        .catch(() => {
          if (!cancelled) {
            setTextSearch({
              query,
              results: [],
              searchedSurahs: 0,
              loading: false,
              error: true,
            });
          }
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mounted, query]);

  useEffect(() => {
    if (!activeSurahNumber) return;
    let cancelled = false;

    fetchVerifiedSurahBundle(activeSurahNumber)
      .then((res) => {
        if (!cancelled) {
          setFetchState({ loadedKey: currentKey, bundle: res, error: false });
          refreshOfflineStats();
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchState({ loadedKey: currentKey, bundle: null, error: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeSurahNumber, appUiLanguage, currentKey, refreshOfflineStats]);

  useEffect(() => {
    if (
      !searchTarget ||
      loadingSurah ||
      !surahBundle ||
      surahBundle.number !== searchTarget.surahNumber
    ) {
      return;
    }
    const targetId = `surah-ayah-${searchTarget.surahNumber}-${searchTarget.ayahNumber}`;
    const timer = setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      setSearchTarget(null);
    }, 180);
    return () => clearTimeout(timer);
  }, [loadingSurah, searchTarget, surahBundle]);

  useEffect(() => {
    if (!loadingSurah && surahBundle && pendingScrollAyahId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(pendingScrollAyahId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        clearPendingScrollAyah();
      }, 160);
      return () => clearTimeout(timer);
    }
  }, [loadingSurah, surahBundle, pendingScrollAyahId, clearPendingScrollAyah]);

  const themeClass =
    quranReaderPrefs.theme === 'royal'
      ? 'qr-theme-royal'
      : quranReaderPrefs.theme === 'parchment'
        ? 'qr-theme-parchment'
        : 'qr-theme-emerald';

  const filtered = surahList.filter((s) => {
    if (lengthFilter === 'large' && s.numberOfAyahs <= 20) return false;
    if (lengthFilter === 'short' && s.numberOfAyahs > 20) return false;
    if (!query) return true;
    return (
      String(s.number) === query ||
      toBanglaDigits(s.number).includes(query) ||
      s.banglaName.toLowerCase().includes(query) ||
      s.englishName.toLowerCase().includes(query) ||
      s.name.includes(query)
    );
  });

  const activeCls =
    'qr-filter-button qr-filter-active btn-bubble min-h-11 whitespace-nowrap px-3 py-2 rounded-xl text-xs sm:px-4 sm:text-sm font-extrabold accent-bg text-slate-950 shadow-md';
  const inactiveCls =
    'qr-filter-button qr-filter-inactive btn-bubble min-h-11 whitespace-nowrap px-3 py-2 rounded-xl text-xs sm:px-4 sm:text-sm font-bold bg-white/5 border border-white/10 text-slate-300 hover:text-white';

  const bnTitle = activeSurahNumber
    ? SURAH_NAMES_BN[activeSurahNumber] || `সূরা ${activeSurahNumber}`
    : '';

  return (
    <section
      id="sec-surahs"
      className={`app-section section-fade-in space-y-6 quran-reader-scope ${themeClass}`}
      style={
        {
          '--qr-font-scale': String(quranReaderPrefs.fontScale || 1),
        } as CSSProperties
      }
    >
      <div className="glass-card qr-section-panel p-6 sm:p-7">
        <div className="qr-section-heading-row flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className="qr-section-kicker text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
              {isEn
                ? 'سُوَرُ الْقُرْآنِ • 114 SURAHS'
                : 'سُوَرُ الْقُرْآنِ • ১১৪টি সূরা সমূহ'}
            </span>
            <h2 className="qr-section-title text-2xl sm:text-3xl font-bold text-white mt-2">
              {isEn
                ? 'Surahs Directory (Long & Short Surahs)'
                : 'সূরা সমূহ (বড় ও ছোট সূরা)'}
            </h2>
            <p className="qr-section-subtitle text-sm text-slate-400 mt-1">
              {isEn
                ? 'Choose short Surahs for daily Salah or read full long Surahs'
                : 'নামাজে পাঠের জন্য ছোট সূরা অথবা সম্পূর্ণ বড় সূরা বেছে নিয়ে পড়ুন'}
            </p>
          </div>

          {activeSurahNumber ? (
            <button
              id="backToSurahListBtn"
              type="button"
              onClick={() => {
                setActiveSurahNumber(null);
                SoundEngine.playTap();
              }}
              className="qr-resume-button btn-bubble min-h-11 w-full px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-200 text-xs sm:w-auto sm:text-sm font-bold self-start sm:self-center"
            >
              {isEn ? '← Back to All Surahs' : '← সকল সূরার তালিকায় ফিরুন'}
            </button>
          ) : null}
        </div>

        {/* Customizable Reading Theme & Display Toolbar */}
        <div id="quranToolbarSurah" className="mt-5">
          <QuranReadingToolbar />
        </div>

        {/* Saved Bookmarks & Notes Drawer */}
        <div id="quranSavedDrawerSurah" className="mt-4">
          <QuranSavedDrawer />
        </div>

        {/* Filter Tabs & Search Bar */}
        {!activeSurahNumber ? (
          <div id="surahFilterControls" className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                id="surahFilterAllBtn"
                type="button"
                onClick={() => {
                  setLengthFilter('all');
                  SoundEngine.playTap();
                }}
                className={lengthFilter === 'all' ? activeCls : inactiveCls}
              >
                {isEn ? 'All Surahs (114)' : 'সব সূরা (১১৪)'}
              </button>
              <button
                id="surahFilterLargeBtn"
                type="button"
                onClick={() => {
                  setLengthFilter('large');
                  SoundEngine.playTap();
                }}
                className={lengthFilter === 'large' ? activeCls : inactiveCls}
              >
                {isEn
                  ? '📜 Long Surahs (> 20 Ayahs)'
                  : '📜 বড় সূরা (> ২০ আয়াত)'}
              </button>
              <button
                id="surahFilterShortBtn"
                type="button"
                onClick={() => {
                  setLengthFilter('short');
                  SoundEngine.playTap();
                }}
                className={lengthFilter === 'short' ? activeCls : inactiveCls}
              >
                {isEn
                  ? '🕌 Short Surahs (≤ 20 Ayahs)'
                  : '🕌 ছোট সূরা (≤ ২০ আয়াত)'}
              </button>
            </div>

            <div>
              <input
                id="surahSearchInput"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search Surah by name or number (e.g., Fatiha, Ikhlas, Mulk, 112)...'
                    : 'সূরার নাম বা নম্বর লিখে খুঁজুন (যেমন: ফাতিহা, ইখলাস, Mulk, 112)...'
                }
                className="qr-search-input w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
              />
              {query.length >= 3 ? (
                <div
                  id="quranFullTextSearchResults"
                  className="mt-3 space-y-2"
                  aria-live="polite"
                >
                  <p className="text-xs text-slate-300">
                    {textSearch.query !== query || textSearch.loading
                      ? isEn
                        ? 'Searching downloaded Quran text…'
                        : 'ডাউনলোড করা কুরআনের আয়াতে খোঁজা হচ্ছে…'
                      : isEn
                        ? `Full-text search checked ${textSearch.searchedSurahs} downloaded Surahs.`
                        : `${toBanglaDigits(textSearch.searchedSurahs)}টি ডাউনলোড করা সূরায় পূর্ণ-পাঠ অনুসন্ধান করা হয়েছে।`}
                  </p>
                  {textSearch.query === query && textSearch.error ? (
                    <p className="text-xs text-rose-300">
                      {isEn
                        ? 'Downloaded Quran text could not be searched.'
                        : 'ডাউনলোড করা কুরআনের পাঠ অনুসন্ধান করা যায়নি।'}
                    </p>
                  ) : null}
                  {textSearch.query === query
                    ? textSearch.results.map((result) => (
                    <button
                      type="button"
                      key={`${result.surahNumber}:${result.ayahNumber}`}
                      onClick={() => {
                        setSearchTarget({
                          surahNumber: result.surahNumber,
                          ayahNumber: result.ayahNumber,
                        });
                        setActiveSurahNumber(result.surahNumber);
                        SoundEngine.playTap();
                      }}
                      className="qr-reader-panel block w-full rounded-xl border border-amber-400/25 bg-black/35 p-3 text-left hover:border-amber-300/50"
                    >
                      <span className="block text-xs font-bold text-amber-200">
                        {result.surahName} · {isEn ? 'Ayah' : 'আয়াত'}{' '}
                        {toBanglaDigits(result.ayahNumber)}
                      </span>
                      <span
                        lang="ar"
                        dir="rtl"
                        className="mt-1 block font-arabic text-lg leading-relaxed text-white"
                      >
                        {result.arabic}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-200">
                        {isEn ? result.english : result.bangla}
                      </span>
                    </button>
                      ))
                    : null}
                  {!textSearch.loading &&
                  textSearch.query === query &&
                  !textSearch.error &&
                  textSearch.searchedSurahs > 0 &&
                  textSearch.results.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      {isEn
                        ? 'No matching downloaded ayah found.'
                        : 'ডাউনলোড করা সূরায় মিল পাওয়া যায়নি।'}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Surah Directory Grid OR Active Surah Reader */}
      {!activeSurahNumber ? (
        <div
          id="surahDirectoryGrid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
        >
          {metadataLoading ? (
            <div className="col-span-full glass-card qr-reader-panel p-6 text-center text-sm text-slate-300">
              {isEn ? 'Loading Surah directory…' : 'সূরার তালিকা লোড হচ্ছে…'}
            </div>
          ) : metadataError ? (
            <div className="col-span-full glass-card qr-reader-panel space-y-3 p-6 text-center text-sm text-rose-200">
              <p>
                {isEn
                  ? 'The Surah directory could not be loaded.'
                  : 'সূরার তালিকা লোড করা যায়নি।'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMetadataLoading(true);
                  setMetadataError(false);
                  setMetadataReloadTick((tick) => tick + 1);
                }}
                className="qr-action-primary btn-bubble min-h-11 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
              >
                {isEn ? 'Retry' : 'আবার চেষ্টা করুন'}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="col-span-full glass-card qr-reader-panel p-6 text-center text-sm text-slate-400">
              {isEn ? 'No matching Surah found' : 'কোনো সূরা খুঁজে পাওয়া যায়নি'}
            </div>
          ) : (
            filtered.map((s) => {
              const isShort = s.numberOfAyahs <= 20;
              const isCached =
                mounted && OfflinePackageEngine.hasKey(`surah_${s.number}`);
              const revLabel = isEn
                ? s.revelationType === 'মাক্কী'
                  ? 'Meccan'
                  : 'Medinan'
                : s.revelationType;

              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setActiveSurahNumber(s.number)}
                  className="gradient-border-card qr-surah-card flex min-w-0 items-center justify-between gap-2 p-3 text-left transition sm:gap-3 sm:p-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                    <div className="qr-surah-number w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 font-extrabold text-sm flex items-center justify-center shrink-0">
                      {isEn ? s.number : toBanglaDigits(s.number)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="qr-surah-title text-sm sm:text-base font-bold text-white truncate">
                          {isEn ? s.englishName : s.banglaName}
                        </span>
                        <span
                          className={`qr-surah-type shrink-0 whitespace-nowrap text-[10px] px-2 py-0.5 rounded-full ${
                            isShort
                              ? 'qr-surah-type-short'
                              : 'qr-surah-type-long'
                          }`}
                        >
                          {isShort
                            ? isEn
                              ? 'Short'
                              : 'ছোট সূরা'
                            : isEn
                              ? 'Long'
                              : 'বড় সূরা'}
                        </span>
                      </div>
                      <p className="qr-surah-meta text-xs text-slate-400 mt-0.5">
                        {isEn
                          ? `${revLabel} • Ayahs: ${s.numberOfAyahs}${isCached ? ' • ✓ Offline' : ''}`
                          : `${revLabel} • আয়াত: ${toBanglaDigits(s.numberOfAyahs)} টি ${isCached ? '• ✓ অফলাইন' : ''}`}
                      </p>
                    </div>
                  </div>
                  <span
                    className="qr-surah-arabic font-arabic text-xl text-amber-300 shrink-0"
                    dir="rtl"
                  >
                    {s.name}
                  </span>
                </button>
              );
            })
          )}
        </div>
      ) : (
        <div
          id="surahReaderContainer"
          className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_10rem]"
        >
          <div className="min-w-0 space-y-4">
            <div className="qr-mobile-theme-panel rounded-2xl border border-white/10 bg-black/40 p-3.5 md:hidden">
              <QuranThemeSwitcher />
            </div>
            {loadingSurah ? (
              <div className="glass-card qr-reader-panel p-8 text-center space-y-3">
                <div className="w-10 h-10 mx-auto rounded-full border-4 border-amber-400/30 border-t-amber-400 animate-spin" />
                <p className="qr-status-title text-sm font-bold text-amber-300">
                  {isEn
                    ? `Loading Surah ${activeSurahNumber}...`
                    : `সূরা ${bnTitle} লোড হচ্ছে...`}
                </p>
                <p className="qr-status-description text-xs text-slate-400">
                  {isEn
                    ? 'Fetching authentic Uthmani Arabic, transliteration & verified translation'
                    : 'বিশুদ্ধ উসমানী আরবি, উচ্চারণ ও বাংলা অনুবাদ আনা হচ্ছে'}
                </p>
              </div>
            ) : surahError || !surahBundle ? (
              <div className="glass-card qr-reader-panel p-6 text-center space-y-3 border border-rose-400/40">
                <p className="qr-status-title qr-status-error text-sm font-bold text-rose-300">
                  {isEn
                    ? 'Unable to load Surah offline or network unavailable.'
                    : 'সূরাটি লোড করা সম্ভব হয়নি (ইন্টারনেট সংযোগ পরীক্ষা করুন)।'}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadTick((n) => n + 1)}
                  className="qr-action-primary btn-bubble px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold"
                >
                  {isEn ? 'Retry' : 'আবার চেষ্টা করুন'}
                </button>
              </div>
            ) : (
              <>
                <div className="glass-card qr-reader-panel qr-reader-title-panel p-6 text-center space-y-2 border border-amber-400/40">
                  <span className="qr-reader-count text-xs font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-200">
                    {isEn
                      ? `Surah ${surahBundle.number} • ${surahBundle.revelationType === 'মাক্কী' ? 'Meccan' : 'Medinan'} • Ayahs: ${surahBundle.numberOfAyahs}`
                      : `সূরা ${toBanglaDigits(surahBundle.number)} • ${surahBundle.revelationType} • আয়াত: ${toBanglaDigits(surahBundle.numberOfAyahs)} টি`}
                  </span>
                  <h3 className="qr-reader-arabic-title font-arabic text-3xl sm:text-4xl font-bold text-white pt-1">
                    {surahBundle.arabicName}
                  </h3>
                  <p className="qr-reader-local-title text-base sm:text-lg font-bold text-amber-300">
                    {isEn
                      ? `${surahBundle.englishName} (${surahBundle.banglaName})`
                      : `${surahBundle.banglaName} (${surahBundle.englishName})`}
                  </p>
                  {surahBundle.number !== 1 && surahBundle.number !== 9 ? (
                    <p
                      className="qr-divider-arabic font-arabic text-2xl text-emerald-300 pt-2"
                      dir="rtl"
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  ) : null}
                </div>

                {surahBundle.ayahs.map((a) => (
                  <AyahCard
                    key={`${surahBundle.number}-${a.numberInSurah}`}
                    id={`surah-ayah-${surahBundle.number}-${a.numberInSurah}`}
                    sourceType="surah"
                    paraNum={a.juz || 1}
                    surahNum={surahBundle.number}
                    ayahNum={a.numberInSurah}
                    surahLabel={
                      isEn ? surahBundle.englishName : surahBundle.banglaName
                    }
                    badgeText={
                      isEn
                        ? `Ayah ${a.numberInSurah} • Para ${a.juz}`
                        : `আয়াত ${toBanglaDigits(a.numberInSurah)} • পারা ${toBanglaDigits(a.juz)}`
                    }
                    arabic={a.arabic}
                    transliteration={a.transliteration}
                    banglaMeaning={a.bangla}
                    englishMeaning={a.english}
                    animationDelayMs={Math.min(a.numberInSurah * 18, 280)}
                    badgeAccentTone="amber"
                  />
                ))}
              </>
          )}
          </div>
          <aside className="hidden md:block">
            <div className="sticky top-4">
              <QuranThemeSwitcher layout="stacked" />
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
