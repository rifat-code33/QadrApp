'use client';

import { useQadr } from '@/lib/app-context';
import { toBanglaDigits } from '@/lib/utils';

function formatBytes(bytes: number, isEn: boolean): string {
  const megabytes = bytes / (1024 * 1024);
  const value = megabytes < 10 ? megabytes.toFixed(1) : megabytes.toFixed(0);
  return isEn ? `${value} MB` : `${toBanglaDigits(value)} মেগাবাইট`;
}

export default function OfflinePackageCard() {
  const {
    isEn,
    offlineStats,
    offlineRunning,
    offlinePaused,
    offlineError,
    isOnline,
    startFullOfflinePackageDownload,
    pauseFullOfflinePackageDownload,
  } = useQadr();

  return (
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
              ? '✅ Offline Package Saved'
              : '✅ অফলাইন প্যাকেজ সংরক্ষিত'
            : offlineRunning
              ? offlinePaused
                ? isEn
                  ? '⏸ Finishing current request...'
                  : '⏸ চলমান অনুরোধটি শেষ হচ্ছে...'
                : isEn
                  ? '⏳ Downloading Offline Package...'
                  : '⏳ অফলাইন প্যাকেজ ডাউনলোড হচ্ছে...'
              : offlineError
                ? !isOnline
                  ? isEn
                    ? '⚠️ Internet disconnected • progress saved'
                    : '⚠️ ইন্টারনেট বিচ্ছিন্ন • অগ্রগতি সংরক্ষিত'
                  : isEn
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
            ? 'App files and the complete Quran are saved on this device'
            : 'অ্যাপের প্রয়োজনীয় ফাইল ও সম্পূর্ণ কুরআন এই ডিভাইসে সংরক্ষিত আছে'
          : offlineRunning && offlinePaused
            ? isEn
              ? 'Finishing the current network request; resume will be available shortly.'
              : 'চলমান নেটওয়ার্ক অনুরোধটি শেষ হলে পুনরায় চালু করা যাবে।'
            : offlineRunning
            ? isEn
              ? 'Saving app files, images & 30 Paras / 114 Surahs...'
              : 'অ্যাপ ফাইল, ছবি ও ৩০ পারা / ১১৪ সূরা সংরক্ষণ করা হচ্ছে...'
            : offlinePaused
              ? isEn
                ? 'Offline Package Download Paused'
                : 'অফলাইন প্যাকেজ ডাউনলোড বিরতিতে আছে'
              : isEn
                ? 'Prepare app files, Salah guide images & the full Quran (30 Paras + 114 Surahs) for offline use'
                : 'অফলাইনে ব্যবহারের জন্য অ্যাপ ফাইল, নামাজ শিক্ষার ছবি ও সম্পূর্ণ কুরআন (৩০ পারা + ১১৪ সূরা) প্রস্তুত করুন'}
      </h3>

      <p id="offlinePkgSubtitle" className="text-xs text-slate-300">
        {offlineError ||
          (offlineStats.isComplete
            ? isEn
              ? 'Saved Quran, built-in feature content, and locally calculated prayer times work offline. Personal records remain stored separately.'
              : 'সংরক্ষিত কুরআন, অ্যাপের অন্তর্ভুক্ত উপাত্ত ও স্থানীয়ভাবে হিসাব করা ওয়াক্ত অফলাইনে কাজ করে। ব্যক্তিগত রেকর্ড আলাদাভাবে সংরক্ষিত থাকে।'
            : offlineRunning
              ? isEn
                ? 'Downloading one resource at a time with saved checkpoints. Existing Quran, bookmarks, notes, and app data are kept.'
                : 'চেকপয়েন্টসহ একবারে একটি উপাদান ডাউনলোড হচ্ছে। আগের কুরআন, বুকমার্ক, নোট ও অ্যাপ ডেটা অক্ষত থাকবে।'
              : isEn
                ? 'Offline resources download automatically when internet is available and resume after reconnecting or reopening the app.'
                : 'ইন্টারনেট থাকলে অফলাইন উপাত্ত স্বয়ংক্রিয়ভাবে ডাউনলোড হয় এবং সংযোগ ফিরলে বা অ্যাপ আবার খুললে চালু থাকে।')}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-300">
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

      <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[11px] text-slate-400">
        <span>
          {isEn
            ? `${formatBytes(offlineStats.downloadedBytes, true)} transferred`
            : `${formatBytes(offlineStats.downloadedBytes, false)} ডাউনলোড হয়েছে`}
        </span>
        <span>
          {offlineStats.persistentStorage === 'granted'
            ? isEn
              ? 'Persistent storage granted'
              : 'স্থায়ী স্টোরেজ অনুমোদিত'
            : offlineStats.persistentStorage === 'not-granted'
              ? isEn
                ? 'Browser may clear storage'
                : 'ব্রাউজার স্টোরেজ মুছে দিতে পারে'
              : offlineStats.persistentStorage === 'unsupported'
                ? isEn
                  ? 'Persistent storage unavailable'
                  : 'স্থায়ী স্টোরেজ সুবিধা নেই'
                : isEn
                  ? 'Storage permission not checked'
                  : 'স্টোরেজ অনুমতি যাচাই হয়নি'}
        </span>
      </div>
      {offlineStats.storageUsageBytes !== null &&
      offlineStats.storageQuotaBytes !== null ? (
        <p className="text-[11px] text-slate-400">
          {isEn
            ? `Browser storage estimate: ${formatBytes(offlineStats.storageUsageBytes, true)} used of ${formatBytes(offlineStats.storageQuotaBytes, true)}`
            : `ব্রাউজার স্টোরেজের আনুমানিক হিসাব: ${formatBytes(offlineStats.storageQuotaBytes, false)}-এর মধ্যে ${formatBytes(offlineStats.storageUsageBytes, false)} ব্যবহৃত`}
        </p>
      ) : null}

      {offlineRunning && offlineStats.currentTask ? (
        <p className="truncate text-[11px] text-slate-400" title={offlineStats.currentTask}>
          {isEn ? 'Now: ' : 'এখন: '}
          {offlineStats.currentTask}
        </p>
      ) : null}
      {offlineStats.failedResources > 0 ? (
        <p className="text-[11px] font-semibold text-amber-200">
          {isEn
            ? `${offlineStats.failedResources} resource(s) need retry.`
            : `${toBanglaDigits(offlineStats.failedResources)}টি উপাদান পুনরায় চেষ্টা করতে হবে।`}
        </p>
      ) : null}

      <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
        <div
          id="offlinePkgProgressBar"
          className="h-full bg-linear-to-r from-emerald-500 to-teal-400 transition-all duration-300"
          style={{ width: `${offlineStats.percent}%` }}
        />
      </div>

      {!offlineStats.isComplete ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {offlineRunning ? (
            <button
              id="offlinePkgPauseBtn"
              type="button"
              disabled={offlinePaused}
              onClick={pauseFullOfflinePackageDownload}
              className="btn-bubble px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold disabled:cursor-wait disabled:opacity-70"
            >
              {offlinePaused
                ? isEn
                  ? '⏳ Finishing...'
                  : '⏳ শেষ হচ্ছে...'
                : isEn
                  ? '⏸ Pause'
                  : '⏸ বিরতি (Pause)'}
            </button>
          ) : null}

          {!offlineRunning ? (
            <button
              id={
                offlineStats.percent > 0
                  ? 'offlinePkgResumeBtn'
                  : 'offlinePkgStartBtn'
              }
              type="button"
              onClick={startFullOfflinePackageDownload}
              className="btn-bubble px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
            >
              {offlineStats.percent > 0
                ? isEn
                  ? '⬇ Resume Download'
                  : '⬇ ডাউনলোড পুনরায় চালু করুন'
                : isEn
                  ? '⬇ Download for Offline Use'
                  : '⬇ অফলাইনে ব্যবহারের জন্য ডাউনলোড'}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
