'use client';

import { QADA_QUOTES, QADA_QUOTES_EN } from '@/lib/constants';
import { useQadr } from '@/lib/app-context';
import { getQadaItemDisplay } from '@/lib/qada-helpers';
import type { QadaItem } from '@/lib/types';
import { getRemainingUndoSeconds, toBanglaDigits } from '@/lib/utils';

export default function QadaSection() {
  const {
    appState,
    isEn,
    nowMs,
    qadaResolveUndoDeadlines,
    resolveQadaItem,
    undoResolvedQada,
    promptEditQadaItem,
    promptDeleteQadaItem,
    promptUnlockCompletedQada,
  } = useQadr();

  const fmtNum = (n: number) => (isEn ? String(n) : toBanglaDigits(n));

  // Group pending Qada items by date
  const dateGroups: Array<{
    key: string;
    date: string;
    day: string;
    items: QadaItem[];
  }> = [];
  const groupMap = new Map<
    string,
    { key: string; date: string; day: string; items: QadaItem[] }
  >();

  appState.qadaList.forEach((item) => {
    const key = item.dateKey || item.date;
    let group = groupMap.get(key);
    if (!group) {
      group = {
        key,
        date: item.date,
        day: item.day,
        items: [],
      };
      groupMap.set(key, group);
      dateGroups.push(group);
    }
    group.items.push(item);
  });

  let globalIdx = 0;

  return (
    <section id="sec-qada" className="app-section section-fade-in space-y-6">
      <div className="glass-card p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
              {isEn
                ? 'قضاء الحساب • QADA LEDGER'
                : 'قضاء الحساب • কাজা খাতা'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              {isEn
                ? 'Qada Prayers Tracker & Settlement'
                : 'কাজা নামাজের হিসাব ও আদায়'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {isEn ? (
                <>
                  After praying missed prayers, tap{' '}
                  <strong>قُضِيَت (Completed)</strong>
                </>
              ) : (
                <>
                  ছুটে যাওয়া ওয়াক্তসমূহ আদায় করে{' '}
                  <strong>قُضِيَت (আদায় হলো)</strong> বাটনে চাপ দিন
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-3 rounded-2xl bg-purple-500/15 border border-purple-400/35 text-center">
              <span className="text-[11px] text-purple-200 block">
                {isEn ? 'Pending Qada' : 'বাকি কাজা'}
              </span>
              <strong
                id="qadaPendingTotal"
                className="text-2xl font-extrabold text-white"
              >
                {fmtNum(appState.qadaList.length)}
              </strong>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-center">
              <span className="text-[11px] text-emerald-200 block">
                {isEn ? 'Completed Qada' : 'আদায়কৃত কাজা'}
              </span>
              <strong
                id="qadaClearedTotal"
                className="text-2xl font-extrabold text-emerald-300"
              >
                {fmtNum(appState.qadaClearedCount)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      <div id="qadaListContainer" className="space-y-4">
        {appState.qadaList.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <span className="font-arabic text-4xl text-emerald-400 block mb-2">
              الحمد لله
            </span>
            <h3 className="text-xl font-bold text-white">
              {isEn
                ? 'No Pending Qada Prayers!'
                : 'কোনো কাজা নামাজ বাকি নেই!'}
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              {isEn
                ? 'May Allah accept all your worship.'
                : 'আল্লাহ আপনার সকল ইবাদত কবুল করুন।'}
            </p>
          </div>
        ) : (
          dateGroups.map((group) => {
            const headerTitle = group.day
              ? `📅 ${group.date} — ${group.day}`
              : `📅 ${group.date}`;
            return (
              <div
                key={group.key}
                className="glass-card p-5 sm:p-6 border border-purple-500/25 space-y-4"
              >
                <div className="flex flex-col items-center justify-center text-center pb-3 border-b border-white/10">
                  <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-1.5 rounded-full bg-purple-500/15 border border-purple-400/40">
                    <h3 className="min-w-0 text-base sm:text-xl font-extrabold tracking-wide dynamic-title-glow">
                      {headerTitle}
                    </h3>
                    <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/30 text-purple-200 border border-purple-400/30">
                      {isEn
                        ? `${group.items.length} Waqts`
                        : `${toBanglaDigits(group.items.length)} ওয়াক্ত`}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 date-group-items">
                  {group.items.map((item) => {
                    const { arabic: qadaArabic, bangla: qadaBangla } =
                      getQadaItemDisplay(item, isEn);
                    const quotesArr = isEn ? QADA_QUOTES_EN : QADA_QUOTES;
                    const quote = quotesArr[globalIdx % quotesArr.length];
                    globalIdx++;

                    return (
                      <div
                        key={item.id}
                        className="gradient-border-card grid min-w-0 grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-purple-500/20 border border-purple-400/40 font-arabic text-xl text-purple-200 font-bold">
                            {fmtNum(globalIdx)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                              <span className="font-arabic text-2xl font-bold text-white">
                                {qadaArabic}
                              </span>
                              <span className="text-sm font-bold text-purple-300">
                                ({qadaBangla})
                              </span>
                              {item.isAutoQada ? (
                                <span className="inline-flex shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-200 border border-rose-400/40">
                                  Auto-Qada
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1 text-xs text-slate-300">
                              <span className="shrink-0">📅</span>
                              <span>{item.date}</span>
                              {item.day ? <span>• {item.day}</span> : null}
                            </p>
                          </div>
                        </div>

                        <div className="min-w-0 rounded-xl border border-white/10 bg-white/3 px-4 py-3 text-center">
                          <p className="waqt-quote-text break-words text-sm sm:text-base font-bold leading-snug">
                            {quote}
                          </p>
                        </div>

                        <div className="flex min-w-0 flex-wrap items-center gap-2 lg:col-span-2 lg:justify-end">
                          <button
                            type="button"
                            onClick={() => promptEditQadaItem(item.id)}
                            title={isEn ? 'Edit Qada' : 'এডিট / সংশোধন'}
                            className="btn-bubble inline-flex min-h-10 shrink-0 items-center justify-center px-2.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-xs font-bold"
                          >
                            ✏️
                          </button>
                          <button
                            type="button"
                            onClick={() => promptDeleteQadaItem(item.id)}
                            title={isEn ? 'Delete Entry' : 'মুছে ফেলুন'}
                            className="btn-bubble inline-flex min-h-10 shrink-0 items-center justify-center px-2.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 text-xs font-bold"
                          >
                            🗑️
                          </button>
                          <button
                            type="button"
                            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-amber-200 cursor-default"
                          >
                            <span className="shrink-0">⏳</span>
                            <span className="font-arabic text-lg leading-none">
                              قضاء
                            </span>
                            <span className="whitespace-nowrap">
                              {isEn ? '(Pending Qada)' : '(কাজা আছে)'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => resolveQadaItem(item.id)}
                            className="btn-bubble inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-purple-300/25 bg-purple-600 px-4 py-2 text-white font-bold"
                          >
                            <span className="shrink-0">✓</span>
                            <span className="font-arabic text-xl leading-none">
                              قُضِيَت
                            </span>
                            <span className="whitespace-nowrap text-sm font-extrabold">
                              {isEn ? '(Completed)' : '(আদায় হলো)'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {Array.isArray(appState.completedQadaList) &&
      appState.completedQadaList.length > 0 ? (
        <div id="completedQadaSection" className="space-y-3 pt-2">
          <h3 className="text-base sm:text-lg font-bold text-emerald-300">
            {isEn
              ? '✓ Recently Completed Qada Prayers'
              : '✓ সাম্প্রতিক আদায়কৃত কাজা নামাজ'}
          </h3>
          <div id="completedQadaListContainer" className="space-y-2.5">
            {appState.completedQadaList.map((item) => {
              const { arabic: qadaArabic, bangla: qadaBangla } =
                getQadaItemDisplay(item, isEn);
              const undoSecs = getRemainingUndoSeconds(
                { ...qadaResolveUndoDeadlines },
                item.id,
                nowMs
              );
              const inUndo = undoSecs > 0;

              return (
                <div
                  key={item.id}
                  className="glass-card p-4 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-arabic text-xl font-bold text-emerald-300">
                        {qadaArabic}
                      </span>
                      <span className="text-sm font-bold text-white">
                        ({qadaBangla})
                      </span>
                      <span className="inline-flex shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                        {inUndo
                          ? isEn
                            ? `⏳ Completed (${undoSecs}s)`
                            : `⏳ আদায় সম্পন্ন (${toBanglaDigits(undoSecs)}সে.)`
                          : isEn
                            ? '✓ Completed'
                            : '✓ আদায় সম্পন্ন'}
                      </span>
                    </div>
                    <p className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1 text-xs text-slate-400">
                      <span className="shrink-0">📅</span>
                      <span>{item.date}</span>
                      {item.day ? <span>• {item.day}</span> : null}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        inUndo
                          ? undoResolvedQada(item.id)
                          : promptUnlockCompletedQada(item.id)
                      }
                      className="btn-bubble px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-amber-200 font-bold text-xs sm:text-sm flex items-center gap-1.5"
                    >
                      <span>
                        {inUndo
                          ? isEn
                            ? '↩ Revert to Qada'
                            : '↩ কাজা আছে (ফিরিয়ে নিন)'
                          : isEn
                            ? '🔓 Unlock / Revert'
                            : '🔓 আনলক / কাজায় নিন'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
