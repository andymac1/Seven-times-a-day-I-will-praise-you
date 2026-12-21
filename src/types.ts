export type PraiseTheme =
  | 'Gratitude'
  | 'Provision'
  | 'Creation'
  | 'Peace'
  | 'Strength'
  | 'Mercy';

export const PRAISE_THEMES: PraiseTheme[] = [
  'Gratitude',
  'Provision',
  'Creation',
  'Peace',
  'Strength',
  'Mercy',
];

export interface PraiseVerse {
  id: string;
  reference: string;
  text: string;
  prompt: string;
  theme: PraiseTheme;
  timeOfDay: 'morning' | 'midday' | 'evening' | 'any';
}

export interface UserSettings {
  wakeTime: string;
  bedTime: string;
  dailyCount: number;
  times: string[];
  enabledSlots: boolean[];
  notificationsEnabled: boolean;
  chimeEnabled: boolean;
}

export interface JournalEntry {
  id: string;
  dateKey: string;
  slotIndex: number;
  verseRef: string;
  verseText: string;
  prompt: string;
  content: string;
  theme: PraiseTheme;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DailyPraiseLog {
  dateKey: string;
  completedSlots: number[];
}

export type AppTab = 'today' | 'journal' | 'schedule' | 'settings';
