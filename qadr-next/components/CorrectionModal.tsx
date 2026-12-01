'use client';

import { useState } from 'react';
import { useQadr } from '@/lib/app-context';
import type { CorrectionModalConfig } from '@/lib/types';

function CorrectionModalInner({
  config,
  onClose,
}: {
  config: CorrectionModalConfig;
  onClose: () => void;
}) {
  const [dateVal, setDateVal] = useState(config.dateVal || '');
  const [dayVal, setDayVal] = useState(config.dayVal || '');

  return (
    <div
      id="smartCorrectionModal"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4 bg-black/75 backdrop-blur-md"
    >
      <div className="theme-surface glass-card max-h-[calc(100dvh-2rem)] w-full min-w-0 max-w-md overflow-y-auto overscroll-contain p-5 sm:p-6 border border-white/20 shadow-2xl space-y-4 section-fade-in">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              id="modalBadgeText"
              className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full accent-soft-bg accent-text"
            >
              {config.badge}
            </span>
            <h3
              id="modalTitleText"
              className="text-xl font-bold text-white mt-2"
            >
              {config.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 shrink-0 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center text-sm"
          >
            ✕
          </button>
        </div>

        <p
          id="modalBodyText"
          className="text-sm text-slate-300 leading-relaxed"
        >
          {config.body}
        </p>

        {config.showEditFields ? (
          <div id="modalQadaEditFields" className="space-y-3 pt-1">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                তারিখ / নোট পরিবর্তন করুন
              </label>
              <input
                id="modalQadaDateInput"
                type="text"
                value={dateVal}
                onChange={(e) => setDateVal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                দিন / মন্তব্য
              </label>
              <input
                id="modalQadaDayInput"
                type="text"
                value={dayVal}
                onChange={(e) => setDayVal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>
        ) : null}

        <div
          id="modalActionButtons"
          className="flex flex-wrap items-center justify-end gap-2.5 pt-2"
        >
          {config.buttons.map((b, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => b.onClick(dateVal, dayVal)}
              className={b.className}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CorrectionModal() {
  const { modalConfig, closeCorrectionModal } = useQadr();

  if (!modalConfig) return null;

  return (
    <CorrectionModalInner
      key={`${modalConfig.title}-${modalConfig.dateVal || ''}-${modalConfig.dayVal || ''}`}
      config={modalConfig}
      onClose={closeCorrectionModal}
    />
  );
}
