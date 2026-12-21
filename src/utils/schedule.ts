import type { UserSettings } from '../types';

export const DEFAULT_WAKE_TIME = '07:00';
export const DEFAULT_BED_TIME = '22:00';
export const DEFAULT_DAILY_COUNT = 7;

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Evenly spaces `count` praise times between wakeTime and bedTime (inclusive).
 * Handles bedtimes that cross midnight (e.g. 07:00 to 00:30).
 */
export function computeEvenlySpacedTimes(
  wakeTime: string,
  bedTime: string,
  count: number,
): string[] {
  const safeCount = Math.max(1, Math.min(12, Math.round(count)));
  const start = parseTimeToMinutes(wakeTime);
  let end = parseTimeToMinutes(bedTime);

  if (end <= start) {
    end += 1440;
  }

  if (safeCount === 1) {
    return [minutesToHHMM(start + Math.round((end - start) / 2))];
  }

  const span = end - start;
  const step = span / (safeCount - 1);
  const result: string[] = [];

  for (let i = 0; i < safeCount; i++) {
    result.push(minutesToHHMM(start + step * i));
  }
  return result;
}

export function createDefaultSettings(): UserSettings {
  const times = computeEvenlySpacedTimes(
    DEFAULT_WAKE_TIME,
    DEFAULT_BED_TIME,
    DEFAULT_DAILY_COUNT,
  );
  return {
    wakeTime: DEFAULT_WAKE_TIME,
    bedTime: DEFAULT_BED_TIME,
    dailyCount: DEFAULT_DAILY_COUNT,
    times,
    enabledSlots: Array(DEFAULT_DAILY_COUNT).fill(true),
    notificationsEnabled: false,
    chimeEnabled: true,
    bibleVersion: 'WEB',
  };
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateDisplay(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function getWatchLabel(index: number, total: number, hhmm: string): string {
  if (total === 7) {
    const labels = [
      'First Light',
      'Morning Watch',
      'Midmorning',
      'Noon Stillness',
      'Afternoon',
      'Evening Praise',
      'Night Watch',
    ];
    return labels[index] ?? `Moment ${index + 1}`;
  }
  const mins = parseTimeToMinutes(hhmm);
  if (mins < 600) return 'Morning';
  if (mins < 750) return 'Midday';
  if (mins < 1050) return 'Afternoon';
  return 'Evening';
}

const RECENT_WATCH_GRACE_MINUTES = 30;

export function getNextUpcomingSlot(
  settings: UserSettings,
  completedSlots: number[],
  now = new Date(),
): { index: number; time: string; minutesUntil: number; isPastAllToday: boolean } | null {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const activeSlots = settings.times
    .map((time, index) => ({
      index,
      time,
      minutes: parseTimeToMinutes(time),
      enabled: settings.enabledSlots[index] ?? true,
      completed: completedSlots.includes(index),
    }))
    .filter((s) => s.enabled);

  if (activeSlots.length === 0) return null;

  const sorted = [...activeSlots].sort((a, b) => a.minutes - b.minutes);

  // If the user opens the app shortly after a scheduled watch that hasn't been
  // praised yet, keep showing that watch instead of immediately jumping ahead.
  const recentPast = [...sorted]
    .reverse()
    .find(
      (s) =>
        s.minutes <= nowMinutes &&
        !s.completed &&
        nowMinutes - s.minutes <= RECENT_WATCH_GRACE_MINUTES,
    );

  if (recentPast) {
    return {
      index: recentPast.index,
      time: recentPast.time,
      minutesUntil: recentPast.minutes - nowMinutes,
      isPastAllToday: false,
    };
  }

  const upcoming = sorted.find((s) => s.minutes >= nowMinutes && !s.completed);

  if (upcoming) {
    return {
      index: upcoming.index,
      time: upcoming.time,
      minutesUntil: upcoming.minutes - nowMinutes,
      isPastAllToday: false,
    };
  }

  const firstTomorrow = sorted[0];
  return {
    index: firstTomorrow.index,
    time: firstTomorrow.time,
    minutesUntil: 1440 - nowMinutes + firstTomorrow.minutes,
    isPastAllToday: true,
  };
}

export function formatMinutesUntil(minutesUntil: number): string {
  if (minutesUntil === 0) return 'Right now';
  if (minutesUntil < 0) return `${Math.abs(minutesUntil)}m ago`;
  const h = Math.floor(minutesUntil / 60);
  const m = minutesUntil % 60;
  if (h === 0) return `In ${m}m`;
  if (m === 0) return `In ${h}h`;
  return `In ${h}h ${m}m`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function foldIcsLine(line: string): string {
  if (line.length <= 72) return line;
  const parts: string[] = [];
  let cursor = 0;
  while (cursor < line.length) {
    const chunkSize = cursor === 0 ? 72 : 71;
    parts.push((cursor === 0 ? '' : ' ') + line.slice(cursor, cursor + chunkSize));
    cursor += chunkSize;
  }
  return parts.join('\r\n');
}

function formatIcsLocalDateTime(date: Date, totalMinutes: number): string {
  const dt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  dt.setMinutes(totalMinutes);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

/**
 * Generates an RFC 5545 .ics calendar file containing daily recurring
 * gentle praise reminders with VALARM alerts for iPhone Calendar / Reminders.
 */
export function generatePraiseScheduleIcs(
  settings: UserSettings,
  getVerseText?: (idx: number) => { reference: string; text: string; prompt: string },
): string {
  const now = new Date();
  const dtStamp = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
    'T',
    String(now.getUTCHours()).padStart(2, '0'),
    String(now.getUTCMinutes()).padStart(2, '0'),
    String(now.getUTCSeconds()).padStart(2, '0'),
    'Z',
  ].join('');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Seven Times a Day//Praise Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Seven times a day I will praise you',
  ];

  settings.times.forEach((time, idx) => {
    if (!(settings.enabledSlots[idx] ?? true)) return;
    const startMins = parseTimeToMinutes(time);
    const watch = getWatchLabel(idx, settings.times.length, time);
    const dtStart = formatIcsLocalDateTime(now, startMins);
    const dtEnd = formatIcsLocalDateTime(now, startMins + 5);
    const verse = getVerseText?.(idx);
    const rawDescription = verse
      ? `${verse.text} (${verse.reference})\n\nGratitude prompt: ${verse.prompt}`
      : 'Seven times a day I praise you (Psalm 119:164). Take a quiet minute to thank God and reflect in your journal.';
    const rawSummary = `Pause to Praise · ${watch}`;
    const rawAlarm = `Pause to Praise (${watch})${verse ? ` — ${verse.reference}` : ''}`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:seven-times-slot-${idx + 1}@seventimes.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${escapeIcsText(rawSummary)}`,
      `DESCRIPTION:${escapeIcsText(rawDescription)}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0S',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(rawAlarm)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  });

  lines.push('END:VCALENDAR');
  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
}

/**
 * Plays a quiet, warm harmonic bell chime via Web Audio API.
 */
export function playGentleChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    };

    // Soft open fifth chord (D5 + A5)
    playTone(587.33, now, 1.8, 0.08);
    playTone(880.0, now + 0.14, 2.1, 0.055);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}
