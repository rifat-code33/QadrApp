'use client';

import { useQadr } from '@/lib/app-context';
import { toBanglaDigits } from '@/lib/utils';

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
          className="h-full bg-linear-to-r from-emerald-500 to-teal-400 transition-all duration-300"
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
  );
}
