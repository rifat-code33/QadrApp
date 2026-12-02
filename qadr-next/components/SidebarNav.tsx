'use client';

import Image from 'next/image';
import { useState } from 'react';
import { SECTIONS_META } from '@/lib/constants';
import { useQadr } from '@/lib/app-context';
import { toBanglaDigits } from '@/lib/utils';

function AppLogo({ className, size }: { className: string; size: number }) {
  const [fallbackState, setFallbackState] = useState<
    'logo' | 'fallback-image' | 'letter'
  >('logo');

  if (fallbackState === 'letter') {
    return (
      <div
        aria-label="Qadr (ক্বদর) App Logo"
        className={`${className} flex items-center justify-center bg-emerald-900 text-emerald-100 font-arabic font-bold`}
      >
        ق
      </div>
    );
  }

  return (
    <Image
      src={
        fallbackState === 'logo'
          ? '/images/app-logo.jpg'
          : '/images/salah-image-fallback.svg'
      }
      width={size}
      height={size}
      alt="Qadr (ক্বদর) App Logo"
      unoptimized
      onError={() =>
        setFallbackState((current) =>
          current === 'logo' ? 'fallback-image' : 'letter'
        )
      }
      className={className}
    />
  );
}

export function DesktopSidebar() {
  const {
    appState,
    isEn,
    guestName,
    soundEnabled,
    switchSection,
    setAppUiLanguage,
    toggleGlobalSound,
  } = useQadr();

  const u = appState.user || { name: 'গেস্ট ইউজার', isGuest: true };
  const defaultGuestLabel = isEn ? 'Guest User' : 'গেস্ট ইউজার';
  const effectiveGuestName =
    guestName ||
    (u.name && u.name !== 'গেস্ট ইউজার' && u.name !== 'Guest User'
      ? u.name
      : defaultGuestLabel);
  const displayName = u.isGuest
    ? effectiveGuestName
    : u.name || defaultGuestLabel;
  const initial = displayName.trim().charAt(0).toUpperCase() || 'G';

  const pendingQadaCount = Array.isArray(appState.qadaList)
    ? appState.qadaList.length
    : 0;
  const badgeCountText = isEn
    ? String(pendingQadaCount)
    : toBanglaDigits(pendingQadaCount);

  return (
    <aside className="theme-surface hidden lg:flex lg:flex-col lg:w-72 shrink-0 p-5 border-r border-white/10 bg-black/30 backdrop-blur-xl sticky top-0 h-screen">
      {/* Brand Header */}
      <div className="flex items-center gap-3 pb-5 border-b border-white/10">
        <AppLogo
          size={44}
          className="h-11 w-11 rounded-2xl border border-white/15 object-cover"
        />
        <div>
          <h1 className="font-arabic text-2xl font-bold tracking-wide leading-none dynamic-title-glow">
            Qadr (ক্বদর)
          </h1>
          <p className="text-xs text-slate-400 mt-1">Qadr • Salah &amp; Qada</p>
        </div>
      </div>

      {/* User Profile Mini Badge */}
      <div
        id="sidebarUserBadge"
        className="mt-4 p-3 rounded-2xl bg-white/3 border border-white/10 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div
            id="userAvatarInitial"
            className="w-9 h-9 rounded-full accent-bg text-slate-950 font-bold flex items-center justify-center shrink-0"
          >
            {u.isGuest ? (guestName ? initial : 'G') : initial}
          </div>
          <div className="truncate">
            <p
              id="sidebarUserName"
              className="text-sm font-semibold text-white truncate"
            >
              {displayName}
            </p>
            <p
              id="sidebarUserMeta"
              className="text-[11px] text-amber-300/90 truncate"
            >
              {u.isGuest
                ? guestName
                  ? isEn
                    ? 'Guest Mode • Name Saved'
                    : 'গেস্ট মোড • নাম সংরক্ষিত'
                  : isEn
                    ? 'Guest Mode • Sign In'
                    : 'গেস্ট মোড • লোকাল স্টোরেজ'
                : u.contact ||
                  (isEn ? 'Verified Account' : 'ভেরিফাইড অ্যাকাউন্ট')}
            </p>
          </div>
        </div>
        <button
          id="sidebarAuthBtn"
          type="button"
          onClick={() => switchSection('auth')}
          title={isEn ? 'Profile Name' : 'প্রোফাইল নাম'}
          className="btn-bubble shrink-0 text-xs px-3 py-1.5 rounded-xl bg-linear-to-r from-emerald-500/25 to-amber-500/25 hover:from-emerald-500/35 hover:to-amber-500/35 border border-emerald-400/50 text-white font-bold transition"
        >
          {u.isGuest
            ? guestName
              ? isEn
                ? 'Name / Profile'
                : 'নাম সেভ'
              : isEn
                ? 'Save Name'
                : 'নাম সেভ'
            : isEn
              ? 'Profile'
              : 'প্রোফাইল'}
        </button>
      </div>

      {/* App-Wide Language Switcher (বাংলা / English) */}
      <div className="mt-3 p-2.5 rounded-2xl bg-white/3 border border-white/10 flex items-center justify-between gap-2">
        <span
          id="sidebarLangLabel"
          className="text-xs font-semibold text-slate-300 pl-1"
        >
          🌐 ভাষা / Language
        </span>
        <div className="inline-flex p-1 rounded-xl bg-black/50 border border-white/15">
          <button
            type="button"
            id="deskLangBnBtn"
            onClick={() => setAppUiLanguage('bn')}
            className={
              !isEn
                ? 'btn-bubble px-2.5 py-1 rounded-lg text-xs font-extrabold accent-bg text-slate-950 transition'
                : 'btn-bubble px-2.5 py-1 rounded-lg text-xs font-bold text-slate-300 hover:text-white transition'
            }
          >
            বাংলা
          </button>
          <button
            type="button"
            id="deskLangEnBtn"
            onClick={() => setAppUiLanguage('en')}
            className={
              isEn
                ? 'btn-bubble px-2.5 py-1 rounded-lg text-xs font-extrabold accent-bg text-slate-950 transition'
                : 'btn-bubble px-2.5 py-1 rounded-lg text-xs font-bold text-slate-300 hover:text-white transition'
            }
          >
            English
          </button>
        </div>
      </div>

      {/* 12 Sections Nav List */}
      <nav
        id="desktopNav"
        className="mt-4 flex-1 overflow-y-auto space-y-1.5 pr-1 no-scrollbar"
      >
        {SECTIONS_META.map((sec) => {
          const isActive = appState.activeSection === sec.id;
          const secTitle = isEn ? sec.labelEn || sec.label : sec.label;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => switchSection(sec.id)}
              className={`nav-pill-item w-full px-3.5 py-2.5 rounded-xl border text-left text-sm flex items-center gap-2.5 ${
                isActive
                  ? 'nav-pill-active accent-bg text-slate-950 border-white/40'
                  : 'bg-white/2 border-white/10 text-slate-300 hover:bg-white/6'
              }`}
            >
              <span className="nav-icon-bounce text-base">{sec.icon}</span>
              <span
                className={
                  isActive ? 'text-slate-950 font-extrabold' : 'nav-text-shimmer'
                }
              >
                {secTitle}
              </span>
              {sec.id === 'qada' && pendingQadaCount > 0 ? (
                <span
                  className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    isActive
                      ? 'bg-slate-950 text-white'
                      : 'bg-purple-500/30 text-purple-200'
                  }`}
                >
                  {badgeCountText}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* Footer Sound Toggle */}
      <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
        <span id="sidebarSoundText">
          {isEn ? 'Sound & Haptics' : 'সাউন্ড ও ভাইব্রেশন'}
        </span>
        <button
          id="globalSoundBtn"
          type="button"
          onClick={toggleGlobalSound}
          className={
            soundEnabled
              ? 'btn-bubble sound-active px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-semibold flex items-center gap-2 shadow-[0_0_15px_rgba(16,185,129,0.2)] transition'
              : 'btn-bubble sound-muted px-3.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-300 font-semibold flex items-center gap-2 transition'
          }
        >
          <span id="globalSoundIcon" className="text-sm">
            {soundEnabled ? '🔊' : '🔇'}
          </span>
          <span
            className="inline-flex items-end gap-0.5 h-3.5"
            aria-hidden="true"
          >
            <span className="eq-bar" />
            <span className="eq-bar" />
            <span className="eq-bar" />
          </span>
          <span id="globalSoundLabel">
            {soundEnabled ? (isEn ? 'On' : 'চালু') : isEn ? 'Muted' : 'মিউট'}
          </span>
        </button>
      </div>
    </aside>
  );
}

export function MobileHeader() {
  const {
    appState,
    isEn,
    guestName,
    soundEnabled,
    switchSection,
    setAppUiLanguage,
    toggleGlobalSound,
  } = useQadr();

  const u = appState.user || { name: 'গেস্ট ইউজার', isGuest: true };
  const pendingQadaCount = Array.isArray(appState.qadaList)
    ? appState.qadaList.length
    : 0;
  const badgeCountText = isEn
    ? String(pendingQadaCount)
    : toBanglaDigits(pendingQadaCount);

  return (
    <header className="theme-surface lg:hidden sticky top-0 z-40 bg-cosmic/85 backdrop-blur-xl border-b border-white/10">
      <div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4 max-[400px]:flex-wrap">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 max-[400px]:basis-full">
          <AppLogo
            size={36}
            className="h-9 w-9 shrink-0 rounded-xl border border-white/15 object-cover"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <span className="font-arabic block truncate text-xl font-bold leading-tight dynamic-title-glow">
              Qadr (ক্বদর)
            </span>
            <span
              id="mobileUserSubtitle"
              className="block max-w-full break-words text-xs leading-relaxed text-slate-300"
            >
              {u.isGuest
                ? guestName
                  ? isEn
                    ? `Welcome, ${guestName} (Guest)`
                    : `স্বাগতম, ${guestName} (গেস্ট)`
                  : 'Qadr (ক্বদর)'
                : isEn
                  ? `Welcome, ${u.name}`
                  : `স্বাগতম, ${u.name}`}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2 max-[400px]:ml-auto">
          {/* Mobile Language Switcher */}
          <div className="inline-flex shrink-0 rounded-full border border-white/15 bg-white/6 p-0.5">
            <button
              type="button"
              id="mobLangBnBtn"
              onClick={() => setAppUiLanguage('bn')}
              className={
                !isEn
                  ? 'btn-bubble min-h-10 min-w-8 rounded-full px-2 py-1 text-[11px] font-extrabold accent-bg text-slate-950 transition'
                  : 'btn-bubble min-h-10 min-w-8 rounded-full px-2 py-1 text-[11px] font-bold text-slate-300 transition'
              }
            >
              বাং
            </button>
            <button
              type="button"
              id="mobLangEnBtn"
              onClick={() => setAppUiLanguage('en')}
              className={
                isEn
                  ? 'btn-bubble min-h-10 min-w-8 rounded-full px-2 py-1 text-[11px] font-extrabold accent-bg text-slate-950 transition'
                  : 'btn-bubble min-h-10 min-w-8 rounded-full px-2 py-1 text-[11px] font-bold text-slate-300 transition'
              }
            >
              EN
            </button>
          </div>

          {/* Dynamic Animated Sound Button */}
          <button
            id="mobileSoundBtn"
            type="button"
            onClick={toggleGlobalSound}
            aria-label="সাউন্ড চালু বা বন্ধ করুন"
            className={
              soundEnabled
                ? 'btn-bubble sound-active relative flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-2 text-emerald-300 transition-all duration-200'
                : 'btn-bubble sound-muted relative flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-rose-400/45 bg-rose-500/15 px-2.5 py-2 text-rose-300 transition-all duration-200'
            }
          >
            <span id="mobileSoundIcon" className="text-sm leading-none">
              {soundEnabled ? '🔊' : '🔇'}
            </span>
            <span
              className="inline-flex items-end gap-0.5 h-3.5"
              aria-hidden="true"
            >
              <span className="eq-bar" />
              <span className="eq-bar" />
              <span className="eq-bar" />
            </span>
          </button>

          {/* Dynamic Guest Mode Profile Pill Button */}
          <button
            id="mobileHeaderAuthBtn"
            type="button"
            onClick={() => switchSection('auth')}
            className="btn-bubble guest-pill-animate flex min-h-10 max-w-28 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-2 text-xs font-extrabold text-white transition-all duration-200 sm:max-w-none sm:px-3.5"
          >
            <span id="mobileHeaderAuthIcon" className="text-sm leading-none">
              {u.isGuest ? (guestName ? '👤' : '✨') : '✓'}
            </span>
            <span
              id="mobileHeaderAuthText"
              className="nav-text-shimmer max-w-20 truncate tracking-wide sm:max-w-none"
            >
              {u.isGuest
                ? guestName
                  ? isEn
                    ? `${guestName} • Guest`
                    : `${guestName} • গেস্ট`
                  : isEn
                    ? 'Guest Mode'
                    : 'গেস্ট মোড'
                : u.name}
            </span>
          </button>
        </div>
      </div>

      {/* Scrollable 12-Section Pill Bar */}
      <nav
        id="mobileNav"
        className="flex min-w-0 items-center gap-2 overflow-x-auto overscroll-x-contain px-3.5 pb-3 no-scrollbar touch-pan-x sm:px-4"
      >
        {SECTIONS_META.map((sec) => {
          const isActive = appState.activeSection === sec.id;
          const secTitle = isEn ? sec.labelEn || sec.label : sec.label;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => switchSection(sec.id)}
              className={`nav-pill-item min-h-11 shrink-0 whitespace-nowrap px-3.5 py-2 rounded-full border text-xs flex items-center gap-2 ${
                isActive
                  ? 'nav-pill-active accent-bg text-slate-950 border-white/40'
                  : 'bg-white/4 border-white/10 text-slate-300'
              }`}
            >
              <span className="nav-icon-bounce">{sec.icon}</span>
              <span className={isActive ? 'text-slate-950 font-extrabold' : ''}>
                {secTitle}
              </span>
              {sec.id === 'qada' && pendingQadaCount > 0 ? (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-black/30 text-white">
                  {badgeCountText}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
