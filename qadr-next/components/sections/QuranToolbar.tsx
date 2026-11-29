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

export function QuranReadingToolbar() {
  const {
    isEn,
    quranReaderPrefs,
    setQuranTheme,
    adjustQuranFontScale,
    toggleQuranFieldVisibility,
  } = useQadr();

  const scalePct = Math.round((quranReaderPrefs.fontScale || 1) * 100);

  return (
    <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-bold text-slate-300 mr-1">
          {isEn ? '🎨 Theme:' : '🎨 থিম:'}
        </span>
        <button
          type="button"
          onClick={() => setQuranTheme('emerald')}
          className={`btn-bubble px-2.5 py-1.5 rounded-xl text-xs font-extrabold border ${
            quranReaderPrefs.theme === 'emerald'
              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
              : 'bg-white/5 border-white/10 text-slate-300'
          }`}
        >
          Emerald Night
        </button>
        <button
          type="button"
          onClick={() => setQuranTheme('royal')}
          className={`btn-bubble px-2.5 py-1.5 rounded-xl text-xs font-extrabold border ${
            quranReaderPrefs.theme === 'royal'
              ? 'bg-amber-400 text-slate-950 border-amber-200'
              : 'bg-white/5 border-white/10 text-slate-300'
          }`}
        >
          Royal Gold
        </button>
        <button
          type="button"
          onClick={() => setQuranTheme('parchment')}
          className={`btn-bubble px-2.5 py-1.5 rounded-xl text-xs font-extrabold border ${
            quranReaderPrefs.theme === 'parchment'
              ? 'bg-[#f8f5ec] text-emerald-950 border-emerald-600'
              : 'bg-white/5 border-white/10 text-slate-300'
          }`}
        >
          Parchment Light
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => adjustQuranFontScale(-0.08)}
          className="btn-bubble px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-extrabold text-white"
        >
          A-
        </button>
        <span className="text-xs font-bold text-slate-300 px-1">
          {isEn ? `${scalePct}%` : `${toBanglaDigits(scalePct)}%`}
        </span>
        <button
          type="button"
          onClick={() => adjustQuranFontScale(0.08)}
          className="btn-bubble px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-extrabold text-white"
        >
          A+
        </button>
        <button
          type="button"
          onClick={() => toggleQuranFieldVisibility('showBnPron')}
          className={`btn-bubble px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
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
          className={`btn-bubble px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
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
          className={`btn-bubble px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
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
    <div className="rounded-2xl bg-black/45 border border-emerald-400/35 overflow-hidden">
      <button
        type="button"
        onClick={() => {
          setQuranSavedDrawerOpen(!quranSavedDrawerOpen);
          SoundEngine.playTap();
        }}
        className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition"
      >
        <div className="flex items-center gap-2.5">
          <span className="text-base">🔖</span>
          <span className="text-xs sm:text-sm font-extrabold text-white">
            {isEn
              ? 'Saved Bookmarks & Notes'
              : 'সংরক্ষিত বুকমার্ক ও নোট'}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            {isEn
              ? `Bookmarks: ${quranBookmarks.length} • Notes: ${notesList.length}`
              : `বুকমার্ক: ${toBanglaDigits(quranBookmarks.length)} • নোট: ${toBanglaDigits(notesList.length)}`}
          </span>
        </div>
        <span className="text-xs font-bold text-amber-300">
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
            <p className="text-xs sm:text-sm font-semibold text-slate-400 text-center py-2">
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
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                {isEn
                  ? `🔖 Bookmarks & Last Read (${quranBookmarks.length})`
                  : `🔖 বুকমার্ক ও সর্বশেষ পঠিত (${toBanglaDigits(quranBookmarks.length)})`}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quranBookmarks.map((b) => (
                  <div
                    key={b.refKey}
                    className="p-3 rounded-xl bg-white/[0.04] border border-emerald-400/30 flex items-center justify-between gap-2"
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
                      <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                        {b.surahNameBn} •{' '}
                        {isEn
                          ? `Ayah ${b.ayah}`
                          : `আয়াত ${toBanglaDigits(b.ayah)}`}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-300 mt-0.5">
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
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-400/35 text-rose-300 text-xs font-extrabold"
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
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                {isEn
                  ? `📝 Saved Personal Notes (${notesList.length})`
                  : `📝 সংরক্ষিত ব্যক্তিগত নোট (${toBanglaDigits(notesList.length)})`}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {notesList.map((n) => (
                  <div
                    key={n.refKey}
                    className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/35 flex items-start justify-between gap-2"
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
                      <p className="text-xs font-extrabold text-amber-200">
                        {n.surahNameBn} •{' '}
                        {isEn
                          ? `Ayah ${n.ayah} (Para ${n.para || 1})`
                          : `আয়াত ${toBanglaDigits(n.ayah)} (পারা ${toBanglaDigits(n.para || 1)})`}
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-white mt-1 break-words">
                        “{n.text}”
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAyahPersonalNote(n.refKey)}
                      title={isEn ? 'Delete Note' : 'নোট মুছুন'}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-400/35 text-rose-300 text-xs font-extrabold shrink-0"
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
        <div className="flex flex-wrap items-center gap-2">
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
            className={`btn-bubble px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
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
            className={`btn-bubble px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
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
          className={`inline-block text-base px-2 py-0.5 rounded-full font-sans ${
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
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
              {isEn
                ? '🔖 Bookmarked • Last Read Here'
                : '🔖 বুকমার্ক সংরক্ষিত • এখানে শেষ করেছেন'}
            </span>
          ) : null}
          {existingNote ? (
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/20 border border-amber-400/50 text-amber-200">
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
          <div className="flex items-center gap-2 shrink-0">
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
              className="btn-bubble px-3 py-1.5 rounded-lg bg-rose-500/25 border border-rose-400/50 text-rose-200 text-xs font-extrabold"
            >
              {isEn ? '🗑️ Delete' : '🗑️ মুছুন'}
            </button>
          </div>
        </div>
      ) : null}

      {editorOpen ? (
        <div className="p-3.5 rounded-xl bg-black/35 border border-emerald-400/45 space-y-2.5">
          <label
            htmlFor={`qr-note-input-${sourceType}-${surahNum}-${ayahNum}`}
            className="block text-xs font-extrabold text-emerald-300"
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
              className="px-3.5 py-1.5 rounded-xl bg-white/10 text-slate-200 text-xs font-bold"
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
                className="px-3.5 py-1.5 rounded-xl bg-rose-500/25 border border-rose-400/45 text-rose-200 text-xs font-extrabold"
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
              className="btn-bubble px-4 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 text-xs font-extrabold shadow-md"
            >
              {isEn ? '💾 Save Note' : '💾 নোট সেভ করুন'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
