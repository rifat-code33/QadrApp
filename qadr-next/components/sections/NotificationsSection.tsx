'use client';

import { useQadr } from '@/lib/app-context';
import { getWaqtDisplayLabels } from '@/lib/utils';

export default function NotificationsSection() {
  const {
    now,
    appState,
    appUiLanguage,
    isEn,
    soundPreset,
    setSoundPreset,
    testSynthesizedSound,
    toggleWaqtNotif,
  } = useQadr();

  return (
    <section
      id="sec-notifications"
      className="app-section section-fade-in space-y-6"
    >
      <div className="glass-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
              {isEn
                ? 'التَّنْبِيهَاتُ وَالصَّوْتُ • ALERTS & SOUND'
                : 'التَّنْبِيهَاتُ وَالصَّوْتُ • নোটিফিকেশন ও সাউন্ড'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              {isEn
                ? 'Prayer Reminders & Built-In Sound Engine'
                : 'ওয়াক্ত রিমাইন্ডার ও বিল্ট-ইন সাউন্ড ইঞ্জিন'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {isEn
                ? 'Synthesized Adhan bells & chimes powered by Web Audio API with zero external audio files'
                : 'কোনো এক্সটার্নাল ফাইল ছাড়াই ব্রাউজার Web Audio API দিয়ে সিন্থেসাইজড আযান বেল ও চিম সাউন্ড'}
            </p>
          </div>
          <button
            type="button"
            onClick={testSynthesizedSound}
            className="btn-bubble min-h-11 max-w-full flex-wrap rounded-xl bg-linear-to-r from-pink-500 to-rose-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-pink-500/25 flex items-center gap-2"
          >
            {isEn ? '🔔 Preview Sound' : '🔔 সাউন্ড প্রিভিউ শুনুন'}
          </button>
        </div>

        {/* Sound Preset Selector */}
        <div className="mt-6">
          <label className="block text-sm font-semibold text-slate-200 mb-3">
            {isEn ? 'Select Sound Tone:' : 'সাউন্ড টোন নির্বাচন করুন:'}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              id="preset-chime"
              type="button"
              onClick={() => setSoundPreset('chime')}
              className={
                soundPreset === 'chime'
                  ? 'p-4 rounded-xl border accent-border accent-soft-bg text-left'
                  : 'p-4 rounded-xl border border-white/10 bg-white/3 text-left'
              }
            >
              <span className="text-sm font-bold text-white block">
                ✨ কসমিক চিম (Celestial Chime)
              </span>
              <span className="text-xs text-slate-300">
                মৃদু ও প্রশান্তিদায়ক সুর
              </span>
            </button>
            <button
              id="preset-bell"
              type="button"
              onClick={() => setSoundPreset('bell')}
              className={
                soundPreset === 'bell'
                  ? 'p-4 rounded-xl border accent-border accent-soft-bg text-left'
                  : 'p-4 rounded-xl border border-white/10 bg-white/3 text-left'
              }
            >
              <span className="text-sm font-bold text-white block">
                🕌 মসজিদ বেল (Gentle Bell)
              </span>
              <span className="text-xs text-slate-400">
                স্পষ্ট রিমাইন্ডার ঘণ্টা
              </span>
            </button>
            <button
              id="preset-soft"
              type="button"
              onClick={() => setSoundPreset('soft')}
              className={
                soundPreset === 'soft'
                  ? 'p-4 rounded-xl border accent-border accent-soft-bg text-left'
                  : 'p-4 rounded-xl border border-white/10 bg-white/3 text-left'
              }
            >
              <span className="text-sm font-bold text-white block">
                💫 সফট ট্যাপ (Soft Pulse)
              </span>
              <span className="text-xs text-slate-400">হালকা ক্লিক সাউন্ড</span>
            </button>
          </div>
        </div>

        {/* 5 Waqt Notification Toggles */}
        <div id="waqtNotificationToggles" className="mt-6 space-y-3">
          {appState.waqts.map((w) => {
            const dispLabels = getWaqtDisplayLabels(
              w,
              now,
              false,
              appUiLanguage
            );
            const isOn = appState.notifPrefs[w.id] !== false;
            return (
              <div
                key={w.id}
                className="flex min-w-0 flex-col items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <span className="font-arabic text-xl text-white mr-2">
                    {dispLabels.arabic}
                  </span>
                  <span className="text-sm font-bold text-slate-200">
                    {isEn
                      ? `${dispLabels.bangla} Prayer Reminder`
                      : `${dispLabels.bangla} ওয়াক্ত রিমাইন্ডার`}
                  </span>
                  <span className="text-xs text-slate-400 block mt-0.5">
                    ⏰ {w.time}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleWaqtNotif(w.id)}
                  className={`btn-bubble min-h-11 shrink-0 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    isOn
                      ? 'bg-pink-500/20 border-pink-400/50 text-pink-200'
                      : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  {isOn
                    ? isEn
                      ? '🔔 Enabled'
                      : '🔔 চালু আছে'
                    : isEn
                      ? '🔕 Off'
                      : '🔕 বন্ধ'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
