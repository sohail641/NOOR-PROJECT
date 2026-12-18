export interface SurahInfo {
  number: 56 | 67;
  name: string;
  arabicName: string;
  ayat: number;
  meaning: string;
  defaultTime: string;
}

export const SURAHS: SurahInfo[] = [
  { number: 67, name: 'Al-Mulk', arabicName: 'سُورَةُ الْمُلْك', ayat: 30, meaning: 'The Sovereignty', defaultTime: '22:00' },
  { number: 56, name: "Al-Waqi'ah", arabicName: "سُورَةُ الْوَاقِعَة", ayat: 96, meaning: 'The Inevitable Event', defaultTime: '19:30' },
];

export const TRACKED_SURAH_COUNT = SURAHS.length;
