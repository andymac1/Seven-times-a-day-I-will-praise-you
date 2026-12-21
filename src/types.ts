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

export type BibleVersion = 'WEB' | 'KJV' | 'ASV' | 'BBE' | 'ESV';

export const ESV_COPYRIGHT_NOTICE =
  'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.';

export interface BibleVersionInfo {
  id: BibleVersion;
  label: string;
  fullName: string;
  description: string;
}

export const BIBLE_VERSIONS: BibleVersionInfo[] = [
  {
    id: 'WEB',
    label: 'WEB',
    fullName: 'World English Bible',
    description: 'Clear modern English · Public domain',
  },
  {
    id: 'KJV',
    label: 'KJV',
    fullName: 'King James Version',
    description: 'Classic 1769 translation · Public domain',
  },
  {
    id: 'ASV',
    label: 'ASV',
    fullName: 'American Standard Version',
    description: 'Faithful literal English · Public domain',
  },
  {
    id: 'BBE',
    label: 'BBE',
    fullName: 'Bible in Basic English',
    description: 'Simple, plain wording · Public domain',
  },
  {
    id: 'ESV',
    label: 'ESV®',
    fullName: 'English Standard Version',
    description: 'Live via ESV® API · © 2001 Crossway',
  },
];

export interface PraiseVerse {
  id: string;
  reference: string;
  text: string;
  prompt: string;
  theme: PraiseTheme;
  timeOfDay: 'morning' | 'midday' | 'evening' | 'any';
  version?: BibleVersion;
}

export interface UserSettings {
  wakeTime: string;
  bedTime: string;
  dailyCount: number;
  times: string[];
  enabledSlots: boolean[];
  notificationsEnabled: boolean;
  chimeEnabled: boolean;
  bibleVersion: BibleVersion;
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
