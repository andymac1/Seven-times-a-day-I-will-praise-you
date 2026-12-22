import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Bookmark, BookOpen, Check, ChevronRight, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { getVerseForSlot } from '../data/verses';
import {
  ESV_COPYRIGHT_NOTICE,
  type JournalEntry,
  type PraiseVerse,
  type UserSettings,
} from '../types';
import { isApiBibleVersion } from '../utils/apiBible';
import {
  formatDateDisplay,
  formatMinutesUntil,
  formatTime12h,
  getNextUpcomingSlot,
  getWatchLabel,
  parseTimeToMinutes,
} from '../utils/schedule';

interface TodayViewProps {
  user: User | null;
  authError: string | null;
  isNewUserOnboarding: boolean;
  todayKey: string;
  settings: UserSettings;
  esvPassages: Record<string, string>;
  liveCopyright?: string;
  libraryVerses: PraiseVerse[];
  completedToday: number[];
  entries: JournalEntry[];
  onDismissOnboarding: () => void;
  onOpenPraiseSheet: (slotIndex: number, verse: PraiseVerse) => void;
  onToggleSlotCompleted: (slotIndex: number) => Promise<void>;
  onNavigateTab: (tab: 'journal' | 'schedule') => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  user,
  authError,
  isNewUserOnboarding,
  todayKey,
  settings,
  esvPassages,
  liveCopyright,
  libraryVerses,
  completedToday,
  entries,
  onDismissOnboarding,
  onOpenPraiseSheet,
  onToggleSlotCompleted,
  onNavigateTab,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [verseOffset, setVerseOffset] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const enabledIndices = settings.times
    .map((_, i) => i)
    .filter((i) => settings.enabledSlots[i] ?? true);

  const totalEnabled = enabledIndices.length;
  const completedCount = enabledIndices.filter((i) =>
    completedToday.includes(i),
  ).length;
  const progressRatio = totalEnabled > 0 ? completedCount / totalEnabled : 0;

  const nextSlot = getNextUpcomingSlot(settings, completedToday, now);
  const featuredSlotIndex = nextSlot ? nextSlot.index : 0;
  const featuredTime = settings.times[featuredSlotIndex] ?? settings.wakeTime;
  const featuredWatch = getWatchLabel(
    featuredSlotIndex,
    settings.times.length,
    featuredTime,
  );
  const featuredVerse = getVerseForSlot(
    todayKey,
    featuredSlotIndex,
    settings.times.length,
    verseOffset,
    settings.bibleVersion,
    esvPassages,
    libraryVerses,
  );
  const displayedFeaturedVersion = featuredVerse.version ?? 'WEB';

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const todayJournalCount = entries.filter((e) => e.dateKey === todayKey).length;
  const openPrayerCount = entries.filter(
    (e) => e.entryType === 'prayer' && e.prayerStatus !== 'answered',
  ).length;
  const firstName = user?.displayName?.split(' ')[0] ?? null;

  // SVG progress circle math
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <div className="space-y-6">
      {authError && (
        <p className="text-xs text-[#8E3B36] dark:text-[#E5A39E] bg-[#FAF4F3] dark:bg-[#2B1D1B] border border-[#E6CFCB] dark:border-[#523431] rounded-xl px-4 py-2.5">
          {authError}
        </p>
      )}

      {/* Brand-New User Schedule Onboarding Prompt */}
      {user && isNewUserOnboarding && (
        <section className="rounded-2xl bg-[#EFF2ED] dark:bg-[#1E2722] border border-[#DCE0D8] dark:border-[#344A3D] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#26322B] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4 text-[#3D5A4C] dark:text-[#86B09A]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                Welcome{firstName ? `, ${firstName}` : ''}. Your default 7-times-a-day schedule is ready.
              </p>
              <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5 tabular-nums">
                Currently spaced from {formatTime12h(settings.wakeTime)} to{' '}
                {formatTime12h(settings.bedTime)}. You can tailor it to your day anytime.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onDismissOnboarding();
                onNavigateTab('schedule');
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors whitespace-nowrap"
            >
              Customize Schedule
            </button>
            <button
              type="button"
              onClick={onDismissOnboarding}
              className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-white/70 dark:hover:bg-[#26322B] transition-colors whitespace-nowrap"
            >
              Keep Default
            </button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left / Primary Column: Focal Sanctuary Verse & Daily Metrics */}
        <div className="lg:col-span-7 space-y-6">
          {/* Hero / Focal Praise Card */}
          <section className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] overflow-hidden">
            <div className="relative h-44 sm:h-52 bg-[#3D5A4C] dark:bg-[#1F2F27]">
              <img
                src="/src/assets/images/sanctuary_morning_light_1797254979880.jpg"
                alt="Morning olive branch shadows on pale limestone"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover dark:brightness-90"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1C2420]/80 via-[#1C2420]/30 to-transparent dark:from-[#0E1310]/88 dark:via-[#121714]/40" />

              <div className="absolute bottom-4 left-6 right-6 text-white">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/90 mb-1">
                  {firstName && (
                    <>
                      <span>{firstName}&apos;s Sanctuary</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{formatDateDisplay(todayKey)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{featuredWatch}</span>
                  {nextSlot && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {nextSlot.isPastAllToday
                          ? `Tomorrow at ${formatTime12h(nextSlot.time)}`
                          : `${formatTime12h(nextSlot.time)} (${formatMinutesUntil(
                              nextSlot.minutesUntil,
                            )})`}
                      </span>
                    </>
                  )}
                </div>
                <h1
                  className="font-scripture text-2xl sm:text-3xl font-semibold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Seven times a day I will praise you
                </h1>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-[#5A655E] dark:text-[#9BA89F]">
                    {featuredVerse.isCustom && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase text-[#3D5A4C] dark:text-[#86B09A]">
                        <Bookmark className="w-3 h-3 fill-[#3D5A4C]/20 dark:fill-[#86B09A]/20" />
                        Custom
                        <span aria-hidden="true" className="font-normal text-[#8C968F] dark:text-[#66736B]">·</span>
                      </span>
                    )}
                    <span>
                      {featuredVerse.reference} · {featuredVerse.theme} · {displayedFeaturedVersion}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setVerseOffset((v) => v + 1)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Another verse
                  </button>
                </div>

                <blockquote className="font-scripture text-[26px] sm:text-[30px] leading-[1.3] text-[#1C2420] dark:text-[#ECEFE9]">
                  &ldquo;{featuredVerse.text}&rdquo;
                </blockquote>

                <p className="text-[15px] leading-relaxed text-[#5A655E] dark:text-[#A4B2A9]">
                  {featuredVerse.prompt}
                </p>

                {(displayedFeaturedVersion === 'ESV' ||
                  (isApiBibleVersion(displayedFeaturedVersion) && Boolean(liveCopyright))) && (
                  <p className="text-[11px] leading-relaxed text-[#6E7972] dark:text-[#849188]">
                    {displayedFeaturedVersion === 'ESV' ? ESV_COPYRIGHT_NOTICE : liveCopyright}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onOpenPraiseSheet(featuredSlotIndex, featuredVerse)
                  }
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] active:scale-[0.99] transition-all whitespace-nowrap shrink-0"
                >
                  Pause &amp; Praise Now
                </button>
              </div>
            </div>
          </section>

          {/* 2-Column Daily Rhythm & Journal Summary */}
          <section className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mb-1">Today&apos;s Rhythm</p>
                <p className="text-2xl font-semibold tabular-nums text-[#1C2420] dark:text-[#ECEFE9]">
                  {completedCount}{' '}
                  <span className="text-base font-normal text-[#5A655E] dark:text-[#9BA89F]">
                    / {totalEnabled}
                  </span>
                </p>
                <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5">
                  {completedCount === totalEnabled && totalEnabled > 0
                    ? 'All watches honored'
                    : 'moments praised'}
                </p>
              </div>
              <svg
                className="w-12 h-12 shrink-0 -rotate-90"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  fill="none"
                  strokeWidth="4"
                  className="stroke-[#E9ECE6] dark:stroke-[#26302A]"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="stroke-[#3D5A4C] dark:stroke-[#6F9E86] transition-all duration-300"
                />
              </svg>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('journal')}
              className="rounded-2xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFBF9] dark:hover:bg-[#202924] transition-colors"
            >
              <div>
                <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mb-1">Praise Journal</p>
                <p className="text-2xl font-semibold tabular-nums text-[#1C2420] dark:text-[#ECEFE9]">
                  {entries.length}
                </p>
                <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5 tabular-nums">
                  {openPrayerCount > 0
                    ? `${openPrayerCount} open ${openPrayerCount === 1 ? 'prayer' : 'prayers'}`
                    : todayJournalCount > 0
                      ? `${todayJournalCount} written today`
                      : 'saved thoughts'}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#EFF2ED] dark:bg-[#222B26] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-[#3D5A4C] dark:text-[#86B09A]" />
              </div>
            </button>
          </section>
        </div>

        {/* Right / Secondary Column: Today's Daily Praise Watches */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#ECEFE9] dark:border-[#26302A] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
                {firstName ? `${firstName}'s Daily Watches` : 'Daily Praise Watches'}
              </h2>
              <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5 tabular-nums">
                {formatTime12h(settings.wakeTime)} to {formatTime12h(settings.bedTime)} ·{' '}
                {totalEnabled} times
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('schedule')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#3D5A4C] dark:text-[#86B09A] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap shrink-0"
            >
              Customize
            </button>
          </div>

          <div className="divide-y divide-[#ECEFE9] dark:divide-[#26302A]">
            {settings.times.map((time, idx) => {
              const enabled = settings.enabledSlots[idx] ?? true;
              if (!enabled) return null;

              const isCompleted = completedToday.includes(idx);
              const slotVerse = getVerseForSlot(
                todayKey,
                idx,
                settings.times.length,
                0,
                settings.bibleVersion,
                esvPassages,
                libraryVerses,
              );
              const watchName = getWatchLabel(idx, settings.times.length, time);
              const slotMins = parseTimeToMinutes(time);
              const isNext = nextSlot && !nextSlot.isPastAllToday && nextSlot.index === idx;
              const isPast = !isCompleted && slotMins < nowMinutes;

              return (
                <div
                  key={`${idx}-${time}`}
                  className={`flex items-center gap-3 px-4 sm:px-5 py-3 transition-colors ${
                    isNext
                      ? 'bg-[#F3F6F3] dark:bg-[#202B25]'
                      : 'hover:bg-[#FAFBF9] dark:hover:bg-[#1F2823]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void onToggleSlotCompleted(idx)}
                    aria-label={
                      isCompleted
                        ? `Unmark ${watchName} as praised`
                        : `Mark ${watchName} as praised`
                    }
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl shrink-0"
                  >
                    <span
                      className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                        isCompleted
                          ? 'bg-[#3D5A4C] dark:bg-[#4E7461] border-[#3D5A4C] dark:border-[#4E7461] text-white'
                          : isNext
                            ? 'border-[#3D5A4C] dark:border-[#6F9E86] bg-white dark:bg-[#1A211D]'
                            : 'border-[#C9D0C6] dark:border-[#3D4B42] bg-white dark:bg-[#1A211D]'
                      }`}
                    >
                      {isCompleted && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPraiseSheet(idx, slotVerse)}
                    className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-3 text-left py-1"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-medium tabular-nums ${
                            isCompleted
                              ? 'text-[#5A655E] dark:text-[#849188] line-through'
                              : 'text-[#1C2420] dark:text-[#ECEFE9]'
                          }`}
                        >
                          {formatTime12h(time)}
                        </span>
                        <span className="text-xs text-[#5A655E] dark:text-[#9BA89F] truncate">
                          · {watchName}
                        </span>
                      </div>
                      <p className="flex items-center gap-1 text-xs text-[#5A655E] dark:text-[#9BA89F] truncate mt-0.5">
                        {slotVerse.isCustom && (
                          <Bookmark
                            aria-label="Custom verse"
                            className="w-3 h-3 text-[#3D5A4C] dark:text-[#86B09A] fill-[#3D5A4C]/20 dark:fill-[#86B09A]/20 shrink-0"
                          />
                        )}
                        <span className="truncate">
                          {slotVerse.reference}
                          {slotVerse.isCustom ? ' · Custom' : ''}
                          {isNext
                            ? nextSlot.minutesUntil <= 0
                              ? ' · Current watch'
                              : ' · Up next'
                            : isPast
                              ? ' · Ready whenever you are'
                              : ''}
                        </span>
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8C968F] dark:text-[#748279] shrink-0" />
                  </button>
                </div>
              );
            })}

            {totalEnabled === 0 && (
              <div className="p-8 text-center">
                <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] mb-3">
                  All daily watches are currently paused.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('schedule')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570]"
                >
                  Enable Daily Watches
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
