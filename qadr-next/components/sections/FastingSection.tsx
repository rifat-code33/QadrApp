'use client';

import { useQadr } from '@/lib/app-context';
import { MONTHS_BN, toBanglaDigits } from '@/lib/utils';

export default function FastingSection() {
  const {
    now,
    appState,
    isEn,
    toggleRamadanDay,
    toggleNofolDate,
    clearCurrentMonthNofol,
  } = useQadr();

  const completedRamadan = Array.isArray(appState.ramadanDays)
    ? appState.ramadanDays
    : [];
  const ramadanPct = Math.round((completedRamadan.length / 30) * 100);

  const year = now.getFullYear();
  const month = now.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  const selectedNofol = Array.isArray(appState.nofolDates)
    ? appState.nofolDates
    : [];
  const currentMonthSelected = selectedNofol
    .filter((k) => k.startsWith(monthPrefix))
    .sort();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return (
    <section
      id="sec-fasting"
      className="app-section section-fade-in space-y-6"
    >
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
              {isEn
                ? 'صِيَامُ رَمَضَانَ • FASTING TRACKER'
                : 'صِيَامُ رَمَضَانَ • রোজা ট্র্যাকার'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              {isEn
                ? 'Ramadan & Voluntary Fasting Tracker'
                : 'রমজান ও নফল রোজার হিসাব'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {isEn
                ? 'Tap each box below to mark every completed fast'
                : 'প্রতিটি রোজা রাখার পর নিচের বক্সে ট্যাপ করে চিহ্নিত করুন'}
            </p>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-orange-500/15 border border-orange-400/30 text-right">
            <span className="text-xs text-orange-200 block">
              {isEn ? 'Completed Ramadan Fasts' : 'সম্পন্ন রমজান রোজা'}
            </span>
            <strong
              id="ramadanCompletedText"
              className="text-2xl font-bold text-white"
            >
              {toBanglaDigits(completedRamadan.length)} / ৩০
            </strong>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden mt-5">
          <div
            id="ramadanProgressBar"
            className="h-full bg-linear-to-r from-orange-500 to-amber-400 transition-all duration-300"
            style={{ width: `${ramadanPct}%` }}
          />
        </div>

        {/* 30 Days Ramadan Grid */}
        <div
          id="ramadanDaysGrid"
          className="mt-6 grid grid-cols-3 gap-2.5 min-[480px]:grid-cols-5 sm:grid-cols-6 md:grid-cols-10"
        >
          {Array.from({ length: 30 }, (_, idx) => {
            const d = idx + 1;
            const isDone = completedRamadan.includes(d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => toggleRamadanDay(d)}
                className={`btn-bubble p-2.5 rounded-xl border text-center transition ${
                  isDone
                    ? 'bg-orange-500 text-slate-950 border-orange-300 font-extrabold shadow-md shadow-orange-500/30'
                    : 'bg-white/3 border-white/10 text-slate-300 hover:border-orange-400/50'
                }`}
              >
                <span className="text-xs block">
                  {toBanglaDigits(d)} রমজান
                </span>
                <span className="text-sm font-bold block mt-0.5">
                  {isDone ? '✓' : '○'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Current Month Nofol Fasting Date Picker & Tracker */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
              {isEn
                ? 'صِيَامُ التَّطَوُّعِ • CURRENT MONTH VOLUNTARY FASTS'
                : 'صِيَامُ التَّطَوُّعِ • চলতি মাসের নফল রোজার হিসাব'}
            </span>
            <h3
              id="nofolMonthTitle"
              className="text-xl font-bold text-white mt-2"
            >
              নফল রোজা — {MONTHS_BN[month]} {toBanglaDigits(year)}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              {isEn
                ? 'Tap the dates on which you observed voluntary (Nafl) fasts this month'
                : 'বর্তমান মাসে যে তারিখে নফল রোজা রেখেছেন, সেই তারিখের ঘরে ক্লিক করুন'}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-black/40 px-4 py-3 rounded-2xl border border-orange-400/30">
            <div className="text-center pr-3 border-r border-white/10">
              <span className="text-[11px] text-slate-400 block">
                {isEn ? 'This Month' : 'এই মাসে নফল রোজা'}
              </span>
              <strong
                id="nofolMonthTotalCount"
                className="text-2xl font-bold text-orange-400"
              >
                {toBanglaDigits(currentMonthSelected.length)} টি
              </strong>
            </div>
            <div className="text-center pl-1">
              <span className="text-[11px] text-slate-400 block">
                {isEn ? 'All-Time Total' : 'সর্বমোট নফল'}
              </span>
              <strong
                id="nofolAllTimeCount"
                className="text-2xl font-bold text-amber-300"
              >
                {toBanglaDigits(selectedNofol.length)} টি
              </strong>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/2 p-3 text-xs text-slate-300">
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> রোজা
              রাখা হয়েছে
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border border-amber-400" />{' '}
              সোম / বৃহঃ সুন্নাহ দিন
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/60" />{' '}
              আজকের তারিখ
            </span>
          </div>
          <button
            type="button"
            onClick={clearCurrentMonthNofol}
            className="min-h-10 whitespace-nowrap text-xs text-slate-400 hover:text-rose-300 underline"
          >
            {isEn ? 'Reset This Month' : 'এই মাসের হিসাব রিসেট'}
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400">
          <div>রবি</div>
          <div>সোম 🌙</div>
          <div>মঙ্গল</div>
          <div>বুধ</div>
          <div>বৃহঃ 🌙</div>
          <div className="text-rose-400">জুমা</div>
          <div>শনি</div>
        </div>

        {/* Dynamic Current Month Dates Grid */}
        <div id="nofolMonthCalendarGrid" className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`n-empty-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, idx) => {
            const d = idx + 1;
            const key = `${monthPrefix}-${String(d).padStart(2, '0')}`;
            const isFasted = selectedNofol.includes(key);
            const dayOfWeek = new Date(year, month, d).getDay();
            const isSunnahMonThu = dayOfWeek === 1 || dayOfWeek === 4;
            const isToday = d === now.getDate();

            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleNofolDate(key, d, MONTHS_BN[month])}
                className={`btn-bubble py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition ${
                  isFasted
                    ? 'bg-orange-500 text-slate-950 border-orange-300 shadow-md shadow-orange-500/30'
                    : isToday
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : isSunnahMonThu
                        ? 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                        : 'bg-white/3 border-white/10 text-slate-300'
                }`}
              >
                {toBanglaDigits(d)}
              </button>
            );
          })}
        </div>

        {/* Selected Dates List Pills */}
        <div className="pt-3 border-t border-white/10">
          <span className="text-xs font-semibold text-slate-300 block mb-2">
            এই মাসে রোজা রাখা তারিখসমূহ:
          </span>
          <div
            id="nofolSelectedDatesList"
            className="flex flex-wrap gap-2 text-xs text-slate-400"
          >
            {currentMonthSelected.length === 0 ? (
              <span>এখনো কোনো তারিখ নির্বাচন করা হয়নি</span>
            ) : (
              currentMonthSelected.map((k) => {
                const dayPart = parseInt(k.split('-')[2], 10);
                return (
                  <span
                    key={k}
                    className="px-2.5 py-1 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-200 font-semibold"
                  >
                    {toBanglaDigits(dayPart)} {MONTHS_BN[month]}
                  </span>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
