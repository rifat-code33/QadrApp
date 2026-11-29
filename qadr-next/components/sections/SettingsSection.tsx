'use client';

import type { ChangeEvent } from 'react';
import { useQadr } from '@/lib/app-context';
import { toBanglaDigits } from '@/lib/utils';

export default function SettingsSection() {
  const {
    isEn,
    waqtLocationSettings,
    quranReaderPrefs,
    offlineStats,
    offlineRunning,
    offlinePaused,
    offlineError,
    isOnline,
    setAppUiLanguage,
    setQuranTheme,
    useGpsForPrayerTimes,
    selectManualWaqtCity,
    setAsrMadhabPreference,
    refreshDailyPrayerTimesFromApi,
    exportQadrBackupJson,
    importQadrBackupJson,
    refreshOfflineAppCacheSafely,
    startFullOfflinePackageDownload,
    pauseFullOfflinePackageDownload,
  } = useQadr();

  const locLabel = isEn
    ? waqtLocationSettings.customLabelEn
    : waqtLocationSettings.customLabelBn;
  const isHanafi = waqtLocationSettings.madhab !== 'shafii';

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importQadrBackupJson(file);
    }
    e.target.value = '';
  };

  return (
    <section
      id="sec-settings"
      className="app-section section-fade-in space-y-6"
    >
      <div className="glass-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span
              id="settingsHeaderBadge"
              className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text"
            >
              الإِعْدَادَاتُ • APP SETTINGS
            </span>
            <h2
              id="settingsHeaderTitle"
              className="text-2xl sm:text-3xl font-bold text-white mt-2"
            >
              {isEn
                ? 'Settings & Preferences'
                : 'সেটিংস ও প্রেফারেন্স (Settings)'}
            </h2>
            <p
              id="settingsHeaderSub"
              className="text-sm text-slate-400 mt-1"
            >
              {isEn
                ? 'Manage location prayer times, madhab preference, language, reading theme & lifetime JSON backup'
                : 'লোকেশন অনুযায়ী অটো-ওয়াক্ত, মাজহাব, ভাষা, থিম এবং লাইফটাইম ডেটা ব্যাকআপ পরিচালনা করুন'}
            </p>
          </div>
          <span
            id="settingsWaqtSyncStatus"
            className="px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-emerald-500/15 border border-emerald-400/40 text-emerald-300"
          >
            📍 {locLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
          {/* 1. Location & Waqt Source */}
          <div className="gradient-border-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span
                id="settingsLocBadge"
                className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text"
              >
                {isEn
                  ? '📍 1. Location & Waqt Source'
                  : '📍 ১. লোকেশন ও ওয়াক্ত সোর্স'}
              </span>
              <span
                id="settingsCoordsLabel"
                className="text-[11px] font-mono text-slate-400"
              >
                {Number(waqtLocationSettings.lat).toFixed(2)}°N,{' '}
                {Number(waqtLocationSettings.lon).toFixed(2)}°E
              </span>
            </div>
            <h3
              id="settingsLocTitle"
              className="text-lg font-bold text-white"
            >
              {isEn
                ? 'Daily Prayer Times via GPS or City'
                : 'GPS বা শহর অনুযায়ী দৈনিক ওয়াক্ত'}
            </h3>
            <p
              id="settingsLocDesc"
              className="text-xs sm:text-sm text-slate-300 leading-relaxed"
            >
              {isEn
                ? 'Automatically updates prayer times daily based on sunrise/sunset with offline cached & Dhaka fallback.'
                : 'প্রতিদিন সূর্যোদয় ও সূর্যাস্ত অনুযায়ী অটোমেটিক ওয়াক্ত আপডেট হবে। অফলাইনে থাকলে সর্বশেষ ক্যাশ বা ঢাকা, বাংলাদেশ সময় ব্যবহৃত হবে।'}
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={useGpsForPrayerTimes}
                className="w-full btn-bubble py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2"
              >
                <span>🛰️</span>
                <span id="settingsGpsBtnText">
                  {isEn
                    ? 'Use Current GPS Location'
                    : 'বর্তমান GPS লোকেশন ব্যবহার করুন'}
                </span>
              </button>

              <div>
                <label
                  id="settingsCityLabel"
                  htmlFor="settingsCitySelect"
                  className="block text-xs font-bold text-slate-300 mb-1.5"
                >
                  {isEn
                    ? 'Or choose a city manually:'
                    : 'অথবা ম্যানুয়াল শহর নির্বাচন করুন:'}
                </label>
                <select
                  id="settingsCitySelect"
                  value={waqtLocationSettings.cityKey || 'dhaka'}
                  onChange={(e) => selectManualWaqtCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-xs sm:text-sm font-bold text-white focus:outline-none focus:border-emerald-400"
                >
                  <option value="dhaka">
                    ঢাকা, বাংলাদেশ (Dhaka - Default)
                  </option>
                  <option value="chittagong">
                    চট্টগ্রাম, বাংলাদেশ (Chattogram)
                  </option>
                  <option value="sylhet">সিলেট, বাংলাদেশ (Sylhet)</option>
                  <option value="rajshahi">রাজশাহী, বাংলাদেশ (Rajshahi)</option>
                  <option value="khulna">খুলনা, বাংলাদেশ (Khulna)</option>
                  <option value="barishal">বরিশাল, বাংলাদেশ (Barishal)</option>
                  <option value="rangpur">রংপুর, বাংলাদেশ (Rangpur)</option>
                  <option value="mymensingh">
                    ময়মনসিংহ, বাংলাদেশ (Mymensingh)
                  </option>
                  <option value="makkah">মক্কা, সৌদি আরব (Makkah)</option>
                  <option value="madinah">মদিনা, সৌদি আরব (Madinah)</option>
                  <option value="london">লন্ডন, যুক্তরাজ্য (London)</option>
                  <option value="newyork">
                    নিউ ইয়র্ক, যুক্তরাষ্ট্র (New York)
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Asr / Calculation Preference */}
          <div className="gradient-border-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span
                id="settingsMadhabBadge"
                className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text"
              >
                {isEn
                  ? '🕌 2. Asr & Calculation Preference'
                  : '🕌 ২. আসর ও ক্যালকুলেশন নিয়ম'}
              </span>
              <span
                id="settingsMethodTag"
                className="text-[11px] font-bold text-purple-300"
              >
                Karachi Method
              </span>
            </div>
            <h3
              id="settingsMadhabTitle"
              className="text-lg font-bold text-white"
            >
              {isEn
                ? 'Asr Madhab & Calculation Method'
                : 'মাজহাব ও ওয়াক্ত হিসাব পদ্ধতি'}
            </h3>
            <p
              id="settingsMadhabDesc"
              className="text-xs sm:text-sm text-slate-300 leading-relaxed"
            >
              {isEn
                ? 'Choose Hanafi or Shafi’i shadow ratio for accurate daily Asr prayer timing.'
                : 'আসরের ওয়াক্তের সঠিক সময়ের জন্য হানাফি বা শাফেয়ি মাজহাব বেছে নিন (বাংলাদেশ ও উপমহাদেশে সাধারণত হানাফি অনুসরণ করা হয়)।'}
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                id="settingsHanafiBtn"
                onClick={() => setAsrMadhabPreference('hanafi')}
                className={
                  isHanafi
                    ? 'btn-bubble p-3.5 rounded-xl border accent-border accent-soft-bg text-left'
                    : 'btn-bubble p-3.5 rounded-xl border border-white/10 bg-white/[0.03] text-left'
                }
              >
                <span className="text-xs sm:text-sm font-extrabold text-white block">
                  হানাফি (Hanafi)
                </span>
                <span className="text-[11px] text-slate-300 block mt-0.5">
                  ২ গুণ ছায়া (বাংলাদেশ স্ট্যান্ডার্ড)
                </span>
              </button>
              <button
                type="button"
                id="settingsShafiiBtn"
                onClick={() => setAsrMadhabPreference('shafii')}
                className={
                  !isHanafi
                    ? 'btn-bubble p-3.5 rounded-xl border accent-border accent-soft-bg text-left'
                    : 'btn-bubble p-3.5 rounded-xl border border-white/10 bg-white/[0.03] text-left'
                }
              >
                <span className="text-xs sm:text-sm font-extrabold text-white block">
                  শাফেয়ি (Shafi&apos;i)
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5">
                  ১ গুণ ছায়া (জুমহুর/মালিকি/হাম্বলি)
                </span>
              </button>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => refreshDailyPrayerTimesFromApi(true)}
                className="w-full btn-bubble py-2 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5"
              >
                <span>🔄</span>
                <span id="settingsRefreshWaqtBtnText">
                  {isEn
                    ? 'Refresh Today’s Prayer Times Now'
                    : 'আজকের ওয়াক্ত এখনই আপডেট করুন'}
                </span>
              </button>
            </div>
          </div>

          {/* 3. Language & Reading Theme Controls */}
          <div className="gradient-border-card p-5 space-y-4">
            <span
              id="settingsAppearanceBadge"
              className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text inline-block"
            >
              {isEn
                ? '🎨 3. Language & Reading Theme'
                : '🎨 ৩. ভাষা ও কুরআন রিডিং থিম'}
            </span>
            <h3
              id="settingsAppearanceTitle"
              className="text-lg font-bold text-white"
            >
              {isEn
                ? 'UI Language & Quran Reading Theme'
                : 'UI ভাষা ও রিডিং থিম নির্বাচন'}
            </h3>
            <p
              id="settingsAppearanceDesc"
              className="text-xs sm:text-sm text-slate-300 leading-relaxed"
            >
              {isEn
                ? 'Quickly switch between Bengali/English UI and your preferred Quran reading theme.'
                : 'অ্যাপের ভাষা (বাংলা / English) এবং কুরআন পাঠের চোখের আরামদায়ক থিম দ্রুত পরিবর্তন করুন।'}
            </p>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-black/40 border border-white/10">
                <span
                  id="settingsUiLangLabel"
                  className="text-xs sm:text-sm font-bold text-slate-200"
                >
                  {isEn ? '🌐 App Language:' : '🌐 অ্যাপ ভাষা:'}
                </span>
                <div className="inline-flex p-1 rounded-xl bg-black/60 border border-white/15">
                  <button
                    type="button"
                    id="settingsLangBnBtn"
                    onClick={() => setAppUiLanguage('bn')}
                    className={
                      !isEn
                        ? 'btn-bubble px-3 py-1 rounded-lg text-xs font-extrabold accent-bg text-slate-950'
                        : 'btn-bubble px-3 py-1 rounded-lg text-xs font-bold text-slate-300'
                    }
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    id="settingsLangEnBtn"
                    onClick={() => setAppUiLanguage('en')}
                    className={
                      isEn
                        ? 'btn-bubble px-3 py-1 rounded-lg text-xs font-extrabold accent-bg text-slate-950'
                        : 'btn-bubble px-3 py-1 rounded-lg text-xs font-bold text-slate-300'
                    }
                  >
                    English
                  </button>
                </div>
              </div>

              <div>
                <span
                  id="settingsThemeRowLabel"
                  className="block text-xs font-bold text-slate-300 mb-2"
                >
                  {isEn ? '📖 Quran Reading Theme:' : '📖 কুরআন রিডিং থিম:'}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    id="settingsThemeEmeraldBtn"
                    onClick={() => setQuranTheme('emerald')}
                    className={
                      quranReaderPrefs.theme === 'emerald'
                        ? 'btn-bubble py-2 px-2.5 rounded-xl text-xs font-extrabold border bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'btn-bubble py-2 px-2.5 rounded-xl text-xs font-extrabold border bg-white/5 border-white/10 text-slate-300'
                    }
                  >
                    Emerald Night
                  </button>
                  <button
                    type="button"
                    id="settingsThemeRoyalBtn"
                    onClick={() => setQuranTheme('royal')}
                    className={
                      quranReaderPrefs.theme === 'royal'
                        ? 'btn-bubble py-2 px-2.5 rounded-xl text-xs font-extrabold border bg-amber-400 text-slate-950 border-amber-200'
                        : 'btn-bubble py-2 px-2.5 rounded-xl text-xs font-extrabold border bg-white/5 border-white/10 text-slate-300'
                    }
                  >
                    Royal Gold
                  </button>
                  <button
                    type="button"
                    id="settingsThemeParchmentBtn"
                    onClick={() => setQuranTheme('parchment')}
                    className={
                      quranReaderPrefs.theme === 'parchment'
                        ? 'btn-bubble py-2 px-2.5 rounded-xl text-xs font-extrabold border bg-[#f8f5ec] text-emerald-950 border-emerald-600'
                        : 'btn-bubble py-2 px-2.5 rounded-xl text-xs font-extrabold border bg-white/5 border-white/10 text-slate-300'
                    }
                  >
                    Parchment
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Data Backup & Restore (JSON) */}
          <div className="gradient-border-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span
                id="settingsBackupBadge"
                className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text"
              >
                {isEn
                  ? '💾 4. Data Backup & Restore'
                  : '💾 ৪. ডেটা ব্যাকআপ ও রিস্টোর'}
              </span>
              <span className="text-[11px] font-bold text-emerald-300">
                Lifetime Safe
              </span>
            </div>
            <h3
              id="settingsBackupTitle"
              className="text-lg font-bold text-white"
            >
              {isEn
                ? 'Backup Prayer, Qada, Dhikr & Notes'
                : 'নামাজ, কাজা, তাসবিহ ও নোট ব্যাকআপ'}
            </h3>
            <p
              id="settingsBackupDesc"
              className="text-xs sm:text-sm text-slate-300 leading-relaxed"
            >
              {isEn
                ? 'All prayer, Qada, dhikr, bookmarks & notes persist automatically. Export or restore a JSON backup anytime.'
                : 'আপনার সব কাজা নামাজ, দৈনিক ওয়াক্ত, তাসবিহ, বুকমার্ক ও ব্যক্তিগত নোট ফোনে স্থায়ীভাবে সেভ থাকে। অতিরিক্ত নিরাপত্তার জন্য JSON ফাইল এক্সপোর্ট বা ইমপোর্ট করতে পারেন।'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={exportQadrBackupJson}
                className="btn-bubble py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-extrabold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-1.5"
              >
                <span>⬇️</span>
                <span id="settingsExportBtnText">
                  {isEn ? 'Export Backup (JSON)' : 'ব্যাকআপ ডাউনলোড (JSON)'}
                </span>
              </button>
              <label className="btn-bubble cursor-pointer py-2.5 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 text-center">
                <span>⬆️</span>
                <span id="settingsImportBtnText">
                  {isEn ? 'Restore Backup (JSON)' : 'ব্যাকআপ রিস্টোর (Import)'}
                </span>
                <input
                  type="file"
                  id="qadrBackupFileInput"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* 5. Offline Cache Refresh & App Persistence Status */}
        <div className="mt-5 gradient-border-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span
              id="settingsCacheBadge"
              className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 inline-block"
            >
              {isEn
                ? '⚡ 5. Offline Cache Refresh'
                : '⚡ ৫. অফলাইন ক্যাশ ও অ্যাপ আপডেট'}
            </span>
            <h3
              id="settingsCacheTitle"
              className="text-base sm:text-lg font-bold text-white"
            >
              {isEn
                ? 'Service Worker & Offline Cache Refresh'
                : 'সার্ভিস ওয়ার্কার ও অফলাইন ক্যাশ রিফ্রেশ'}
            </h3>
            <p
              id="settingsCacheDesc"
              className="text-xs sm:text-sm text-slate-300"
            >
              {isEn
                ? 'Check for app updates and refresh service worker caches without erasing any user data.'
                : 'আপনার সেভ করা কোনো নামাজ, কাজা, জিকির, বুকমার্ক বা নোট না মুছেই অ্যাপের নতুন ভার্সন ও অফলাইন ক্যাশ রিফ্রেশ করুন।'}
            </p>
          </div>
          <button
            type="button"
            onClick={refreshOfflineAppCacheSafely}
            className="btn-bubble shrink-0 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2"
          >
            <span>🔄</span>
            <span id="settingsCacheRefreshBtnText">
              {isEn
                ? 'Refresh Offline Cache'
                : 'অফলাইন ক্যাশ রিফ্রেশ করুন'}
            </span>
          </button>
        </div>

        {/* 6. Full Offline Package Status (IndexedDB: salah_qada_offline_db) */}
        <div className="mt-5 gradient-border-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              id="offlinePkgStatusBadge"
              className={
                offlineStats.isComplete
                  ? 'px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500 text-slate-950 shadow-md'
                  : offlineRunning
                    ? 'px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/25 border border-amber-400/50 text-amber-200 animate-pulse'
                    : 'px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 border border-emerald-400/45 text-emerald-300'
              }
            >
              {offlineStats.isComplete
                ? isEn
                  ? '✅ 100% Offline Ready — All Sections Work Offline'
                  : '✅ ১০০% অফলাইন রেডি — সব সেকশন অফলাইনে চলবে'
                : offlineRunning
                  ? isEn
                    ? '⏳ Downloading Offline Package...'
                    : '⏳ অফলাইন প্যাকেজ ডাউনলোড হচ্ছে...'
                  : offlineError
                    ? isEn
                      ? '⚠️ Network Paused • Retry'
                      : '⚠️ নেটওয়ার্ক বিরতি • পুনরায় চেষ্টা করুন'
                    : isEn
                      ? '📦 Complete Offline Package'
                      : '📦 সম্পূর্ণ অফলাইন প্যাকেজ'}
            </span>
            <span
              id="offlineNetworkBadge"
              className={
                isOnline
                  ? 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                  : 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40'
              }
            >
              {isOnline
                ? isEn
                  ? '● Online'
                  : '● অনলাইন'
                : isEn
                  ? '○ Offline Mode'
                  : '○ অফলাইন মোড'}
            </span>
          </div>

          <h3 id="offlinePkgTitle" className="text-base font-bold text-white">
            {offlineStats.isComplete
              ? isEn
                ? '100% Offline Ready — All Sections, Images & Full Quran Saved'
                : '১০০% অফলাইন রেডি — সব সেকশন, ছবি ও সম্পূর্ণ কুরআন ফোনে সংরক্ষিত আছে'
              : offlineRunning
                ? isEn
                  ? 'Saving all app sections, images & 30 Paras / 114 Surahs...'
                  : 'অ্যাপের সব সেকশন, ছবি ও ৩০ পারা / ১১৪ সূরা সংরক্ষণ করা হচ্ছে...'
                : offlinePaused
                  ? isEn
                    ? 'Offline Package Download Paused'
                    : 'অফলাইন প্যাকেজ ডাউনলোড বিরতিতে আছে'
                  : isEn
                    ? 'Save All Sections, Salah Guide Images & Full Quran (30 Paras + 114 Surahs) Offline'
                    : 'সব সেকশন, নামাজ শিক্ষার ছবি ও সম্পূর্ণ কুরআন (৩০ পারা + ১১৪ সূরা) অফলাইনে সেভ করুন'}
          </h3>

          <p id="offlinePkgSubtitle" className="text-xs text-slate-300">
            {offlineError ||
              (offlineStats.isComplete
                ? isEn
                  ? 'All app sections and the Holy Quran work seamlessly even without internet'
                  : 'এখন ইন্টারনেট বন্ধ থাকলেও অ্যাপের সব সেকশন ও কুরআন শরীফ নিরবচ্ছিন্নভাবে চলবে'
                : offlineRunning
                  ? isEn
                    ? 'Downloading safely in small batches — progress stays saved automatically'
                    : 'ছোট ব্যাচে নিরাপদভাবে ডাউনলোড হচ্ছে — ব্রাউজার বন্ধ করলেও যতটুকু হয়েছে সেভ থাকবে'
                  : isEn
                    ? 'Download once to use the entire app offline just like a native app'
                    : 'একবার ডাউনলোড করলে পরবর্তীতে ইন্টারনেট ছাড়াই পুরো অ্যাপ নেটিভ অ্যাপের মতো চলবে')}
          </p>

          <div className="flex items-center justify-between text-xs text-slate-300">
            <span id="offlinePkgDetailCount">
              {isEn
                ? `Assets & Images: ${offlineStats.doneAssets}/${offlineStats.totalAssets} • Quran: ${offlineStats.doneQuran}/${offlineStats.totalQuran}`
                : `অ্যাসেট ও ছবি: ${toBanglaDigits(offlineStats.doneAssets)}/${toBanglaDigits(offlineStats.totalAssets)} • কুরআন: ${toBanglaDigits(offlineStats.doneQuran)}/${toBanglaDigits(offlineStats.totalQuran)}`}
            </span>
            <strong id="offlinePkgPercentText" className="text-emerald-300">
              {isEn
                ? `${offlineStats.percent}%`
                : `${toBanglaDigits(offlineStats.percent)}%`}
            </strong>
          </div>

          <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
            <div
              id="offlinePkgProgressBar"
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
              style={{ width: `${offlineStats.percent}%` }}
            />
          </div>

          {!offlineStats.isComplete ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {!offlineRunning && offlineStats.percent === 0 ? (
                <button
                  id="offlinePkgStartBtn"
                  type="button"
                  onClick={() => startFullOfflinePackageDownload(false)}
                  className="btn-bubble px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
                >
                  {isEn
                    ? '⬇️ Download Full App Offline'
                    : '⬇️ সম্পূর্ণ অ্যাপ অফলাইনে ডাউনলোড করুন'}
                </button>
              ) : null}

              {offlineRunning ? (
                <button
                  id="offlinePkgPauseBtn"
                  type="button"
                  onClick={pauseFullOfflinePackageDownload}
                  className="btn-bubble px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
                >
                  {isEn ? '⏸ Pause' : '⏸ বিরতি (Pause)'}
                </button>
              ) : null}

              {!offlineRunning && offlineStats.percent > 0 ? (
                <button
                  id="offlinePkgResumeBtn"
                  type="button"
                  onClick={() => startFullOfflinePackageDownload(false)}
                  className="btn-bubble px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
                >
                  {isEn ? '▶ Resume' : '▶ পুনরায় চালু (Resume)'}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
