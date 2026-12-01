'use client';

import type { CSSProperties } from 'react';
import { useEffect, useState } from 'react';
import { PARA_NAMES_META } from '@/lib/constants';
import { useQadr } from '@/lib/app-context';
import { OfflinePackageEngine } from '@/lib/offline-package';
import { fetchVerifiedParaBundle } from '@/lib/quran-service';
import type { ParaBundle } from '@/lib/types';
import { toBanglaDigits } from '@/lib/utils';
import {
  AyahCard,
  QuranReadingToolbar,
  QuranSavedDrawer,
  QuranThemeSwitcher,
} from './QuranToolbar';

export default function QuranParaSection() {
  const {
    mounted,
    isEn,
    appUiLanguage,
    quranReaderPrefs,
    quranLastRead,
    activeParaNumber,
    setActiveParaNumber,
    resumeQuranLastRead,
    pendingScrollAyahId,
    clearPendingScrollAyah,
    refreshOfflineStats,
  } = useQadr();

  const [reloadTick, setReloadTick] = useState(0);
  const currentKey = `${activeParaNumber}_${appUiLanguage}_${reloadTick}`;
  const [fetchState, setFetchState] = useState<{
    loadedKey: string;
    bundle: ParaBundle | null;
    error: boolean;
  }>({ loadedKey: '', bundle: null, error: false });

  const loading = fetchState.loadedKey !== currentKey;
  const bundle = fetchState.bundle;
  const error = fetchState.loadedKey === currentKey && fetchState.error;

  useEffect(() => {
    let cancelled = false;

    fetchVerifiedParaBundle(activeParaNumber, appUiLanguage)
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
  }, [activeParaNumber, appUiLanguage, currentKey, refreshOfflineStats]);

  useEffect(() => {
    if (!loading && bundle && pendingScrollAyahId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(pendingScrollAyahId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        clearPendingScrollAyah();
      }, 160);
      return () => clearTimeout(timer);
    }
  }, [loading, bundle, pendingScrollAyahId, clearPendingScrollAyah]);

  const themeClass =
    quranReaderPrefs.theme === 'royal'
      ? 'qr-theme-royal'
      : quranReaderPrefs.theme === 'parchment'
        ? 'qr-theme-parchment'
        : 'qr-theme-emerald';

  const lastParaNum = Number(quranLastRead?.para || 0);
  const displayPara = quranLastRead?.para || 1;
  const displayAyah = quranLastRead?.ayah || 1;
  const activeMeta =
    PARA_NAMES_META.find((p) => p.num === activeParaNumber) ||
    PARA_NAMES_META[0];

  return (
    <section
      id="sec-quran"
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
                ? 'الْقُرْآنُ الْكَرِيمُ • 30 PARA QURAN READER'
                : 'الْقُرْآنُ الْكَرِيمُ • ৩০ পারা কুরআন পাঠ'}
            </span>
            <h2 className="qr-section-title text-2xl sm:text-3xl font-bold text-white mt-2">
              {isEn
                ? 'Al-Quran Al-Kareem (30 Paras with Ayahs)'
                : 'আল-কুরআনুল কারীম (৩০ পারা ও আয়াতসহ)'}
            </h2>
            <p className="qr-section-subtitle text-sm text-slate-400 mt-1">
              {isEn
                ? '100% authentic Uthmani Arabic, transliteration & verified translation'
                : '১০০% বিশুদ্ধ উসমানী আরবি টেক্সট, বাংলা ও ইংরেজি উচ্চারণ এবং বাংলা অনুবাদ'}
            </p>
          </div>
          <div
            id="quranLastReadBanner"
            className="qr-last-read px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-xs sm:text-sm text-emerald-200"
          >
            {isEn ? 'Last Read: ' : 'সর্বশেষ পঠিত: '}
            <strong id="quranLastReadLabel" className="qr-last-read-label text-white">
              {isEn
                ? `Para ${displayPara} • Ayah ${displayAyah}`
                : `পারা ${toBanglaDigits(displayPara)} • আয়াত ${toBanglaDigits(displayAyah)}`}
            </strong>
          </div>
        </div>

        {/* Customizable Reading Theme & Display Toolbar */}
        <div id="quranToolbarPara" className="mt-5">
          <QuranReadingToolbar />
        </div>

        {/* Saved Bookmarks & Notes Drawer */}
        <div id="quranSavedDrawerPara" className="mt-4">
          <QuranSavedDrawer />
        </div>

        {/* 30 Para Selector Grid */}
        <div className="mt-5 relative z-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="qr-control-label text-xs sm:text-sm font-extrabold text-white">
              {isEn
                ? 'Select Para (Para 1 — Para 30):'
                : 'পারা নির্বাচন করুন (পারা ১ — পারা ৩০):'}
            </span>
            {quranLastRead ? (
              <button
                id="resumeLastReadBtn"
                type="button"
                onClick={resumeQuranLastRead}
                className="qr-resume-button btn-bubble min-h-11 max-w-full px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold"
              >
                {isEn ? '🔖 Go to Last Read' : '🔖 সর্বশেষ আয়াতে যান'}
              </button>
            ) : null}
          </div>

          <div
            id="quranParaGrid"
            className="grid min-w-0 grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-5"
          >
            {PARA_NAMES_META.map((p, idx) => {
              const isActive = activeParaNumber === p.num;
              const isLastReadPara = lastParaNum === p.num;
              const isCached =
                mounted && OfflinePackageEngine.hasKey(`juz_${p.num}`);

              return (
                <button
                  key={p.num}
                  type="button"
                  onClick={() => setActiveParaNumber(p.num)}
                  style={{ animationDelay: `${Math.min(idx * 18, 320)}ms` }}
                  className={`qr-para-card min-w-0 p-3 text-left flex flex-col justify-between gap-2 sm:p-3.5 ${
                    isActive ? 'qr-para-card-active' : ''
                  } ${isLastReadPara ? 'qr-para-card-lastread' : ''}`}
                >
                  <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-1.5">
                    <span className="qr-para-badge max-w-full px-2 py-0.5 rounded-full text-xs font-extrabold tracking-wide sm:px-2.5">
                      {isEn ? `Para ${p.num}` : `পারা ${toBanglaDigits(p.num)}`}
                    </span>
                    {isLastReadPara ? (
                      <span
                        className={`qr-para-status-badge qr-para-status-lastread max-w-full text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                          isActive
                            ? 'bg-slate-950/85 text-amber-300'
                            : 'bg-amber-400/20 border border-amber-400/50 text-amber-200'
                        }`}
                      >
                        {isEn ? '🔖 Last' : '🔖 পঠিত'}
                      </span>
                    ) : isCached ? (
                      <span
                        className={`qr-para-status-badge qr-para-status-cached text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                          isActive
                            ? 'bg-slate-950/80 text-emerald-200'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        ✓
                      </span>
                    ) : null}
                  </div>
                  <span
                    className="font-arabic qr-para-arabic text-lg sm:text-xl leading-relaxed block text-right w-full py-0.5"
                    dir="rtl"
                    lang="ar"
                  >
                    {p.ar}
                  </span>
                  <span className="qr-para-sublabel text-xs sm:text-[13px] truncate w-full block">
                    {p.bn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Para Ayahs Reader Container */}
      <div
        id="quranParaReaderContainer"
        className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_10rem]"
      >
        <div className="min-w-0 space-y-4">
          <div className="qr-mobile-theme-panel rounded-2xl border border-white/10 bg-black/40 p-3.5 md:hidden">
            <QuranThemeSwitcher />
          </div>
          {loading ? (
            <div className="glass-card qr-reader-panel p-8 text-center space-y-3">
              <div className="w-10 h-10 mx-auto rounded-full border-4 border-emerald-400/30 border-t-emerald-400 animate-spin" />
              <p className="qr-status-title text-sm font-bold text-emerald-300">
                {isEn
                  ? `Loading Para ${activeParaNumber} (${activeMeta.bn})...`
                  : `পারা ${toBanglaDigits(activeParaNumber)} (${activeMeta.bn}) লোড হচ্ছে...`}
              </p>
              <p className="qr-status-description text-xs text-slate-400">
                {isEn
                  ? 'Fetching authentic Uthmani Arabic, transliteration & verified translation'
                  : 'বিশুদ্ধ উসমানী আরবি, উচ্চারণ ও বাংলা অনুবাদ আনা হচ্ছে'}
              </p>
            </div>
          ) : error || !bundle ? (
            <div className="glass-card qr-reader-panel p-6 text-center space-y-3 border border-rose-400/40">
              <p className="qr-status-title qr-status-error text-sm font-bold text-rose-300">
                {isEn
                  ? 'Unable to load Para offline or network unavailable.'
                  : 'এই পারাটি লোড করা সম্ভব হয়নি (ইন্টারনেট সংযোগ পরীক্ষা করুন)।'}
              </p>
              <button
                type="button"
                onClick={() => setReloadTick((n) => n + 1)}
                className="qr-action-primary btn-bubble px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
              >
                {isEn ? 'Retry' : 'আবার চেষ্টা করুন'}
              </button>
            </div>
          ) : (
            <>
              <div className="glass-card qr-reader-panel qr-reader-title-panel p-6 text-center space-y-2 border border-emerald-400/35">
                <span className="qr-reader-count text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                  {isEn
                    ? `Para ${activeParaNumber} • Total Ayahs: ${bundle.ayahs.length}`
                    : `পারা ${toBanglaDigits(activeParaNumber)} • মোট আয়াত: ${toBanglaDigits(bundle.ayahs.length)} টি`}
                </span>
                <h3 className="qr-reader-arabic-title font-arabic text-3xl sm:text-4xl font-bold text-white pt-1">
                  {activeMeta.ar}
                </h3>
                <p className="qr-reader-local-title text-base sm:text-lg font-bold text-emerald-300">
                  {activeMeta.bn}
                </p>
              </div>

              {bundle.ayahs.map((a, idx) => {
                const surahLabel = isEn ? a.surahEnglish : a.surahBangla;
                const isLastHighlight =
                  Boolean(quranLastRead) &&
                  quranLastRead?.para === activeParaNumber &&
                  quranLastRead?.ayah === a.numberInSurah;

                return (
                  <AyahCard
                    key={`${activeParaNumber}-${a.number}-${a.numberInSurah}`}
                    id={`para-ayah-${activeParaNumber}-${a.numberInSurah}`}
                    sourceType="para"
                    paraNum={activeParaNumber}
                    surahNum={a.surahNumber}
                    ayahNum={a.numberInSurah}
                    surahLabel={surahLabel}
                    badgeText={
                      isEn
                        ? `${surahLabel} • Ayah ${a.numberInSurah}`
                        : `${surahLabel} • আয়াত ${toBanglaDigits(a.numberInSurah)}`
                    }
                    arabic={a.arabic}
                    transliteration={a.transliteration}
                    banglaMeaning={a.bangla}
                    englishMeaning={a.english}
                    animationDelayMs={Math.min(idx * 15, 260)}
                    isLastReadHighlight={isLastHighlight}
                    badgeAccentTone="emerald"
                    surahDivider={
                      a.numberInSurah === 1 ? (
                        <div className="qr-surah-divider mb-3 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-center">
                          <span className="qr-surah-divider-label text-xs font-extrabold text-emerald-300">
                            {isEn
                              ? `Surah ${a.surahEnglish} (${a.surahBangla})`
                              : `সূরা ${a.surahBangla} (${a.surahEnglish})`}
                          </span>
                          {a.surahNumber !== 1 && a.surahNumber !== 9 ? (
                            <p
                              className="qr-divider-arabic font-arabic text-2xl text-white mt-1"
                              dir="rtl"
                            >
                              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                            </p>
                          ) : null}
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
            </>
        )}
        </div>
        <aside className="hidden md:block">
          <div className="sticky top-4">
            <QuranThemeSwitcher layout="stacked" />
          </div>
        </aside>
      </div>
    </section>
  );
}
