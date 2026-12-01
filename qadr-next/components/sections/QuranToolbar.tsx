'use client';

import { useState } from 'react';
import { useQadr } from '@/lib/app-context';
import { SoundEngine } from '@/lib/sound-engine';
import {
  formatBanglaShortTime,
  makeAyahRefKey,
  toBanglaDigits,
  transliterateEnToBangla,
} from '@/lib/utils';

const QURAN_THEME_OPTIONS = [
  {
    id: 'emerald',
    name: 'Emerald Night',
    label: 'Emerald',
    dot: 'bg-emerald-400',
    active: 'bg-emerald-500 text-slate-950 border-emerald-300',
  },
  {
    id: 'royal',
    name: 'Royal Gold',
    label: 'Royal',
    dot: 'bg-amber-400',
    active: 'bg-amber-400 text-slate-950 border-amber-200',
  },
  {
    id: 'parchment',
    name: 'Parchment Light',
    label: 'Light',
    dot: 'bg-[#f8f5ec]',
    active: 'bg-[#f8f5ec] text-emerald-950 border-emerald-600',
  },
] as const;

export function QuranThemeSwitcher({
  layout = 'row',
}: {
  layout?: 'row' | 'stacked';
}) {
  const { isEn, quranReaderPrefs, setQuranTheme } = useQadr();
  const isStacked = layout === 'stacked';

  return (
    <div
      role="group"
      aria-label={isEn ? 'Quran reading theme' : 'কুরআন পাঠের থিম'}
      className={
        isStacked
          ? 'qr-theme-switcher flex min-w-0 flex-col gap-2 rounded-2xl border border-white/10 bg-black/75 p-3 shadow-xl backdrop-blur'
          : 'qr-theme-switcher flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'
      }
    >
      <span className="qr-theme-label shrink-0 text-xs font-bold text-slate-300">
        {isEn ? '🎨 Theme' : '🎨 থিম'}
      </span>
      <div
        className={`grid min-w-0 flex-1 grid-cols-3 gap-2 ${
          isStacked ? 'md:grid-cols-1' : ''
        }`}
      >
        {QURAN_THEME_OPTIONS.map((theme) => {
          const isActive = quranReaderPrefs.theme === theme.id;

          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => setQuranTheme(theme.id)}
              aria-pressed={isActive}
              data-theme={theme.id}
              aria-label={`${isEn ? 'Switch to' : 'থিম নির্বাচন করুন'} ${theme.name}`}
              title={theme.name}
              className={`qr-theme-option btn-bubble flex min-h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-2 text-xs font-extrabold transition-colors duration-200 ${
                isActive
                  ? theme.active
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${theme.dot}`}
              />
              <span className={isStacked ? '' : 'truncate'}>
                {isStacked ? theme.name : theme.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function QuranReadingToolbar() {
  const {
    isEn,
    quranReaderPrefs,
    adjustQuranFontScale,
    toggleQuranFieldVisibility,
  } = useQadr();

  const scalePct = Math.round((quranReaderPrefs.fontScale || 1) * 100);

  return (
    <div className="qr-reading-toolbar flex flex-col gap-3 rounded-2xl border border-white/10 bg-black/40 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <QuranThemeSwitcher />

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => adjustQuranFontScale(-0.08)}
          className="qr-font-step-button btn-bubble min-h-11 min-w-11 rounded-xl bg-white/10 border border-white/15 text-xs font-extrabold text-white"
        >
          A-
        </button>
        <span className="qr-font-scale-label text-xs font-bold text-slate-300 px-1">
          {isEn ? `${scalePct}%` : `${toBanglaDigits(scalePct)}%`}
        </span>
        <button
          type="button"
          onClick={() => adjustQuranFontScale(0.08)}
          className="qr-font-step-button btn-bubble min-h-11 min-w-11 rounded-xl bg-white/10 border border-white/15 text-xs font-extrabold text-white"
        >
          A+
        </button>
        <button
          type="button"
          onClick={() => toggleQuranFieldVisibility('showBnPron')}
          aria-pressed={quranReaderPrefs.showBnPron}
          className={`qr-display-toggle btn-bubble min-h-11 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold ${
            quranReaderPrefs.showBnPron
              ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
              : 'bg-white/5 border-white/10 text-slate-400'
          }`}
        >
          {isEn ? 'Bangla Pron.' : 'বাংলা উচ্চারণ'}
        </button>
        <button
          type="button"
          onClick={() => toggleQuranFieldVisibility('showEnPron')}
          aria-pressed={quranReaderPrefs.showEnPron}
          className={`qr-display-toggle btn-bubble min-h-11 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold ${
            quranReaderPrefs.showEnPron
              ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
              : 'bg-white/5 border-white/10 text-slate-400'
          }`}
        >
          {isEn ? 'Transliteration' : 'English'}
        </button>
        <button
          type="button"
          onClick={() => toggleQuranFieldVisibility('showMeaning')}
          aria-pressed={quranReaderPrefs.showMeaning}
          className={`qr-display-toggle btn-bubble min-h-11 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold ${
            quranReaderPrefs.showMeaning
              ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
              : 'bg-white/5 border-white/10 text-slate-400'
          }`}
        >
          {isEn ? 'Meaning (EN)' : 'অর্থ'}
        </button>
      </div>
    </div>
  );
}

export function QuranSavedDrawer() {
  const {
    isEn,
    quranBookmarks,
    quranNotes,
    quranSavedDrawerOpen,
    setQuranSavedDrawerOpen,
    jumpToSavedQuranAyah,
    toggleAyahBookmark,
    deleteAyahPersonalNote,
  } = useQadr();

  const notesList = Object.values(quranNotes).sort(
    (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
  );
  const totalSaved = quranBookmarks.length + notesList.length;

  return (
    <div className="qr-saved-drawer rounded-2xl bg-black/45 border border-emerald-400/35 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          setQuranSavedDrawerOpen(!quranSavedDrawerOpen);
          SoundEngine.playTap();
        }}
        className="qr-saved-toggle w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-white/3 transition"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className="text-base">🔖</span>
          <span className="qr-saved-title text-xs sm:text-sm font-extrabold text-white">
            {isEn
              ? 'Saved Bookmarks & Notes'
              : 'সংরক্ষিত বুকমার্ক ও নোট'}
          </span>
          <span className="qr-saved-count px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            {isEn
              ? `Bookmarks: ${quranBookmarks.length} • Notes: ${notesList.length}`
              : `বুকমার্ক: ${toBanglaDigits(quranBookmarks.length)} • নোট: ${toBanglaDigits(notesList.length)}`}
          </span>
        </div>
        <span className="qr-saved-action text-xs font-bold text-amber-300">
          {quranSavedDrawerOpen
            ? isEn
              ? '▲ Hide'
              : '▲ লুকান'
            : isEn
              ? '▼ View List'
              : '▼ তালিকা দেখুন'}
        </span>
      </button>

      {quranSavedDrawerOpen ? (
        <div className="p-4 border-t border-white/10 space-y-4">
          {totalSaved === 0 ? (
            <p className="qr-saved-empty text-xs sm:text-sm font-semibold text-slate-400 text-center py-2">
              {isEn ? (
                <>
                  No bookmarks or notes saved yet. Tap{' '}
                  <strong>🔖 Last Read</strong> or <strong>📝 Add Note</strong>{' '}
                  on any Ayah card.
                </>
              ) : (
                <>
                  এখনো কোনো বুকমার্ক বা নোট সংরক্ষণ করা হয়নি। যেকোনো আয়াতের
                  কার্ডে <strong>🔖 এখানে শেষ করেছি</strong> অথবা{' '}
                  <strong>📝 নোট যোগ করুন</strong> চাপুন।
                </>
              )}
            </p>
          ) : null}

          {quranBookmarks.length > 0 ? (
            <div className="space-y-2">
              <h4 className="qr-saved-group-title text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                {isEn
                  ? `🔖 Bookmarks & Last Read (${quranBookmarks.length})`
                  : `🔖 বুকমার্ক ও সর্বশেষ পঠিত (${toBanglaDigits(quranBookmarks.length)})`}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quranBookmarks.map((b) => (
                  <div
                    key={b.refKey}
                    className="qr-saved-item p-3 rounded-xl bg-white/4 border border-emerald-400/30 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        jumpToSavedQuranAyah(
                          b.sourceType || 'para',
                          b.para || 1,
                          b.surah || 1,
                          b.ayah || 1
                        )
                      }
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="qr-saved-item-title text-xs sm:text-sm font-extrabold text-white truncate">
                        {b.surahNameBn} •{' '}
                        {isEn
                          ? `Ayah ${b.ayah}`
                          : `আয়াত ${toBanglaDigits(b.ayah)}`}
                      </p>
                      <p className="qr-saved-item-meta text-[11px] font-bold text-emerald-300 mt-0.5">
                        {isEn
                          ? `Para ${b.para || 1} • Jump →`
                          : `পারা ${toBanglaDigits(b.para || 1)} ${b.timestamp ? `• ${formatBanglaShortTime(b.timestamp)}` : ''} • ক্লিক করে যান →`}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        toggleAyahBookmark(
                          b.sourceType || 'para',
                          b.para || 1,
                          b.surah || 1,
                          b.ayah || 1,
                          b.surahNameBn
                        )
                      }
                      title={isEn ? 'Remove Bookmark' : 'বুকমার্ক মুছুন'}
                      className="qr-danger-action px-2.5 py-1.5 rounded-lg text-xs font-extrabold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {notesList.length > 0 ? (
            <div className="space-y-2">
              <h4 className="qr-saved-group-title qr-saved-notes-title text-xs font-extrabold uppercase tracking-wider text-amber-300">
                {isEn
                  ? `📝 Saved Personal Notes (${notesList.length})`
                  : `📝 সংরক্ষিত ব্যক্তিগত নোট (${toBanglaDigits(notesList.length)})`}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {notesList.map((n) => (
                  <div
                    key={n.refKey}
                    className="qr-saved-item qr-saved-note-item p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 flex items-start justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        jumpToSavedQuranAyah(
                          n.sourceType || 'para',
                          n.para || 1,
                          n.surah || 1,
                          n.ayah || 1
                        )
                      }
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="qr-saved-item-title qr-saved-note-title text-xs font-extrabold text-amber-200">
                        {n.surahNameBn} •{' '}
                        {isEn
                          ? `Ayah ${n.ayah} (Para ${n.para || 1})`
                          : `আয়াত ${toBanglaDigits(n.ayah)} (পারা ${toBanglaDigits(n.para || 1)})`}
                      </p>
                      <p className="qr-saved-item-text text-xs sm:text-sm font-bold text-white mt-1 break-words">
                        “{n.text}”
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAyahPersonalNote(n.refKey)}
                      title={isEn ? 'Delete Note' : 'নোট মুছুন'}
                      className="qr-danger-action px-2.5 py-1.5 rounded-lg text-xs font-extrabold shrink-0"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

interface AyahCardProps {
  id: string;
  sourceType: 'para' | 'surah';
  paraNum: number;
  surahNum: number;
  ayahNum: number;
  surahLabel: string;
  badgeText: string;
  arabic: string;
  transliteration: string;
  banglaMeaning: string;
  englishMeaning: string;
  animationDelayMs: number;
  isLastReadHighlight?: boolean;
  surahDivider?: React.ReactNode;
  badgeAccentTone?: 'emerald' | 'amber';
}

export function AyahCard({
  id,
  sourceType,
  paraNum,
  surahNum,
  ayahNum,
  surahLabel,
  badgeText,
  arabic,
  transliteration,
  banglaMeaning,
  englishMeaning,
  animationDelayMs,
  isLastReadHighlight = false,
  surahDivider,
  badgeAccentTone = 'emerald',
}: AyahCardProps) {
  const {
    isEn,
    quranReaderPrefs,
    quranBookmarks,
    quranNotes,
    toggleAyahBookmark,
    saveAyahPersonalNote,
    deleteAyahPersonalNote,
  } = useQadr();

  const refKey = makeAyahRefKey(surahNum, ayahNum);
  const bookmarked = quranBookmarks.some((b) => b.refKey === refKey);
  const existingNote = quranNotes[refKey];
  const [editorOpen, setEditorOpen] = useState(false);
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const noteText = draftNote ?? (existingNote?.text || '');

  const bnPhonetic = transliterateEnToBangla(transliteration);
  const meaningText = isEn ? englishMeaning || banglaMeaning : banglaMeaning;

  return (
    <div
      id={id}
      style={{ animationDelay: `${animationDelayMs}ms` }}
      className={`qr-ayah-card p-5 space-y-3 ${
        bookmarked ? 'qr-bookmark-active-card' : ''
      } ${
        isLastReadHighlight
          ? 'qr-last-read-highlight ring-2 ring-amber-400/70'
          : ''
      }`}
    >
      {surahDivider}

      <div className="qr-ayah-header flex flex-wrap items-center justify-between gap-2 pb-2">
        <span className="qr-ayah-badge px-3 py-1 rounded-full text-xs font-extrabold">
          {badgeText}
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              toggleAyahBookmark(
                sourceType,
                paraNum,
                surahNum,
                ayahNum,
                surahLabel
              )
            }
            aria-pressed={bookmarked}
            className={`qr-bookmark-action btn-bubble px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
              bookmarked
                ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-md'
                : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40 text-emerald-300'
            }`}
          >
            {bookmarked
              ? isEn
                ? '🔖 Bookmarked'
                : '🔖 বুকমার্ক করা আছে'
              : isEn
                ? '🔖 Last Read Here'
                : '🔖 এখানে শেষ করেছি'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditorOpen((prev) => !prev);
              SoundEngine.playTap();
            }}
            aria-pressed={editorOpen || Boolean(existingNote)}
            className={`qr-note-action btn-bubble px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
              existingNote || editorOpen
                ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-md'
                : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40 text-amber-200'
            }`}
          >
            {existingNote
              ? isEn
                ? '📝 View / Edit Note'
                : '📝 নোট দেখুন / এডিট'
              : isEn
                ? '📝 Add Note'
                : '📝 নোট যোগ করুন'}
          </button>
        </div>
      </div>

      <p className="font-arabic qr-arabic-text text-right" dir="rtl" lang="ar">
        {arabic}{' '}
        <span
          className={`qr-ayah-number inline-block text-base px-2 py-0.5 rounded-full font-sans ${
            badgeAccentTone === 'amber'
              ? 'bg-amber-500/20 text-amber-400'
              : 'bg-emerald-500/20 text-emerald-300'
          }`}
        >
          ﴿{isEn ? ayahNum : toBanglaDigits(ayahNum)}﴾
        </span>
      </p>

      {quranReaderPrefs.showBnPron ? (
        <p className="qr-row-bn-pron qr-bn-pron">
          <span className="qr-bn-pron-label">
            {isEn ? 'Pronunciation (Bangla):' : 'উচ্চারণ (বাংলা):'}
          </span>{' '}
          {bnPhonetic}
        </p>
      ) : null}

      {quranReaderPrefs.showEnPron ? (
        <p className="qr-row-en-pron qr-en-pron">
          <span className="qr-en-pron-label">
            {isEn ? 'Transliteration:' : 'উচ্চারণ (English):'}
          </span>{' '}
          {transliteration}
        </p>
      ) : null}

      {quranReaderPrefs.showMeaning ? (
        <p className="qr-row-meaning qr-meaning">
          <span className="qr-meaning-label">
            {isEn ? 'Translation (English):' : 'অর্থ (বাংলা):'}
          </span>{' '}
          {meaningText}
        </p>
      ) : null}

      {bookmarked || existingNote ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {bookmarked ? (
            <span className="qr-ayah-status-badge qr-ayah-bookmark-badge px-3 py-1 rounded-full text-xs font-extrabold">
              {isEn
                ? '🔖 Bookmarked • Last Read Here'
                : '🔖 বুকমার্ক সংরক্ষিত • এখানে শেষ করেছেন'}
            </span>
          ) : null}
          {existingNote ? (
            <span className="qr-ayah-status-badge qr-ayah-note-badge px-3 py-1 rounded-full text-xs font-extrabold">
              {isEn
                ? '📝 Personal Note Saved'
                : '📝 ব্যক্তিগত নোট সংরক্ষিত'}
            </span>
          ) : null}
        </div>
      ) : null}

      {existingNote && !editorOpen ? (
        <div className="qr-note-box p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <span className="text-[11px] uppercase tracking-wider opacity-85 block">
              {isEn ? '📝 Your Note:' : '📝 আপনার নোট:'}
            </span>
            <p className="text-xs sm:text-sm font-bold leading-relaxed">
              {existingNote.text}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditorOpen(true);
                SoundEngine.playTap();
              }}
              className="btn-bubble px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold"
            >
              {isEn ? '✏️ Edit' : '✏️ এডিট'}
            </button>
            <button
              type="button"
              onClick={() => {
                deleteAyahPersonalNote(refKey);
                setEditorOpen(false);
              }}
              className="qr-danger-action btn-bubble px-3 py-1.5 rounded-lg text-xs font-extrabold"
            >
              {isEn ? '🗑️ Delete' : '🗑️ মুছুন'}
            </button>
          </div>
        </div>
      ) : null}

      {editorOpen ? (
        <div className="qr-note-edit-panel p-3.5 rounded-xl bg-black/35 border border-emerald-400/45 space-y-2.5">
          <label
            htmlFor={`qr-note-input-${sourceType}-${surahNum}-${ayahNum}`}
            className="qr-note-edit-label block text-xs font-extrabold text-emerald-300"
          >
            {isEn
              ? '📝 Write your note for this Ayah (e.g., Ruku ended / Resume from here):'
              : '📝 এই আয়াত সম্পর্কে আপনার নোট লিখুন (যেমন: রুকু শেষ / এখান থেকে শুরু করব):'}
          </label>
          <textarea
            id={`qr-note-input-${sourceType}-${surahNum}-${ayahNum}`}
            rows={2}
            value={noteText}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder={isEn ? 'Write your note...' : 'আপনার নোট লিখুন...'}
            className="qr-note-input w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditorOpen(false);
                setDraftNote(null);
                SoundEngine.playTap();
              }}
              className="qr-note-cancel px-3.5 py-1.5 rounded-xl bg-white/10 text-slate-200 text-xs font-bold"
            >
              {isEn ? 'Cancel' : 'বাতিল'}
            </button>
            {existingNote ? (
              <button
                type="button"
                onClick={() => {
                  deleteAyahPersonalNote(refKey);
                  setDraftNote(null);
                  setEditorOpen(false);
                }}
                className="qr-danger-action px-3.5 py-1.5 rounded-xl text-xs font-extrabold"
              >
                {isEn ? '🗑️ Delete Note' : '🗑️ নোট মুছুন'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                saveAyahPersonalNote(
                  sourceType,
                  paraNum,
                  surahNum,
                  ayahNum,
                  surahLabel,
                  noteText
                );
                setDraftNote(null);
                setEditorOpen(false);
              }}
              className="qr-note-save btn-bubble px-4 py-1.5 rounded-xl bg-linear-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-extrabold shadow-md"
            >
              {isEn ? '💾 Save Note' : '💾 নোট সেভ করুন'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
