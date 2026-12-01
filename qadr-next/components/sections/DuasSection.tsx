'use client';

import { useState } from 'react';
import { DUAS_DATA } from '@/lib/constants';
import { useQadr } from '@/lib/app-context';
import { SoundEngine } from '@/lib/sound-engine';
import type { DuaCategory } from '@/lib/types';

export default function DuasSection() {
  const { isEn, showToast } = useQadr();
  const [activeCategory, setActiveCategory] = useState<DuaCategory>('all');

  const cats: Array<{ id: DuaCategory; bn: string; en: string }> = [
    { id: 'all', bn: 'সব দোয়া', en: 'All Duas' },
    { id: 'salah', bn: 'নামাজের পর', en: 'After Salah' },
    { id: 'morning', bn: 'সকাল-সন্ধ্যা', en: 'Morning & Evening' },
    { id: 'forgiveness', bn: 'ক্ষমা প্রার্থনা', en: 'Forgiveness' },
  ];

  const filtered =
    activeCategory === 'all'
      ? DUAS_DATA
      : DUAS_DATA.filter((d) => d.cat === activeCategory);

  const copyDuaText = async (text: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      showToast(
        isEn ? 'Clipboard is unavailable' : 'ক্লিপবোর্ড ব্যবহার করা যাচ্ছে না'
      );
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      SoundEngine.playSuccess();
      showToast(isEn ? '📋 Dua copied to clipboard' : '📋 দোয়া কপি করা হয়েছে');
    } catch {
      SoundEngine.playAlert();
      showToast(
        isEn ? 'Could not copy Dua' : 'দোয়া কপি করা যায়নি',
        isEn ? 'Check clipboard permissions and try again' : 'অনুমতি যাচাই করে আবার চেষ্টা করুন'
      );
    }
  };

  return (
    <section id="sec-duas" className="app-section section-fade-in space-y-6">
      <div className="glass-card p-6">
        <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
          {isEn
            ? 'حِصْنُ الْمُسْلِم • MASNOON DUAS'
            : 'حِصْنُ الْمُسْلِم • মাসনুন দোয়া'}
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
          {isEn
            ? 'Essential Daily Duas & Supplications'
            : 'দৈনন্দিন জীবনের প্রয়োজনীয় দোয়া ও জিকির'}
        </h2>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {cats.map((c) => {
            const isSelected = activeCategory === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveCategory(c.id);
                  SoundEngine.playTap();
                }}
                className={
                  isSelected
                    ? 'dua-cat-btn inline-flex min-h-11 items-center justify-center whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold accent-bg text-slate-950'
                    : 'dua-cat-btn inline-flex min-h-11 items-center justify-center whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold bg-white/5 text-slate-300'
                }
              >
                {isEn ? c.en : c.bn}
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="duasListContainer"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {filtered.map((d, idx) => (
          <div
            key={idx}
            className="gradient-border-card p-5 space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2.5">
              <h3 className="text-base sm:text-lg font-bold text-teal-300">
                {isEn ? d.titleEn || d.title : d.title}
              </h3>
              <p
                className="font-arabic text-2xl sm:text-3xl text-white leading-loose text-right"
                dir="rtl"
              >
                {d.arabic}
              </p>
              <p className="text-xs sm:text-sm text-slate-300">
                <strong className="text-teal-200">
                  {isEn ? 'Pronunciation:' : 'উচ্চারণ:'}
                </strong>{' '}
                {isEn ? d.pronunciationEn || d.pronunciation : d.pronunciation}
              </p>
              <p className="text-xs sm:text-sm text-slate-400">
                <strong className="text-slate-200">
                  {isEn ? 'Meaning:' : 'অর্থ:'}
                </strong>{' '}
                {isEn ? d.meaningEn || d.meaning : d.meaning}
              </p>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => copyDuaText(d.arabic)}
                className="btn-bubble inline-flex min-h-11 items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-teal-500/15 border border-teal-400/35 text-teal-200 text-xs font-semibold"
              >
                {isEn ? '📋 Copy Dua' : '📋 দোয়া কপি করুন'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
