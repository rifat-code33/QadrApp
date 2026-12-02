'use client';

import { useState } from 'react';
import { useQadr } from '@/lib/app-context';

export default function AuthSection() {
  const { isEn, guestName, saveGuestName, continueAsGuest } = useQadr();
  const [draftName, setDraftName] = useState<string | null>(null);
  const nameInput = draftName ?? guestName;
  const isProfileCompleted =
    Boolean(guestName) &&
    (draftName === null || draftName.trim() === guestName);

  return (
    <section id="sec-auth" className="app-section section-fade-in space-y-6">
      <div className="glass-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full accent-soft-bg accent-text">
              {isEn
                ? 'SECTION 1 • GUEST PROFILE & LOCAL STORAGE'
                : 'সেকশন ১ • গেস্ট প্রোফাইল ও লোকাল স্টোরেজ'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mt-2">
              {isEn
                ? 'Direct Use (No Account Required)'
                : 'সরাসরি ব্যবহার (কোনো অ্যাকাউন্ট ছাড়াই)'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {isEn
                ? 'Use all features immediately without sign-in or registration — all data stays safely on your device'
                : 'কোনো লগইন বা অ্যাকাউন্ট খোলার ঝামেলা ছাড়াই সব ফিচার ব্যবহার করুন—আপনার সব হিসাব নিরাপদে ডিভাইসে সংরক্ষিত থাকবে'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => continueAsGuest(nameInput)}
              className="btn-bubble px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold flex items-center gap-1.5"
            >
              {isEn ? '👤 Continue as Guest' : '👤 গেস্ট হিসেবে চালিয়ে যান'}
            </button>
          </div>
        </div>

        <div className="space-y-5 max-w-md mx-auto mt-6">
          {/* Guest Mode Custom Name Save Card (localStorage: salah_guest_name) */}
          <div
            id="guestNameSaveBox"
            className="p-4 rounded-2xl bg-white/3 border border-cyan-400/30 space-y-2.5 text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="guestNameInput"
                className="text-xs sm:text-sm font-bold text-cyan-200"
              >
                {isEn
                  ? '👤 Save Your Name (Optional)'
                  : '👤 আপনার নাম সেভ করুন (ঐচ্ছিক)'}
              </label>
              {isProfileCompleted ? (
                <span
                  id="guestSavedStatusBadge"
                  className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-semibold"
                >
                  {isEn ? '✓ Completed' : '✓ সম্পন্ন'}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <input
                id="guestNameInput"
                type="text"
                value={nameInput}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder={
                  isEn ? 'Enter your name...' : 'আপনার নাম লিখুন...'
                }
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={() => {
                  if (saveGuestName(nameInput)) setDraftName(null);
                }}
                className="btn-bubble shrink-0 px-4 py-2.5 rounded-xl bg-linear-to-r from-cyan-500 to-emerald-500 text-slate-950 font-extrabold text-xs sm:text-sm shadow-md"
              >
                {isEn ? 'Save' : 'সেভ করুন'}
              </button>
            </div>
          </div>

          {/* Dynamic Animated Guest Mode Entry Button */}
          <button
            type="button"
            onClick={() => continueAsGuest(nameInput)}
            className="w-full btn-bubble guest-cta-dynamic py-3.5 px-5 rounded-2xl border text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 group"
          >
            <span className="w-7 h-7 rounded-full bg-cyan-400/20 border border-cyan-300/45 flex items-center justify-center text-sm group-hover:scale-110 transition-transform">
              👤
            </span>
            <span className="nav-text-shimmer tracking-wide">
              {isEn ? 'Go to Main Dashboard' : 'মূল ড্যাশবোর্ডে প্রবেশ করুন'}
            </span>
            <span className="text-cyan-300 font-bold group-hover:translate-x-1 transition-transform">
              →
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
