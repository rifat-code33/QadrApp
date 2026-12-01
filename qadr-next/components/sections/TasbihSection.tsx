'use client';

import { useQadr } from '@/lib/app-context';
import { toBanglaDigits } from '@/lib/utils';

export default function TasbihSection() {
  const {
    appState,
    isEn,
    selectTasbihDhikr,
    incrementTasbih,
    resetTasbihCount,
  } = useQadr();

  const t = appState.tasbih;
  const dhikrEnMap: Record<string, string> = {
    সুবহানাল্লাহ: 'SubhanAllah',
    আলহামদুলিল্লাহ: 'Alhamdulillah',
    'আল্লাহু আকবার': 'Allahu Akbar',
    আস্তাগফিরুল্লাহ: 'Astaghfirullah',
  };

  return (
    <section
      id="sec-tasbih"
      className="app-section section-fade-in space-y-6"
    >
      <div className="glass-card p-6 sm:p-8 text-center">
        <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
          {isEn
            ? 'التَّسْبِيحُ وَالذِّكْرُ • DIGITAL TASBIH'
            : 'التَّسْبِيحُ وَالذِّكْرُ • ডিজিটাল তাসবিহ'}
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
          {isEn
            ? 'Dhikr & Digital Tasbih Counter'
            : 'জিকির ও তাসবিহ গণনাকারী'}
        </h2>

        {/* Dhikr Presets */}
        <div className="flex flex-wrap justify-center gap-2.5 mt-5">
          <button
            type="button"
            onClick={() =>
              selectTasbihDhikr('سُبْحَانَ اللَّهِ', 'সুবহানাল্লাহ', 33)
            }
            className="btn-bubble min-h-11 whitespace-nowrap px-3 sm:px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs sm:text-sm font-bold"
          >
            {isEn ? 'سُبْحَانَ اللَّهِ (33)' : 'سُبْحَانَ اللَّهِ (৩৩)'}
          </button>
          <button
            type="button"
            onClick={() =>
              selectTasbihDhikr('الْحَمْدُ لِلَّهِ', 'আলহামদুলিল্লাহ', 33)
            }
            className="btn-bubble min-h-11 whitespace-nowrap px-3 sm:px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs sm:text-sm font-bold"
          >
            {isEn ? 'الْحَمْدُ لِلَّهِ (33)' : 'الْحَمْدُ لِلَّهِ (৩৩)'}
          </button>
          <button
            type="button"
            onClick={() =>
              selectTasbihDhikr('اللَّهُ أَكْبَرُ', 'আল্লাহু আকবার', 34)
            }
            className="btn-bubble min-h-11 whitespace-nowrap px-3 sm:px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs sm:text-sm font-bold"
          >
            {isEn ? 'اللَّهُ أَكْبَرُ (34)' : 'اللَّهُ أَكْبَرُ (৩৪)'}
          </button>
          <button
            type="button"
            onClick={() =>
              selectTasbihDhikr('أَسْتَغْفِرُ اللَّهَ', 'আস্তাগফিরুল্লাহ', 100)
            }
            className="btn-bubble min-h-11 whitespace-nowrap px-3 sm:px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs sm:text-sm font-bold"
          >
            {isEn
              ? 'أَسْتَغْفِرُ اللَّهَ (100)'
              : 'أَسْتَغْفِرُ اللَّهَ (১০০)'}
          </button>
        </div>

        {/* Active Dhikr Display */}
        <div className="mt-6">
          <p
            id="tasbihArabicText"
            className="font-arabic text-4xl sm:text-5xl text-amber-300 arabic-glow-pulse"
          >
            {t.arabic}
          </p>
          <p
            id="tasbihBanglaText"
            className="text-base sm:text-lg font-bold text-white mt-1"
          >
            {isEn ? dhikrEnMap[t.bangla] || t.bangla : t.bangla}
          </p>
        </div>

        {/* Giant Interactive Tap Circle */}
        <div className="relative w-52 h-52 sm:w-60 sm:h-60 mx-auto my-7 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-amber-400/40 tasbih-ring pointer-events-none" />
          <button
            type="button"
            onClick={incrementTasbih}
            className="btn-bubble relative w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-linear-to-b from-amber-500/25 to-amber-900/30 border-2 border-amber-400/70 shadow-[0_0_45px_rgba(245,158,11,0.3)] flex flex-col items-center justify-center select-none active:scale-[0.98]"
          >
            <span
              id="tasbihCurrentCount"
              className="font-mono text-5xl sm:text-6xl font-extrabold text-white"
            >
              {isEn ? String(t.count) : toBanglaDigits(t.count)}
            </span>
            <span
              id="tasbihTargetLabel"
              className="text-xs text-amber-200 mt-1.5 font-semibold"
            >
              {isEn
                ? `Target: ${t.target} times`
                : `লক্ষ্য: ${toBanglaDigits(t.target)} বার`}
            </span>
            <span className="text-[11px] text-slate-300 mt-1">
              {isEn ? 'Tap Here' : 'ট্যাপ করুন'}
            </span>
          </button>
        </div>

        {/* Controls & Lifetime Count */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={resetTasbihCount}
            className="btn-bubble min-h-11 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-300 text-xs sm:text-sm font-semibold"
          >
            {isEn ? '↺ Reset' : '↺ রিসেট করুন'}
          </button>
          <div className="px-4 py-2.5 rounded-xl bg-black/40 border border-amber-400/30 text-xs sm:text-sm text-amber-200">
            {isEn ? 'Lifetime Dhikr: ' : 'সর্বমোট জিকির: '}
            <strong
              id="tasbihLifetimeCount"
              className="text-white font-bold"
            >
              {isEn ? String(t.lifetime) : toBanglaDigits(t.lifetime)}
            </strong>
            {isEn ? ' times' : ' বার'}
          </div>
        </div>
      </div>
    </section>
  );
}
