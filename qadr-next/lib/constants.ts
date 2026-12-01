import type {
  AppState,
  DuaItem,
  QuranReaderPrefs,
  SectionMeta,
  WaqtId,
  WaqtItem,
  WaqtLocationSettings,
} from './types';

export const STORAGE_KEY = 'salah_qada_superapp_state_v1';
export const GUEST_NAME_STORAGE_KEY = 'salah_guest_name';
export const APP_UI_LANG_KEY = 'app_ui_language';
export const APP_THEME_STORAGE_KEY = 'qadr_app_theme_v1';
export const WAQT_SETTINGS_STORAGE_KEY = 'qadr_waqt_location_settings_v1';
export const WAQT_DAILY_CACHE_KEY = 'qadr_waqt_daily_api_cache_v1';

export const QURAN_API_BASE = 'https://api.alquran.cloud/v1';
export const QURAN_CACHE_PREFIX = 'salah_qada_quran_cache_v1_';
export const QURAN_READER_PREFS_KEY = 'salah_qada_quran_reader_prefs_v1';
export const QURAN_LAST_READ_KEY = 'salah_qada_quran_last_read_v1';
export const QURAN_BOOKMARKS_KEY = 'quran_bookmarks_v1';
export const QURAN_NOTES_KEY = 'quran_notes_v1';

export const ACCOUNT_VAULT_PREFIX = 'salah_account_sync_vault_v1_';

export const DEFAULT_WAQTS: WaqtItem[] = [
  {
    id: 'fajr',
    arabic: 'الفجر',
    bangla: 'ফজর (Fajr)',
    time: '০৪:৫৫ AM - ০৬:১২ AM',
    startHour: 4,
    startMin: 55,
    endHour: 6,
    endMin: 12,
    status: 'pending',
    autoQadaLogged: false,
  },
  {
    id: 'dhuhr',
    arabic: 'الظهر',
    bangla: 'জোহর (Dhuhr)',
    time: '১২:০৫ PM - ০৩:৪০ PM',
    startHour: 12,
    startMin: 5,
    endHour: 15,
    endMin: 40,
    status: 'pending',
    autoQadaLogged: false,
  },
  {
    id: 'asr',
    arabic: 'العصر',
    bangla: 'আসর (Asr)',
    time: '০৩:৪৫ PM - ০৫:১২ PM',
    startHour: 15,
    startMin: 45,
    endHour: 17,
    endMin: 12,
    status: 'pending',
    autoQadaLogged: false,
  },
  {
    id: 'maghrib',
    arabic: 'المغرب',
    bangla: 'মাগরিব (Maghrib)',
    time: '০৫:১৪ PM - ০৬:৩০ PM',
    startHour: 17,
    startMin: 14,
    endHour: 18,
    endMin: 30,
    status: 'pending',
    autoQadaLogged: false,
  },
  {
    id: 'isha',
    arabic: 'العشاء',
    bangla: 'এশা (Isha)',
    time: '০৬:৩৫ PM - ১১:৫৯ PM',
    startHour: 18,
    startMin: 35,
    endHour: 23,
    endMin: 59,
    status: 'pending',
    autoQadaLogged: false,
  },
];

export function createInitialAppState(): AppState {
  return {
    activeSection: 'dashboard',
    lastTrackedDateKey: '',
    user: {
      name: 'গেস্ট ইউজার',
      age: '',
      contact: '',
      verified: false,
      isGuest: true,
    },
    waqts: DEFAULT_WAQTS.map((w) => ({ ...w })),
    qadaList: [],
    completedQadaList: [],
    qadaClearedCount: 0,
    tasbih: {
      arabic: 'سُبْحَانَ اللَّهِ',
      bangla: 'সুবহানাল্লাহ',
      count: 0,
      target: 33,
      lifetime: 0,
    },
    ramadanDays: [],
    nofolDates: [],
    notifPrefs: {
      fajr: true,
      dhuhr: true,
      asr: true,
      maghrib: true,
      isha: true,
    },
  };
}

export const DEFAULT_QURAN_READER_PREFS: QuranReaderPrefs = {
  theme: 'emerald',
  fontScale: 1,
  showBnPron: true,
  showEnPron: true,
  showMeaning: true,
};

export const DEFAULT_WAQT_LOCATION_SETTINGS: WaqtLocationSettings = {
  mode: 'city',
  cityKey: 'dhaka',
  lat: 23.8103,
  lon: 90.4125,
  customLabelBn: 'ঢাকা, বাংলাদেশ',
  customLabelEn: 'Dhaka, Bangladesh',
  madhab: 'hanafi',
  timeZone: 'Asia/Dhaka',
  calculationMethod: 'karachi',
};

export const WAQT_QUOTES: Record<WaqtId, string> = {
  fajr: '“ফজরের দুই রাকাত সুন্নত দুনিয়া ও তার মধ্যকার সবকিছুর চেয়ে উত্তম।” — সহীহ মুসলিম',
  dhuhr:
    '“নিশ্চয়ই সালাত মুমিনদের ওপর নির্দিষ্ট সময়ে ফরজ করা হয়েছে।” — সূরা আন-নিসা: ১০৩',
  asr: '“যে ব্যক্তি আসরের সালাত ছেড়ে দিল, তার আমল বিনষ্ট হয়ে গেল।” — সহীহ বুখারী',
  maghrib: '“সূর্যাস্তের সাথে সাথে দ্রুত মাগরিবের সালাত আদায় করা সুন্নাহ।” — সহীহ বুখারী',
  isha: '“যে ব্যক্তি জামাতে এশার সালাত আদায় করল, সে যেন অর্ধেক রাত ইবাদত করল।” — সহীহ মুসলিম',
};

export const WAQT_QUOTES_EN: Record<WaqtId, string> = {
  fajr: '“The two Rak’ahs before Fajr are better than the world and everything in it.” — Sahih Muslim',
  dhuhr:
    '“Indeed, prayer has been decreed upon the believers at specified times.” — Surah An-Nisa: 103',
  asr: '“Whoever misses the Asr prayer, it is as if he lost his family and property.” — Sahih al-Bukhari',
  maghrib:
    '“Hastening to perform the Maghrib prayer right after sunset is Sunnah.” — Sahih al-Bukhari',
  isha: '“Whoever prays Isha in congregation, it is as if he prayed half of the night.” — Sahih Muslim',
};

export const QADA_QUOTES = [
  '“যে ব্যক্তি সালাত ভুলে যায় বা ঘুমিয়ে থাকে, স্মরণ হওয়া মাত্রই তা আদায় করা এর কাফফারা।” — সহীহ মুসলিম',
  '“কাজা সালাত দ্রুত আদায় করে আল্লাহর দরবারে দায়মুক্ত হোন।”',
  '“নিশ্চয়ই সৎকাজ পাপসমূহকে মিটিয়ে দেয়।” — সূরা হুদ: ১১৪',
  '“তওবা ও নিয়মিত সালাতের মাধ্যমে হৃদয় প্রশান্ত হয়।” — সূরা আর-রাদ: ২৮',
];

export const QADA_QUOTES_EN = [
  '“Whoever forgets a prayer or sleeps through it, its expiation is to pray it as soon as he remembers.” — Sahih Muslim',
  '“Complete missed Qada prayers promptly to fulfill your duty before Allah.”',
  '“Indeed, good deeds do away with misdeeds.” — Surah Hud: 114',
  '“Verily, in the remembrance of Allah do hearts find rest.” — Surah Ar-Ra’d: 28',
];

export const DUAS_DATA: DuaItem[] = [
  {
    cat: 'salah',
    title: 'নামাজের সালাম ফিরানোর পর তাসবিহ',
    titleEn: 'Tasbih After Concluding Salah (Salam)',
    arabic:
      'أَسْتَغْفِرُ اللَّهَ (٣ مَرَّاتٍ) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    pronunciation:
      'আস্তাগফিরুল্লাহ (৩ বার), আল্লাহুম্মা আনতাস সালামু ওয়া মিনকাস সালামু তাবারাকতা ইয়া যাল জালালি ওয়াল ইকরাম।',
    pronunciationEn:
      'Astaghfirullah (3 times), Allahumma Antas-Salamu wa minkas-salamu, tabarakta ya Dhal-Jalali wal-Ikram.',
    meaning:
      'আমি আল্লাহর কাছে ক্ষমা প্রার্থনা করছি। হে আল্লাহ! আপনিই শান্তিময় এবং আপনার পক্ষ থেকেই শান্তি আসে।',
    meaningEn:
      'I seek the forgiveness of Allah. O Allah, You are Peace and from You comes peace. Blessed are You, O Owner of Majesty and Honor.',
  },
  {
    cat: 'salah',
    title: 'আয়াতুল কুরসি (প্রতি ফরজ নামাজের পর)',
    titleEn: 'Ayatul Kursi (After Every Fard Prayer)',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ...',
    pronunciation:
      'আল্লাহু লা ইলাহা ইল্লা হুওয়াল হাইয়্যুল কাইয়্যুম, লা তা’খুযুহু সিনাতুও ওয়া লা নাউম...',
    pronunciationEn:
      'Allahu la ilaha illa Huwal-Hayyul-Qayyum, la ta’khudhuhu sinatun wa la nawm...',
    meaning:
      'আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই, তিনি চিরঞ্জীব ও সর্বসত্তার ধারক...',
    meaningEn:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence...',
  },
  {
    cat: 'morning',
    title: 'সকাল-সন্ধ্যার প্রশান্তির দোয়া',
    titleEn: 'Morning & Evening Contentment Supplication',
    arabic:
      'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا',
    pronunciation:
      'রাদীতু বিল্লাহি রাব্বাও ওয়া বিল ইসলামি দ্বীনাও ওয়া বিমুহাম্মাদিন ﷺ নাবিয়্যা।',
    pronunciationEn:
      'Raditu billahi Rabban, wa bil-Islami dinan, wa bi-Muhammadin (peace be upon him) Nabiyya.',
    meaning:
      'আমি আল্লাহকে রব হিসেবে, ইসলামকে দ্বীন হিসেবে এবং মুহাম্মদ ﷺ-কে নবী হিসেবে সন্তুষ্টচিত্তে মেনে নিয়েছি।',
    meaningEn:
      'I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (peace be upon him) as my Prophet.',
  },
  {
    cat: 'forgiveness',
    title: 'সাইয়্যিদুল ইস্তিগফার (শ্রেষ্ঠ ক্ষমা প্রার্থনা)',
    titleEn: 'Sayyidul Istighfar (Chief Prayer for Forgiveness)',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ...',
    pronunciation:
      'আল্লাহুম্মা আনতা রাব্বি লা ইলাহা ইল্লা আনতা খালাকতানি ওয়া আনা আবদুকা...',
    pronunciationEn:
      'Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana abduka...',
    meaning:
      'হে আল্লাহ! আপনিই আমার প্রতিপালক, আপনি ছাড়া কোনো উপাস্য নেই। আপনি আমাকে সৃষ্টি করেছেন...',
    meaningEn:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant...',
  },
];

export const SECTIONS_META: SectionMeta[] = [
  {
    id: 'dashboard',
    label: 'দৈনিক ওয়াক্ত',
    labelEn: 'Daily Prayers',
    icon: '🕌',
    accent: '#10b981',
    glow: 'rgba(16, 185, 129, 0.35)',
    soft: 'rgba(16, 185, 129, 0.12)',
    ayah: 'إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَوْقُوتًا',
  },
  {
    id: 'qada',
    label: 'কাজা খাতা',
    labelEn: 'Qada Ledger',
    icon: '📜',
    accent: '#8b5cf6',
    glow: 'rgba(139, 92, 246, 0.35)',
    soft: 'rgba(139, 92, 246, 0.12)',
    ayah: 'فَاقْضُوا مَا عَلَيْكُمْ وَأَقِيمُوا الصَّلَاةَ',
  },
  {
    id: 'learning',
    label: 'নামাজ শিক্ষা',
    labelEn: 'Salah Guide',
    icon: '📖',
    accent: '#0ea5e9',
    glow: 'rgba(14, 165, 233, 0.35)',
    soft: 'rgba(14, 165, 233, 0.12)',
    ayah: 'صَلُّوا كَمَا رَأَيْتُمُونِي أُصَلِّي',
  },
  {
    id: 'quran',
    label: 'কুরআন পাঠ',
    labelEn: 'Quran (30 Para)',
    icon: '📗',
    accent: '#10b981',
    glow: 'rgba(16, 185, 129, 0.35)',
    soft: 'rgba(16, 185, 129, 0.12)',
    ayah: 'إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ',
  },
  {
    id: 'surahs',
    label: 'সূরা সমূহ',
    labelEn: 'Surahs (114)',
    icon: '📑',
    accent: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.35)',
    soft: 'rgba(245, 158, 11, 0.12)',
    ayah: 'وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا',
  },
  {
    id: 'tasbih',
    label: 'তাসবিহ',
    labelEn: 'Tasbih',
    icon: '📿',
    accent: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.35)',
    soft: 'rgba(245, 158, 11, 0.12)',
    ayah: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
  },
  {
    id: 'duas',
    label: 'মাসনুন দোয়া',
    labelEn: 'Masnoon Duas',
    icon: '🤲',
    accent: '#14b8a6',
    glow: 'rgba(20, 184, 166, 0.35)',
    soft: 'rgba(20, 184, 166, 0.12)',
    ayah: 'ادْعُونِي أَسْتَجِبْ لَكُمْ',
  },
  {
    id: 'calendar',
    label: 'হিজরি ও ইংরেজি',
    labelEn: 'Hijri & Gregorian',
    icon: '📅',
    accent: '#e11d48',
    glow: 'rgba(225, 29, 72, 0.35)',
    soft: 'rgba(225, 29, 72, 0.12)',
    ayah: 'إِنَّ عِدَّةَ الشُّهُورِ عِندَ اللَّهِ اثْنَا عَشَرَ شَهْرًا',
  },
  {
    id: 'fasting',
    label: 'রোজা ট্র্যাকার',
    labelEn: 'Fasting Tracker',
    icon: '🌙',
    accent: '#f97316',
    glow: 'rgba(249, 115, 22, 0.35)',
    soft: 'rgba(249, 115, 22, 0.12)',
    ayah: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ',
  },
  {
    id: 'notifications',
    label: 'সাউন্ড ও অ্যালার্ট',
    labelEn: 'Sound & Alerts',
    icon: '🔔',
    accent: '#ec4899',
    glow: 'rgba(236, 72, 153, 0.35)',
    soft: 'rgba(236, 72, 153, 0.12)',
    ayah: 'حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ',
  },
  {
    id: 'settings',
    label: 'সেটিংস',
    labelEn: 'Settings',
    icon: '⚙️',
    accent: '#6366f1',
    glow: 'rgba(99, 102, 241, 0.35)',
    soft: 'rgba(99, 102, 241, 0.12)',
    ayah: 'رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ',
  },
  {
    id: 'auth',
    label: 'প্রোফাইল / নাম',
    labelEn: 'Profile / Name',
    icon: '👤',
    accent: '#06b6d4',
    glow: 'rgba(6, 182, 212, 0.35)',
    soft: 'rgba(6, 182, 212, 0.12)',
    ayah: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  },
];

export const PRESET_WAQT_CITIES: Record<
  string,
  { labelBn: string; labelEn: string; lat: number; lon: number }
> = {
  dhaka: {
    labelBn: 'ঢাকা, বাংলাদেশ',
    labelEn: 'Dhaka, Bangladesh',
    lat: 23.8103,
    lon: 90.4125,
  },
  chittagong: {
    labelBn: 'চট্টগ্রাম, বাংলাদেশ',
    labelEn: 'Chattogram, Bangladesh',
    lat: 22.3569,
    lon: 91.7832,
  },
  sylhet: {
    labelBn: 'সিলেট, বাংলাদেশ',
    labelEn: 'Sylhet, Bangladesh',
    lat: 24.8949,
    lon: 91.8687,
  },
  rajshahi: {
    labelBn: 'রাজশাহী, বাংলাদেশ',
    labelEn: 'Rajshahi, Bangladesh',
    lat: 24.3745,
    lon: 88.6042,
  },
  khulna: {
    labelBn: 'খুলনা, বাংলাদেশ',
    labelEn: 'Khulna, Bangladesh',
    lat: 22.8456,
    lon: 89.5403,
  },
  barishal: {
    labelBn: 'বরিশাল, বাংলাদেশ',
    labelEn: 'Barishal, Bangladesh',
    lat: 22.701,
    lon: 90.3535,
  },
  rangpur: {
    labelBn: 'রংপুর, বাংলাদেশ',
    labelEn: 'Rangpur, Bangladesh',
    lat: 25.7439,
    lon: 89.2752,
  },
  mymensingh: {
    labelBn: 'ময়মনসিংহ, বাংলাদেশ',
    labelEn: 'Mymensingh, Bangladesh',
    lat: 24.7471,
    lon: 90.4203,
  },
  makkah: {
    labelBn: 'মক্কা, সৌদি আরব',
    labelEn: 'Makkah, Saudi Arabia',
    lat: 21.3891,
    lon: 39.8579,
  },
  madinah: {
    labelBn: 'মদিনা, সৌদি আরব',
    labelEn: 'Madinah, Saudi Arabia',
    lat: 24.5247,
    lon: 39.5692,
  },
  london: {
    labelBn: 'লন্ডন, যুক্তরাজ্য',
    labelEn: 'London, UK',
    lat: 51.5072,
    lon: -0.1276,
  },
  newyork: {
    labelBn: 'নিউ ইয়র্ক, যুক্তরাষ্ট্র',
    labelEn: 'New York, USA',
    lat: 40.7128,
    lon: -74.006,
  },
};

export const PARA_NAMES_META = [
  { num: 1, ar: 'الم', bn: 'আলিফ-লাম-মীম' },
  { num: 2, ar: 'سَيَقُولُ', bn: 'সাইয়াকূলু' },
  { num: 3, ar: 'تِلْكَ الرُّسُلُ', bn: 'তিলকার রুসুলু' },
  { num: 4, ar: 'لَنْ تَنَالُوا', bn: 'লান তানালু' },
  { num: 5, ar: 'وَالْمُحْصَنَاتُ', bn: 'ওয়াল মুহসানাতু' },
  { num: 6, ar: 'لَا يُحِبُّ اللَّهُ', bn: 'লা ইউহিব্বুল্লাহু' },
  { num: 7, ar: 'وَإِذَا سَمِعُوا', bn: 'ওয়া ইযা সামিউ' },
  { num: 8, ar: 'وَلَوْ أَنَّنَا', bn: 'ওয়া লাও আন্নানা' },
  { num: 9, ar: 'قَالَ الْمَلَأُ', bn: 'কালাল মালাউ' },
  { num: 10, ar: 'وَاعْلَمُوا', bn: 'ওয়ালামু' },
  { num: 11, ar: 'يَعْتَذِرُونَ', bn: 'ইয়াতাযিরুনা' },
  { num: 12, ar: 'وَمَا مِنْ دَابَّةٍ', bn: 'ওয়া মা মিন দাব্বাতিন' },
  { num: 13, ar: 'وَمَا أُبَرِّئُ', bn: 'ওয়া মা উবাররিউ' },
  { num: 14, ar: 'رُبَمَا', bn: 'রুবামা' },
  { num: 15, ar: 'سُبْحَانَ الَّذِي', bn: 'সুবহানাল্লাযী' },
  { num: 16, ar: 'قَالَ أَلَمْ', bn: 'কালা আলাম' },
  { num: 17, ar: 'اقْتَرَبَ لِلنَّاسِ', bn: 'ইকতারাবা লিন্নাসি' },
  { num: 18, ar: 'قَدْ أَفْلَحَ', bn: 'কাদ আফলাহা' },
  { num: 19, ar: 'وَقَالَ الَّذِينَ', bn: 'ওয়া কালাল্লাযীনা' },
  { num: 20, ar: 'أَمَّنْ خَلَقَ', bn: 'আম্মান খালাকা' },
  { num: 21, ar: 'اتْلُ مَا أُوحِيَ', bn: 'উতলু মা উহিয়া' },
  { num: 22, ar: 'وَمَنْ يَقْنُتْ', bn: 'ওয়া মাইয়্যাকনুত' },
  { num: 23, ar: 'وَمَا لِيَ', bn: 'ওয়া মালিয়া' },
  { num: 24, ar: 'فَمَنْ أَظْلَمُ', bn: 'ফামান আযলামু' },
  { num: 25, ar: 'إِلَيْهِ يُرَدُّ', bn: 'ইলাইহি ইউরাদ্দু' },
  { num: 26, ar: 'حم', bn: 'হা-মীম' },
  { num: 27, ar: 'قَالَ فَمَا خَطْبُكُمْ', bn: 'কালা ফামা খাতবুকুম' },
  { num: 28, ar: 'قَدْ سَمِعَ اللَّهُ', bn: 'কাদ সামিআল্লাহু' },
  { num: 29, ar: 'تَبَارَكَ الَّذِي', bn: 'তাবারাকাল্লাযী' },
  { num: 30, ar: 'عَمَّ يَتَسَاءَلُونَ', bn: 'আম্মা ইয়াতাসাআলুন' },
] as const;

export const SURAH_NAMES_BN: Record<number, string> = {
  1: 'আল-ফাতিহা',
  2: 'আল-বাকারা',
  3: 'আলে ইমরান',
  4: 'আন-নিসা',
  5: 'আল-মায়িদাহ',
  6: 'আল-আনআম',
  7: 'আল-আরাফ',
  8: 'আল-আনফাল',
  9: 'আত-তাওবাহ',
  10: 'ইউনুস',
  11: 'হুদ',
  12: 'ইউসুফ',
  13: 'আর-রাদ',
  14: 'ইব্রাহিম',
  15: 'আল-হিজর',
  16: 'আন-নাহল',
  17: 'বনী ইসরাঈল',
  18: 'আল-কাহফ',
  19: 'মারইয়াম',
  20: 'ত্বা-হা',
  21: 'আল-আম্বিয়া',
  22: 'আল-হজ্জ',
  23: 'আল-মুমিনুন',
  24: 'আন-নূর',
  25: 'আল-ফুরকান',
  26: 'আশ-শুআরা',
  27: 'আন-নামল',
  28: 'আল-কাসাস',
  29: 'আল-আনকাবুত',
  30: 'আর-রূম',
  31: 'লুকমান',
  32: 'আস-সাজদাহ',
  33: 'আল-আহযাব',
  34: 'সাবা',
  35: 'ফাতির',
  36: 'ইয়াসীন',
  37: 'আস-সাফফাত',
  38: 'সোয়াদ',
  39: 'আয-যুমার',
  40: 'আল-মুমিন',
  41: 'হা-মীম সাজদাহ',
  42: 'আশ-শূরা',
  43: 'আয-যুখরুফ',
  44: 'আদ-দুখান',
  45: 'আল-জাসিয়াহ',
  46: 'আল-আহকাফ',
  47: 'মুহাম্মদ',
  48: 'আল-ফাতহ',
  49: 'আল-হুজুরাত',
  50: 'ক্বাফ',
  51: 'আয-যারিয়াত',
  52: 'আত-তূর',
  53: 'আন-নাজম',
  54: 'আল-কামার',
  55: 'আর-রহমান',
  56: 'আল-ওয়াকিয়াহ',
  57: 'আল-হাদীদ',
  58: 'আল-মুজাদালাহ',
  59: 'আল-হাশর',
  60: 'আল-মুমতাহিনাহ',
  61: 'আস-সাফ',
  62: 'আল-জুমুআহ',
  63: 'আল-মুনাফিকুন',
  64: 'আত-তাগাবুন',
  65: 'আত-তালাক',
  66: 'আত-তাহরীম',
  67: 'আল-মুলক',
  68: 'আল-কলম',
  69: 'আল-হাক্কাহ',
  70: 'আল-মাআরিজ',
  71: 'নূহ',
  72: 'আল-জিন',
  73: 'আল-মুযযাম্মিল',
  74: 'আল-মুদ্দাসসির',
  75: 'আল-কিয়ামাহ',
  76: 'আদ-দাহর',
  77: 'আল-মুরসালাত',
  78: 'আন-নাবা',
  79: 'আন-নাযিআত',
  80: 'আবাসা',
  81: 'আত-তাকভীর',
  82: 'আল-ইনফিতার',
  83: 'আল-মুতাফফিফীন',
  84: 'আল-ইনশিকাক',
  85: 'আল-বুরুজ',
  86: 'আত-তারিক',
  87: 'আল-আলা',
  88: 'আল-গাশিয়াহ',
  89: 'আল-ফাজর',
  90: 'আল-বালাদ',
  91: 'আশ-শামস',
  92: 'আল-লাইল',
  93: 'আদ-দুহা',
  94: 'আল-ইনশিরাহ',
  95: 'আত-তীন',
  96: 'আল-আলাক',
  97: 'আল-কদর',
  98: 'আল-বাইয়্যিনাহ',
  99: 'আয-যিলযাল',
  100: 'আল-আদিয়াত',
  101: 'আল-কারিআহ',
  102: 'আত-তাকাসুর',
  103: 'আল-আসর',
  104: 'আল-হুমাযাহ',
  105: 'আল-ফীল',
  106: 'কুরাইশ',
  107: 'আল-মাউন',
  108: 'আল-কাউসার',
  109: 'আল-কাফিরুন',
  110: 'আন-নাসর',
  111: 'আল-লাহাব',
  112: 'আল-ইখলাস',
  113: 'আল-ফালাক',
  114: 'আন-নাস',
};
