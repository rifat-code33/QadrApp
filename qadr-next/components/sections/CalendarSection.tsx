'use client';

import { useState } from 'react';
import { useQadr } from '@/lib/app-context';
import { SoundEngine } from '@/lib/sound-engine';
import { HIJRI_MONTHS_BN, getFormattedDates, toBanglaDigits } from '@/lib/utils';

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export default function CalendarSection() {
  const { now, isEn } = useQadr();
  const [hijriMonthOffset, setHijriMonthOffset] = useState(0);
  const [englishMonthOffset, setEnglishMonthOffset] = useState(0);

  const { hijriBn } = getFormattedDates(now);

  // Hijri calculations
  let baseMonth = 5;
  let baseYear = 1448;
  let todayHijriDay = 6;
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(now);
    todayHijriDay = parseInt(
      parts.find((p) => p.type === 'day')?.value || '6',
      10
    );
    baseMonth =
      parseInt(parts.find((p) => p.type === 'month')?.value || '6', 10) - 1;
    baseYear = parseInt(
      parts.find((p) => p.type === 'year')?.value || '1448',
      10
    );
  } catch {
    // Fallback
  }

  const totalMonths = baseYear * 12 + baseMonth + hijriMonthOffset;
  const dispYear = Math.floor(totalMonths / 12);
  const dispMonth = ((totalMonths % 12) + 12) % 12;
  const startOffset = (((dispMonth + dispYear) % 7) + 7) % 7;
  const daysInHijriMonth = dispMonth % 2 === 0 ? 30 : 29;

  // English Gregorian calculations
  const targetDate = new Date(
    now.getFullYear(),
    now.getMonth() + englishMonthOffset,
    1
  );
  const enYear = targetDate.getFullYear();
  const enMonth = targetDate.getMonth();
  const firstDayIndex = new Date(enYear, enMonth, 1).getDay();
  const totalEnDays = new Date(enYear, enMonth + 1, 0).getDate();

  return (
    <section
      id="sec-calendar"
      className="app-section section-fade-in space-y-6"
    >
      {/* Dual Side-by-Side Calendar Boxes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Box 1: Arabic (Hijri) Calendar */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
                  التَّقْوِيمُ الْهِجْرِيُّ • আরবি ক্যালেন্ডার
                </span>
                <h2
                  id="hijriMonthTitle"
                  className="text-xl sm:text-2xl font-bold text-white mt-2"
                >
                  {HIJRI_MONTHS_BN[dispMonth]} {toBanglaDigits(dispYear)} হিজরি
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label={isEn ? 'Previous Hijri month' : 'পূর্ববর্তী হিজরি মাস'}
                  onClick={() => {
                    setHijriMonthOffset((v) => v - 1);
                    SoundEngine.playTap();
                  }}
                  title="পূর্ববর্তী হিজরি মাস"
                  className="btn-bubble min-h-11 min-w-11 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold flex items-center justify-center"
                >
                  ◀
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHijriMonthOffset(0);
                    SoundEngine.playTap();
                  }}
                  className="min-h-11 whitespace-nowrap px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/35 text-xs text-rose-200 font-semibold"
                >
                  আজ
                </button>
                <button
                  type="button"
                  aria-label={isEn ? 'Next Hijri month' : 'পরবর্তী হিজরি মাস'}
                  onClick={() => {
                    setHijriMonthOffset((v) => v + 1);
                    SoundEngine.playTap();
                  }}
                  title="পরবর্তী হিজরি মাস"
                  className="btn-bubble min-h-11 min-w-11 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold flex items-center justify-center"
                >
                  ▶
                </button>
              </div>
            </div>
            <p className="text-xs text-rose-200/90 mt-2">
              আজ: <strong id="hijriTodayLabel">{hijriBn}</strong>
            </p>

            {/* Hijri Month Grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mt-5 text-center text-xs">
              <div className="text-slate-400 font-bold py-1">রবি</div>
              <div className="text-slate-400 font-bold py-1">সোম</div>
              <div className="text-slate-400 font-bold py-1">মঙ্গল</div>
              <div className="text-slate-400 font-bold py-1">বুধ</div>
              <div className="text-slate-400 font-bold py-1">বৃহঃ</div>
              <div className="text-rose-400 font-bold py-1">জুমা</div>
              <div className="text-slate-400 font-bold py-1">শনি</div>
              <div
                id="hijriCalendarDays"
                className="col-span-7 grid grid-cols-7 gap-1.5 sm:gap-2"
              >
                {Array.from({ length: startOffset }).map((_, i) => (
                  <div key={`h-empty-${i}`} />
                ))}
                {Array.from({ length: daysInHijriMonth }, (_, idx) => {
                  const d = idx + 1;
                  const isToday =
                    hijriMonthOffset === 0 && d === todayHijriDay;
                  const isAyyamBeed = d === 13 || d === 14 || d === 15;
                  const isFriday = (startOffset + d - 1) % 7 === 5;
                  return (
                    <div
                      key={`h-day-${d}`}
                      className={`py-2 rounded-xl font-bold text-xs sm:text-sm transition ${
                        isToday
                          ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40'
                          : isAyyamBeed
                            ? 'bg-rose-500/15 border border-rose-400/50 text-rose-200'
                            : isFriday
                              ? 'bg-white/4 text-rose-300'
                              : 'bg-white/2 text-slate-200'
                      }`}
                    >
                      {toBanglaDigits(d)}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> আজকের হিজরি
              তারিখ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full border border-rose-400" />{' '}
              আইয়ামে বীজ (১৩-১৫)
            </span>
          </div>
        </div>

        {/* Box 2: Separate English (Gregorian) Calendar */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/15">
                  ENGLISH CALENDAR • ইংরেজি ক্যালেন্ডার
                </span>
                <h2
                  id="englishMonthTitle"
                  className="text-xl sm:text-2xl font-bold text-white mt-2"
                >
                  {MONTHS_EN[enMonth]} {enYear}
                </h2>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  aria-label={isEn ? 'Previous month' : 'পূর্ববর্তী মাস'}
                  onClick={() => {
                    setEnglishMonthOffset((v) => v - 1);
                    SoundEngine.playTap();
                  }}
                  title="Previous Month"
                  className="btn-bubble min-h-11 min-w-11 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold flex items-center justify-center"
                >
                  ◀
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEnglishMonthOffset(0);
                    SoundEngine.playTap();
                  }}
                  className="min-h-11 whitespace-nowrap px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/35 text-xs text-rose-200 font-semibold"
                >
                  Today
                </button>
                <button
                  type="button"
                  aria-label={isEn ? 'Next month' : 'পরবর্তী মাস'}
                  onClick={() => {
                    setEnglishMonthOffset((v) => v + 1);
                    SoundEngine.playTap();
                  }}
                  title="Next Month"
                  className="btn-bubble min-h-11 min-w-11 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-bold flex items-center justify-center"
                >
                  ▶
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-300 mt-2">
              Today:{' '}
              <strong id="englishTodayLabel" className="text-white">
                {DAYS_EN[now.getDay()]}, {now.getDate()}{' '}
                {MONTHS_EN[now.getMonth()]} {now.getFullYear()}
              </strong>
            </p>

            {/* English Month Grid */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mt-5 text-center text-xs">
              <div className="text-slate-400 font-bold py-1">Sun</div>
              <div className="text-slate-400 font-bold py-1">Mon</div>
              <div className="text-slate-400 font-bold py-1">Tue</div>
              <div className="text-slate-400 font-bold py-1">Wed</div>
              <div className="text-slate-400 font-bold py-1">Thu</div>
              <div className="text-rose-400 font-bold py-1">Fri</div>
              <div className="text-slate-400 font-bold py-1">Sat</div>
              <div
                id="englishCalendarDays"
                className="col-span-7 grid grid-cols-7 gap-1.5 sm:gap-2"
              >
                {Array.from({ length: firstDayIndex }).map((_, i) => (
                  <div key={`e-empty-${i}`} />
                ))}
                {Array.from({ length: totalEnDays }, (_, idx) => {
                  const d = idx + 1;
                  const isToday =
                    englishMonthOffset === 0 && d === now.getDate();
                  const isFriday = (firstDayIndex + d - 1) % 7 === 5;
                  return (
                    <div
                      key={`e-day-${d}`}
                      className={`py-2 rounded-xl font-bold text-xs sm:text-sm transition ${
                        isToday
                          ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/40'
                          : isFriday
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-400/25'
                            : 'bg-white/2 text-slate-200'
                      }`}
                    >
                      {d}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Today
              (আজকের তারিখ)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400/50" /> Friday
              (জুমাবার)
            </span>
          </div>
        </div>
      </div>

      {/* Upcoming Islamic Sacred Events */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {isEn ? (
          <>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-semibold">
                  Sacred Night
                </span>
                <span className="text-xs text-slate-400">15 Sha&apos;ban</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">
                Laylatul Bara&apos;ah (Shab-e-Barat)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Special night for voluntary worship, repentance, and seeking
                forgiveness
              </p>
            </div>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-semibold">
                  Blessed Month
                </span>
                <span className="text-xs text-slate-400">1 Ramadan</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">
                Arrival of Holy Ramadan
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Month of fasting (Sawm), Taraweeh, and revelation of the Holy
                Quran
              </p>
            </div>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                  Better Than 1000 Months
                </span>
                <span className="text-xs text-slate-400">27 Ramadan</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">
                Laylatul Qadr (Night of Power)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Seek it in the odd nights of the last ten days of Ramadan
              </p>
            </div>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 font-semibold">
                  Day of Joy
                </span>
                <span className="text-xs text-slate-400">1 Shawwal</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">Eid-ul-Fitr</h3>
              <p className="text-xs text-slate-400 mt-1">
                Giving Zakat-ul-Fitr and Eid congregational prayer
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-semibold">
                  আসন্ন পবিত্র রাত
                </span>
                <span className="text-xs text-slate-400">১৫ শাবান</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">
                লাইলাতুল বরাত (শবে বরাত)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                নফল ইবাদত, তওবা ও ক্ষমা প্রার্থনার বিশেষ রজনী
              </p>
            </div>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-semibold">
                  পবিত্র মাস
                </span>
                <span className="text-xs text-slate-400">১ রমজান</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">
                মাহে রমজানের আগমন
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                সিয়াম সাধনা, তারাবিহ ও কুরআন নাজিলের মাস
              </p>
            </div>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                  হাজার মাসের শ্রেষ্ঠ
                </span>
                <span className="text-xs text-slate-400">২৭ রমজান</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">
                লাইলাতুল কদর (শবে কদর)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                রমজানের শেষ দশকের বিজোড় রাতসমূহে তালাশ করুন
              </p>
            </div>
            <div className="gradient-border-card p-5">
              <div className="flex justify-between items-start">
                <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 font-semibold">
                  খুশির দিন
                </span>
                <span className="text-xs text-slate-400">১ শাওয়াল</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-2">
                পবিত্র ঈদুল ফিতর
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                সদকাতুল ফিতর আদায় ও ঈদের জামাত
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
