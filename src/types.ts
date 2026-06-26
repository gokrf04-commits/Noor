export interface UserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  joinedAt: string;
  streaks: number;
  lastWorshipDate: string | null;
}

export interface DailyWorship {
  date: string; // YYYY-MM-DD
  prayers: {
    fajr: boolean;
    dhuhr: boolean;
    asr: boolean;
    maghrib: boolean;
    isha: boolean;
  };
  quranPages: number;
  tasbeehCount: number;
  azkarCompleted: {
    morning: boolean;
    evening: boolean;
    sleep: boolean;
  };
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string | null;
  progress: number;
  maxProgress: number;
}

export interface PrayerTimes {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface SurahIndex {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: "Meccan" | "Medinan" | string;
}

export interface Verse {
  number: number;
  text: string;
  translation: string;
  numberInSurah: number;
  juz: number;
  tafsir?: string;
}

export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  numberOfAyahs: number;
  ayahs: Verse[];
}

export interface Bookmark {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  addedAt: string;
}

export interface AzkarItem {
  id: string;
  text: string;
  count: number; // max count needed
  currentCount: number; // user's current progress
  benefit: string;
  category: 'morning' | 'evening' | 'sleep' | 'prayer' | 'travel';
}

export interface DhikrType {
  id: string;
  text: string;
  translation: string;
  target: number;
}

export interface TasbeehStats {
  date: string;
  count: number;
}

export interface Hadith {
  id: string;
  title: string;
  arabic: string;
  translation: string;
  narrator: string;
  source: string;
}

export interface ProphetStory {
  id: string;
  title: string;
  category: 'prophets' | 'stories' | 'articles';
  arabicTitle: string;
  content: string;
  source?: string;
}

export interface AppSettings {
  language: 'ar' | 'en';
  adhanEnabled: boolean;
  adhanVoice: string; // 'abdulbasit' | 'mishary' | 'madinah'
  remindersEnabled: boolean;
  salawatInterval: number; // minutes (0 for disabled)
  salawatVoice?: 'speech' | 'vocal1' | 'vocal2' | 'vocal3' | 'vocal4' | 'beep' | 'custom';
  salawatCustomUrl?: string;
  silentModeDuringPrayer: boolean;
  calculationMethod: string; // 'MWL' | 'ISNA' | 'Egypt' | 'Makkah' | 'Karachi' | 'Tehran' | 'Gulf'
  fontSize?: 'sm' | 'md' | 'lg' | 'xl';
}
