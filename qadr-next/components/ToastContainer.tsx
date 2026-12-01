'use client';

import { useQadr } from '@/lib/app-context';

export default function ToastContainer() {
  const { toasts } = useQadr();

  return (
    <div
      id="toastContainer"
      className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="theme-surface pointer-events-auto max-w-sm px-4 py-3 rounded-2xl bg-[#0f1320]/95 backdrop-blur-xl border border-emerald-400/40 shadow-2xl text-white section-fade-in"
        >
          <p className="text-xs sm:text-sm font-bold text-emerald-300">
            {t.title}
          </p>
          {t.subtitle ? (
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
              {t.subtitle}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
