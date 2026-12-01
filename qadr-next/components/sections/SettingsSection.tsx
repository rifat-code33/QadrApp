'use client';

import type { ChangeEvent } from 'react';
import { useQadr } from '@/lib/app-context';
import type { PrayerCalculationMethod } from '@/lib/types';
import OfflinePackageCard from './OfflinePackageCard';

const PRAYER_CALCULATION_METHODS: readonly PrayerCalculationMethod[] = [
  'karachi',
  'mwl',
  'isna',
  'egypt',
  'ummalqura',
];

export default function SettingsSection() {
  const {
    isEn,
    appTheme,
    waqtLocationSettings,
    isDetectingLocation,
    isRefreshingPrayerTimes,
    prayerTimesError,
    quranReaderPrefs,
    setAppTheme,
    setAppUiLanguage,
    setQuranTheme,
    useGpsForPrayerTimes,
    selectManualWaqtCity,
    setAsrMadhabPreference,
    setPrayerCalculationMethod,
    refreshDailyPrayerTimesFromApi,
    exportQadrBackupJson,
    importQadrBackupJson,
    refreshOfflineAppCacheSafely,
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
                ? 'Manage app appearance, location prayer times, language, reading theme & lifetime JSON backup'
                : 'অ্যাপের রং, লোকেশন অনুযায়ী ওয়াক্ত, ভাষা, কুরআন থিম এবং ডেটা ব্যাকআপ পরিচালনা করুন'}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                ? `Prayer times are calculated on this device for ${waqtLocationSettings.timeZone || 'your selected timezone'} and work offline.`
                : `নির্বাচিত অবস্থানের (${waqtLocationSettings.timeZone || 'সময় অঞ্চল'}) স্থানীয় তারিখে ডিভাইসেই ওয়াক্ত হিসাব হয় এবং অফলাইনেও কাজ করে।`}
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isDetectingLocation}
                onClick={useGpsForPrayerTimes}
                className="w-full btn-bubble py-2.5 px-4 rounded-xl bg-linear-to-r from-emerald-500 to-teal-500 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>🛰️</span>
                <span id="settingsGpsBtnText">
                  {isDetectingLocation
                    ? isEn
                      ? 'Detecting GPS...'
                      : 'লোকেশন খোঁজা হচ্ছে...'
                    : isEn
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
                    ? waqtLocationSettings.mode === 'gps'
                      ? 'GPS is active. Or choose a city manually:'
                      : 'Or choose a city manually:'
                    : waqtLocationSettings.mode === 'gps'
                      ? 'GPS লোকেশন সক্রিয়। অথবা ম্যানুয়াল শহর নির্বাচন করুন:'
                      : 'অথবা ম্যানুয়াল শহর নির্বাচন করুন:'}
                </label>
                <select
                  id="settingsCitySelect"
                  value={
                    waqtLocationSettings.mode === 'gps'
                      ? 'gps'
                      : waqtLocationSettings.cityKey || 'dhaka'
                  }
                  onChange={(e) => selectManualWaqtCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-xs sm:text-sm font-bold text-white focus:outline-none focus:border-emerald-400"
                >
                  <option value="gps" disabled>
                    {isEn ? 'GPS Location Active' : 'GPS লোকেশন সক্রিয়'}
                  </option>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                {(waqtLocationSettings.calculationMethod || 'karachi').toUpperCase()}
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
                    : 'btn-bubble p-3.5 rounded-xl border border-white/10 bg-white/3 text-left'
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
                    : 'btn-bubble p-3.5 rounded-xl border border-white/10 bg-white/3 text-left'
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

            <label className="block space-y-1.5 pt-1">
              <span className="text-xs font-bold text-slate-200">
                {isEn ? 'Prayer calculation method' : 'ওয়াক্ত হিসাব পদ্ধতি'}
              </span>
              <select
                id="settingsCalculationMethod"
                value={waqtLocationSettings.calculationMethod || 'karachi'}
                onChange={(event) => {
                  const method = PRAYER_CALCULATION_METHODS.find(
                    (item) => item === event.currentTarget.value
                  );
                  if (method) setPrayerCalculationMethod(method);
                }}
                className="w-full min-h-11 rounded-xl border border-white/15 bg-black/60 px-3 text-sm font-bold text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="karachi">Karachi (18° / 18°)</option>
                <option value="mwl">Muslim World League (18° / 17°)</option>
                <option value="isna">ISNA (15° / 15°)</option>
                <option value="egypt">Egyptian (19.5° / 17.5°)</option>
                <option value="ummalqura">Umm al-Qura (18.5° / 90 min)</option>
              </select>
            </label>

            <div className="pt-1">
              <button
                type="button"
                disabled={isRefreshingPrayerTimes}
                onClick={() => void refreshDailyPrayerTimesFromApi(true)}
                className="w-full btn-bubble py-2 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>🔄</span>
                <span id="settingsRefreshWaqtBtnText">
                  {isRefreshingPrayerTimes
                    ? isEn
                      ? 'Refreshing Prayer Times...'
                      : 'ওয়াক্তের সময় আপডেট হচ্ছে...'
                    : isEn
                      ? 'Refresh Today’s Prayer Times Now'
                      : 'আজকের ওয়াক্ত এখনই আপডেট করুন'}
                </span>
              </button>
              {prayerTimesError ? (
                <p role="status" className="text-xs text-rose-300">
                  {isEn
                    ? 'Prayer timings are unavailable for the selected location. Previously stored timings are not presented as today’s.'
                    : 'নির্বাচিত অবস্থানের ওয়াক্তের সময় হিসাব করা যায়নি। আগের দিনের সময়কে আজকের সময় হিসেবে দেখানো হচ্ছে না।'}
                </p>
              ) : null}
            </div>
          </div>

          {/* 3. Language & Reading Theme Controls */}
          <div className="gradient-border-card p-5 space-y-4">
            <span
              id="settingsAppearanceBadge"
              className="text-xs font-bold px-2.5 py-1 rounded-full accent-soft-bg accent-text inline-block"
            >
              {isEn
                ? '🎨 3. App Appearance & Reading Theme'
                : '🎨 ৩. অ্যাপের রূপ, ভাষা ও কুরআন থিম'}
            </span>
            <h3
              id="settingsAppearanceTitle"
              className="text-lg font-bold text-white"
            >
              {isEn
                ? 'App Appearance, Language & Quran Theme'
                : 'অ্যাপের রূপ, ভাষা ও কুরআন থিম নির্বাচন'}
            </h3>
            <p
              id="settingsAppearanceDesc"
              className="text-xs sm:text-sm text-slate-300 leading-relaxed"
            >
              {isEn
                ? 'Choose a comfortable app appearance, UI language, and Quran reading theme.'
                : 'অ্যাপের আলো/কসমিক রূপ, ভাষা এবং কুরআন পাঠের থিম নির্বাচন করুন।'}
            </p>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-black/40 border border-white/10">
                <span
                  id="settingsAppThemeLabel"
                  className="text-xs sm:text-sm font-bold text-slate-200"
                >
                  {isEn ? '☀️ App Appearance:' : '☀️ অ্যাপের রূপ:'}
                </span>
                <div
                  role="group"
                  aria-label={isEn ? 'App appearance' : 'অ্যাপের রূপ'}
                  className="inline-flex gap-1 rounded-xl bg-black/60 border border-white/15 p-1"
                >
                  <button
                    type="button"
                    id="settingsAppThemeLightBtn"
                    aria-pressed={appTheme === 'light'}
                    onClick={() => setAppTheme('light')}
                    className={`btn-bubble min-h-10 rounded-lg border px-3 py-1 text-xs font-extrabold transition-colors duration-200 ${
                      appTheme === 'light'
                        ? 'border-slate-400 bg-slate-200 text-slate-950'
                        : 'border-transparent text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {isEn ? 'Light' : 'হালকা'}
                  </button>
                  <button
                    type="button"
                    id="settingsAppThemeDarkBtn"
                    aria-pressed={appTheme === 'dark'}
                    onClick={() => setAppTheme('dark')}
                    className={`btn-bubble min-h-10 rounded-lg border px-3 py-1 text-xs font-extrabold transition-colors duration-200 ${
                      appTheme === 'dark'
                        ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                        : 'border-transparent text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {isEn ? 'Cosmic' : 'কসমিক'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-black/40 border border-white/10">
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
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                className="btn-bubble py-2.5 px-3.5 rounded-xl bg-linear-to-r from-purple-500 to-indigo-600 text-white font-extrabold text-xs sm:text-sm shadow-lg flex items-center justify-center gap-1.5"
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
            className="btn-bubble w-full sm:w-auto sm:shrink-0 min-h-11 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2"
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
        <OfflinePackageCard />
      </div>
    </section>
  );
}
