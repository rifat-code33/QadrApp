export type SectionId =
  | 'dashboard'
  | 'qada'
  | 'learning'
  | 'quran'
  | 'surahs'
  | 'tasbih'
  | 'duas'
  | 'calendar'
  | 'fasting'
  | 'notifications'
  | 'settings'
  | 'auth';

export type UiLanguage = 'bn' | 'en';

export type WaqtId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerCalculationMethod =
  | 'karachi'
  | 'mwl'
  | 'isna'
  | 'egypt'
  | 'ummalqura';

export type WaqtStatus = 'pending' | 'ada' | 'qada' | 'auto-qada';

export type WaqtPhase = 'upcoming' | 'active' | 'past';

export interface WaqtItem {
  id: WaqtId;
  arabic: string;
  bangla: string;
  time: string;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  status: WaqtStatus;
  autoQadaLogged: boolean;
}

export interface QadaItem {
  id: string;
  waqtId?: WaqtId | string;
  dateKey?: string;
  date: string;
  day: string;
  arabic: string;
  bangla: string;
  isAutoQada?: boolean;
}

export interface UserProfile {
  name: string;
  age: string;
  contact: string;
  verified: boolean;
  isGuest: boolean;
}

export interface TasbihState {
  arabic: string;
  bangla: string;
  count: number;
  target: number;
  lifetime: number;
}

export interface AppState {
  activeSection: SectionId;
  lastTrackedDateKey: string;
  user: UserProfile;
  waqts: WaqtItem[];
  qadaList: QadaItem[];
  completedQadaList: QadaItem[];
  qadaClearedCount: number;
  tasbih: TasbihState;
  ramadanDays: number[];
  nofolDates: string[];
  notifPrefs: Record<WaqtId, boolean>;
}

export type QuranTheme = 'emerald' | 'royal' | 'parchment';

export interface QuranReaderPrefs {
  theme: QuranTheme;
  fontScale: number;
  showBnPron: boolean;
  showEnPron: boolean;
  showMeaning: boolean;
}

export interface QuranBookmark {
  refKey: string;
  sourceType: 'para' | 'surah';
  para: number;
  surah: number;
  ayah: number;
  surahNameBn: string;
  timestamp: number;
}

export interface QuranNote {
  refKey: string;
  sourceType: 'para' | 'surah';
  para: number;
  surah: number;
  ayah: number;
  surahNameBn: string;
  text: string;
  timestamp: number;
}

export interface QuranLastRead {
  para: number;
  surah?: number;
  ayah: number;
  surahNameBn?: string;
  updatedAt: number;
}

export interface ParaAyahItem {
  number: number;
  numberInSurah: number;
  surahNumber: number;
  surahArabic: string;
  surahEnglish: string;
  surahBangla: string;
  arabic: string;
  bangla: string;
  english: string;
  transliteration: string;
}

export interface ParaBundle {
  para: number;
  ayahs: ParaAyahItem[];
}

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  banglaName: string;
  numberOfAyahs: number;
  revelationType: 'মাক্কী' | 'মাদানী';
}

export interface SurahAyahItem {
  numberInSurah: number;
  juz: number;
  arabic: string;
  bangla: string;
  english: string;
  transliteration: string;
}

export interface SurahBundle {
  number: number;
  arabicName: string;
  englishName: string;
  banglaName: string;
  revelationType: 'মাক্কী' | 'মাদানী';
  numberOfAyahs: number;
  ayahs: SurahAyahItem[];
}

export interface WaqtLocationSettings {
  mode: 'gps' | 'city';
  cityKey: string;
  lat: number;
  lon: number;
  customLabelBn: string;
  customLabelEn: string;
  madhab: 'hanafi' | 'shafii';
  timeZone?: string;
  calculationMethod?: PrayerCalculationMethod;
}

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
}

export interface ModalActionButton {
  label: string;
  className: string;
  onClick: (dateVal?: string, dayVal?: string) => void;
}

export interface CorrectionModalConfig {
  badge: string;
  title: string;
  body: string;
  showEditFields?: boolean;
  dateVal?: string;
  dayVal?: string;
  buttons: ModalActionButton[];
}

export type SoundPreset = 'chime' | 'bell' | 'soft';

export type DuaCategory = 'all' | 'salah' | 'morning' | 'forgiveness';

export interface DuaItem {
  cat: Exclude<DuaCategory, 'all'>;
  title: string;
  titleEn: string;
  arabic: string;
  pronunciation: string;
  pronunciationEn: string;
  meaning: string;
  meaningEn: string;
}

export interface SectionMeta {
  id: SectionId;
  label: string;
  labelEn: string;
  icon: string;
  accent: string;
  glow: string;
  soft: string;
  ayah: string;
}

export interface OfflineProgressStats {
  doneAssets: number;
  totalAssets: number;
  doneQuran: number;
  totalQuran: number;
  percent: number;
  isComplete: boolean;
  downloadedBytes: number;
  totalBytesEstimate: number | null;
  currentTask: string;
  failedResources: number;
  persistentStorage: 'pending' | 'granted' | 'not-granted' | 'unsupported';
  storageUsageBytes: number | null;
  storageQuotaBytes: number | null;
}
