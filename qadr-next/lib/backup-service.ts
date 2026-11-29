import type {
  AppState,
  QuranBookmark,
  QuranLastRead,
  QuranNote,
  QuranReaderPrefs,
  UiLanguage,
  WaqtLocationSettings,
} from './types';

export interface QadrBackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  guestName?: string;
  appUiLanguage?: UiLanguage;
  waqtLocationSettings?: Partial<WaqtLocationSettings>;
  appState: Partial<AppState>;
  quranReaderPrefs?: Partial<QuranReaderPrefs>;
  quranBookmarks?: QuranBookmark[];
  quranNotes?: Record<string, QuranNote>;
  quranLastRead?: QuranLastRead | null;
}

export function buildQadrBackupPayload(params: {
  guestName: string;
  appUiLanguage: UiLanguage;
  waqtLocationSettings: WaqtLocationSettings;
  appState: AppState;
  quranReaderPrefs: QuranReaderPrefs;
  quranBookmarks: QuranBookmark[];
  quranNotes: Record<string, QuranNote>;
  quranLastRead: QuranLastRead | null;
}): QadrBackupPayload {
  return {
    app: 'Qadr (ক্বদর)',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...params,
  };
}

export function parseQadrBackupJson(rawText: string): QadrBackupPayload {
  const parsed = JSON.parse(rawText) as Partial<QadrBackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !parsed.appState) {
    throw new Error('Invalid backup format');
  }
  return parsed as QadrBackupPayload;
}
