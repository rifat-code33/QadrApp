'use client';

import { WAQT_QUOTES, WAQT_QUOTES_EN } from '@/lib/constants';
import { useQadr } from '@/lib/app-context';
import {
  getFormattedDates,
  getRemainingUndoSeconds,
  getWaqtDisplayLabels,
  getWaqtTimingPhase,
  toBanglaDigits,
} from '@/lib/utils';

export default function DashboardSection() {
  const {
    mounted,
    now,
    nowMs,
    appState,
    appUiLanguage,
    isEn,
    waqtLocationSettings,
    isDetectingLocation,
    isRefreshingPrayerTimes,
    prayerTimesError,
    waqtUndoDeadlines,
    switchSection,
    useGpsForPrayerTimes,
    markWaqtStatus,
    undoWaqtStatus,
    promptUnlockWaqt,
    openAutoQadaInLedger,
  } = useQadr();
  const prayerTimesReady =
    mounted && !isRefreshingPrayerTimes && !prayerTimesError;

  const { gregorianBn, hijriBn: hijriDisplay } = getFormattedDates(
    now,
    isEn ? 'en' : 'bn'
  );

  const gregorianDisplay = isEn
    ? now.toLocaleDateString('en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : gregorianBn;

  let hrs = now.getHours();
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  hrs = hrs % 12 || 12;
  const mins = String(now.getMinutes()).padStart(2, '0');
  const secs = String(now.getSeconds()).padStart(2, '0');
  const clockStr = mounted
    ? `${toBanglaDigits(String(hrs).padStart(2, '0'))}:${toBanglaDigits(mins)}:${toBanglaDigits(secs)} ${ampm}`
    : '--:--:--';

  const adaCount = appState.waqts.filter((w) => w.status === 'ada').length;
  const fmtNum = (n: number) => (isEn ? String(n) : toBanglaDigits(n));
  const locLabel = isDetectingLocation
    ? isEn
      ? 'Detecting GPS...'
      : 'লোকেশন খোঁজা হচ্ছে...'
    : isEn
      ? waqtLocationSettings.customLabelEn
      : waqtLocationSettings.customLabelBn;

  return (
    <section
      id="sec-dashboard"
      className="app-section section-fade-in space-y-6"
    >
      <div className="glass-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
              {isEn
                ? 'الصَّلَوَاتُ الْخَمْسُ • DAILY PRAYERS'
                : 'الصَّلَوَاتُ الْخَمْسُ • দৈনিক ওয়াক্ত'}
            </span>
            <h2
              id="gregorianDateHeader"
              className="text-2xl sm:text-3xl font-bold text-white mt-2"
            >
              {gregorianDisplay}
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 mt-1.5">
              <span
                id="hijriHeaderBadge"
                className="text-xs px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-semibold"
              >
                {hijriDisplay}
              </span>
              <button
                type="button"
                onClick={useGpsForPrayerTimes}
                className="btn-bubble text-xs px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-300 flex items-center gap-1.5"
              >
                <span>📍</span>
                <span id="locationText">{locLabel}</span>
              </button>
              {!prayerTimesReady ? (
                <span
                  role="status"
                  className="text-[11px] font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 px-2.5 py-1 rounded-full"
                >
                  {prayerTimesError
                    ? isEn
                      ? 'Timings unavailable · not using stale values'
                      : 'ওয়াক্তের সময় অনুপলব্ধ · পুরোনো সময় নয়'
                    : isEn
                      ? 'Calculating selected location timings…'
                      : 'নির্বাচিত অবস্থানের ওয়াক্তের সময় হিসাব হচ্ছে…'}
                </span>
              ) : null}
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 self-start sm:w-auto sm:gap-3 sm:self-center">
            <div className="min-w-0 rounded-2xl border border-emerald-400/30 bg-black/45 px-3 py-2.5 text-right sm:px-4">
              <span className="text-[11px] text-slate-400 block">
                {isEn ? 'Live Time' : 'লাইভ সময়'}
              </span>
              <strong
                id="liveDigitalClock"
                className="font-mono text-base sm:text-lg font-extrabold text-emerald-300"
              >
                {clockStr}
              </strong>
            </div>
            <div className="min-w-0 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2.5 text-right sm:px-4">
              <span className="text-[11px] text-emerald-200 block">
                {isEn ? "Today's Completed" : 'আজকের আদায়'}
              </span>
              <strong
                id="todayAdaCount"
                className="text-base sm:text-lg font-extrabold text-white"
              >
                {isEn ? `${adaCount} / 5` : `${toBanglaDigits(adaCount)} / ৫`}
              </strong>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <span>
            {isEn ? 'Pending Qada Prayers: ' : 'বাকি কাজা নামাজ: '}
            <strong id="dashQadaBadge" className="text-purple-300 font-bold">
              {isEn
                ? `${appState.qadaList.length}`
                : `${toBanglaDigits(appState.qadaList.length)} টি`}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => switchSection('qada')}
            className="min-h-10 whitespace-nowrap text-emerald-300 hover:underline font-semibold"
          >
            {isEn ? 'Open Qada Ledger →' : 'কাজা খাতা দেখুন →'}
          </button>
        </div>
      </div>

      <div id="dailyWaqtList" className="space-y-4">
        {appState.waqts.map((w, idx) => {
          const dispLabels = getWaqtDisplayLabels(
            w,
            now,
            false,
            appUiLanguage
          );
          const phase = prayerTimesReady
            ? getWaqtTimingPhase(w, now)
            : 'upcoming';
          const isLockedUpcoming = phase === 'upcoming';
          const isAutoQada = w.status === 'auto-qada';
          const isFinalized =
            w.status === 'ada' || w.status === 'qada' || isAutoQada;
          const undoSecsLeft =
            w.status === 'ada' || w.status === 'qada'
              ? getRemainingUndoSeconds({ ...waqtUndoDeadlines }, w.id, nowMs)
              : 0;
          const isInUndoWindow =
            (w.status === 'ada' || w.status === 'qada') && undoSecsLeft > 0;

          return (
            <div
              key={w.id}
              className={`gradient-border-card p-5 sm:p-6 ${
                phase === 'active'
                  ? 'active-waqt-card'
                  : isAutoQada
                    ? 'auto-qada-card'
                    : ''
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-2xl ${
                      phase === 'active'
                        ? 'bg-emerald-500 text-slate-950 font-extrabold'
                        : isAutoQada
                          ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50 font-extrabold'
                          : 'bg-white/5 text-emerald-300 border border-white/10'
                    } flex items-center justify-center font-arabic text-xl`}
                  >
                    {fmtNum(idx + 1)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-arabic text-2xl sm:text-3xl font-bold text-white leading-none">
                        {dispLabels.arabic}
                      </span>
                      <span
                        className={`text-sm sm:text-base font-bold ${
                          isAutoQada ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        ({dispLabels.bangla})
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      ⏰{' '}
                      {prayerTimesReady
                        ? w.time
                        : prayerTimesError
                          ? isEn
                            ? 'Unavailable'
                            : 'অনুপলব্ধ'
                          : isEn
                            ? 'Calculating…'
                            : 'হিসাব হচ্ছে…'}
                    </p>
                  </div>
                </div>

                {/* Middle Islamic Quote Box */}
                <div className="min-w-0 flex-1 md:px-4">
                  <div className="px-4 py-2.5 rounded-xl bg-white/3 border border-white/10 text-center">
                    <p className="waqt-quote-text text-sm sm:text-base font-bold leading-snug">
                      {(isEn ? WAQT_QUOTES_EN[w.id] : WAQT_QUOTES[w.id]) || ''}
                    </p>
                  </div>
                </div>

                {/* Phase / Status Badge */}
                <div className="min-w-0 max-w-full self-start md:self-center">
                  {w.status === 'ada' ? (
                    isInUndoWindow ? (
                      <span className="inline-flex max-w-full flex-wrap items-center rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 font-arabic text-sm font-bold text-emerald-300">
                        {isEn
                          ? `الحمد لله • Prayed (${undoSecsLeft}s)`
                          : `الحمد لله • আদায় সম্পন্ন (${toBanglaDigits(undoSecsLeft)}সে.)`}
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                          {isEn
                            ? '🔒 Permanently Locked'
                            : '🔒 স্থায়ীভাবে লকড'}
                        </span>
                        <button
                          type="button"
                          onClick={() => promptUnlockWaqt(w.id)}
                          title={
                            isEn
                              ? 'Unlock / Correct'
                              : 'ভুল সংশোধন / আনলক করুন'
                          }
                          className="btn-bubble px-2.5 py-1 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-amber-200 flex items-center gap-1"
                        >
                          <span>🔓</span>
                          <span>
                            {isEn ? 'Unlock / Edit' : 'আনলক / সংশোধন'}
                          </span>
                        </button>
                      </div>
                    )
                  ) : isAutoQada ? (
                    <span className="inline-flex max-w-full flex-wrap items-center rounded-full border border-rose-400/45 bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200">
                      {isEn
                        ? '⚠️ Auto-Qada'
                        : '⚠️ স্বয়ংক্রিয় কাজা (Auto-Qada)'}
                    </span>
                  ) : w.status === 'qada' ? (
                    isInUndoWindow ? (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-400/40">
                        {isEn
                          ? `Added to Qada (${undoSecsLeft}s)`
                          : `কাজা খাতায় যুক্ত (${toBanglaDigits(undoSecsLeft)}সে.)`}
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-400/40">
                          {isEn
                            ? '🔒 Permanently Locked'
                            : '🔒 স্থায়ীভাবে লকড'}
                        </span>
                        <button
                          type="button"
                          onClick={() => promptUnlockWaqt(w.id)}
                          title={
                            isEn
                              ? 'Unlock / Correct'
                              : 'ভুল সংশোধন / আনলক করুন'
                          }
                          className="btn-bubble px-2.5 py-1 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-amber-200 flex items-center gap-1"
                        >
                          <span>🔓</span>
                          <span>
                            {isEn ? 'Unlock / Edit' : 'আনলক / সংশোধন'}
                          </span>
                        </button>
                      </div>
                    )
                  ) : phase === 'active' ? (
                    <span className="inline-flex max-w-full flex-wrap items-center rounded-full border border-emerald-400/50 bg-emerald-500/25 px-3 py-1 text-xs font-bold text-emerald-200">
                      {isEn ? '● Active Waqt' : '● চলমান ওয়াক্ত'}
                    </span>
                  ) : phase === 'upcoming' ? (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/5 text-slate-400 border border-white/10">
                      {isEn ? '🔒 Upcoming' : '🔒 অপেক্ষমাণ'}
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30">
                      {isEn ? 'Time Passed' : 'সময় অতিক্রান্ত'}
                    </span>
                  )}
                </div>
              </div>

              {/* 10s Undo Banner */}
              {isInUndoWindow ? (
                <div className="mt-3 p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/45 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-amber-200">
                    {isEn ? (
                      <>
                        ⏳ Locks permanently in{' '}
                        <strong>{undoSecsLeft} seconds</strong>
                      </>
                    ) : (
                      <>
                        ⏳ <strong>{toBanglaDigits(undoSecsLeft)} সেকেন্ড</strong>{' '}
                        পর এটি স্থায়ীভাবে লক হয়ে যাবে
                      </>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => undoWaqtStatus(w.id)}
                    className="btn-bubble px-3.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md"
                  >
                    {isEn
                      ? `↩ Undo Mistake (${undoSecsLeft}s)`
                      : `↩ ভুল হয়েছে? ফিরিয়ে নিন (${toBanglaDigits(undoSecsLeft)}সে.)`}
                  </button>
                </div>
              ) : null}

              {/* MashaAllah Ada Banner */}
              {w.status === 'ada' ? (
                <div className="mt-3 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-center">
                  <p className="text-xs sm:text-sm font-semibold text-emerald-200">
                    <span className="font-arabic text-base sm:text-lg text-emerald-300">
                      ماشاء الله! تَقَبَّلَ اللَّهُ صَلَاتَكَ
                    </span>{' '}
                    —{' '}
                    {isEn
                      ? 'MashaAllah! May Allah accept your Salah.'
                      : 'মাশাআল্লাহ! আল্লাহ তাআলা আপনার নামাজ কবুল করুন।'}
                  </p>
                </div>
              ) : null}

              {/* Action Area */}
              {isAutoQada ? (
                <div className="mt-4 p-3.5 sm:p-4 rounded-2xl bg-linear-to-r from-rose-500/15 via-purple-500/15 to-indigo-500/15 border border-rose-400/45 shadow-[0_0_25px_rgba(244,63,94,0.18)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-rose-500/25 border border-rose-400/50 flex items-center justify-center text-base shrink-0">
                      ⚠️
                    </span>
                    <div>
                      <p className="text-xs sm:text-sm font-extrabold text-rose-200">
                        {isEn
                          ? '⚠️ Time Passed • Moved to Qada Ledger'
                          : '⚠️ সময় অতিক্রান্ত • কাজা খাতায় স্থানান্তরিত হয়েছে'}
                      </p>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        {isEn
                          ? 'Open Qada Ledger to mark it completed or adjust'
                          : 'নামাজটি আদায় করে থাকলে বা সংশোধন করতে চাইলে কাজা খাতায় যান'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={openAutoQadaInLedger}
                      className="btn-bubble px-4 py-2 rounded-xl bg-linear-to-r from-purple-500 to-indigo-600 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-500/30 flex items-center gap-1.5"
                    >
                      <span>
                        {isEn
                          ? '🔄 Complete or Edit in Qada Ledger'
                          : '🔄 কাজা খাতা থেকে পরিবর্তন বা আদায় করুন'}
                      </span>
                    </button>
                  </div>
                </div>
              ) : w.status === 'ada' ? null : (
                <div className="mt-4 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 sm:gap-3">
                  <button
                    type="button"
                    disabled={isFinalized || !prayerTimesReady}
                    onClick={() => markWaqtStatus(w.id, 'ada')}
                    className={`${
                      isFinalized || !prayerTimesReady
                        ? 'cursor-not-allowed'
                        : 'btn-bubble'
                    } min-h-11 gap-2 rounded-xl border px-3 py-2 font-bold flex flex-wrap items-center justify-center transition ${
                      isFinalized || !prayerTimesReady
                        ? 'bg-white/2 border-white/10 text-slate-500 opacity-35'
                        : isLockedUpcoming
                          ? 'bg-white/2 border-white/10 text-slate-500 opacity-55 cursor-not-allowed'
                          : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-200'
                    }`}
                  >
                    {isLockedUpcoming ? (
                      <span className="text-xs">🔒</span>
                    ) : null}
                    <span className="font-arabic text-xl sm:text-2xl leading-none">
                      أدى
                    </span>
                    <span className="text-sm sm:text-base font-extrabold">
                      {isEn ? '(Prayed)' : '(আদায়)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isFinalized || !prayerTimesReady}
                    onClick={() => markWaqtStatus(w.id, 'qada')}
                    className={`${
                      isFinalized || !prayerTimesReady
                        ? 'cursor-not-allowed'
                        : 'btn-bubble'
                    } min-h-11 gap-2 rounded-xl border px-3 py-2 font-bold flex flex-wrap items-center justify-center transition ${
                      w.status === 'qada'
                        ? 'bg-purple-500 text-white border-purple-300 shadow-lg shadow-purple-500/30'
                        : isFinalized || !prayerTimesReady
                          ? 'bg-white/2 border-white/10 text-slate-500 opacity-35'
                          : isLockedUpcoming
                            ? 'bg-white/2 border-white/10 text-slate-500 opacity-55 cursor-not-allowed'
                            : 'bg-purple-500/15 hover:bg-purple-500/25 border-purple-400/40 text-purple-200'
                    }`}
                  >
                    {isLockedUpcoming ? (
                      <span className="text-xs">🔒</span>
                    ) : w.status === 'qada' ? (
                      <span className="text-xs">✓</span>
                    ) : null}
                    <span className="font-arabic text-xl sm:text-2xl leading-none">
                      قضاء
                    </span>
                    <span className="text-sm sm:text-base font-extrabold">
                      {isEn ? '(Qada)' : '(কাজা)'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
