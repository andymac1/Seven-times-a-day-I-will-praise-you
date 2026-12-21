import React, { useState } from 'react';
import { ArrowRightLeft, BookMarked, LogOut, Smartphone, User as UserIcon } from 'lucide-react';
import type { User } from 'firebase/auth';
import { getPraiseVerses } from '../data/verses';
import type { EsvPassagesState } from '../hooks/useEsvPassages';
import {
  BIBLE_VERSIONS,
  ESV_COPYRIGHT_NOTICE,
  PRAISE_THEMES,
  type BibleVersion,
  type PraiseTheme,
  type PraiseVerse,
  type UserSettings,
} from '../types';
import { formatTime12h } from '../utils/schedule';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: User | null;
  isSigningIn: boolean;
  authError: string | null;
  settings: UserSettings;
  esv: EsvPassagesState;
  onUpdateSettings: (next: UserSettings) => Promise<void>;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onReflectOnVerse: (verse: PraiseVerse) => void;
  onOpenSchedule: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  isSigningIn,
  authError,
  settings,
  esv,
  onUpdateSettings,
  onSignIn,
  onSignOut,
  onReflectOnVerse,
  onOpenSchedule,
}) => {
  const [libraryFilter, setLibraryFilter] = useState<'All' | PraiseTheme>('All');

  const activeVersion: BibleVersion = settings.bibleVersion ?? 'WEB';
  const activeVersionInfo =
    BIBLE_VERSIONS.find((v) => v.id === activeVersion) ?? BIBLE_VERSIONS[0];

  const isEsvLive = activeVersion === 'ESV' && esv.status === 'ready';

  const verses = getPraiseVerses(activeVersion, esv.passages).filter((v) =>
    libraryFilter === 'All' ? true : v.theme === libraryFilter,
  );

  const handleSelectBibleVersion = (nextVersion: BibleVersion) => {
    if (nextVersion === activeVersion) return;
    void onUpdateSettings({
      ...settings,
      bibleVersion: nextVersion,
    });
  };

  const initials = (user?.displayName || user?.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="space-y-8">
      {/* Top Grid: Personal Account & iPhone App Install */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account & Multi-User Profile Card */}
        <section className="rounded-3xl bg-white border border-[#E3E6E0] p-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#EFF2ED] flex items-center justify-center shrink-0">
              <UserIcon className="w-5 h-5 text-[#3D5A4C]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#1C2420]">
                Personal Account &amp; Sync
              </h2>
              <p className="text-sm text-[#5A655E] mt-1 leading-relaxed">
                Each user has their own customized praise schedule, daily progress,
                and private journal saved securely to their account.
              </p>
            </div>
          </div>

          {authError && (
            <p className="text-xs text-[#8E3B36] bg-[#FAF4F3] border border-[#E6CFCB] rounded-xl px-4 py-2.5">
              {authError}
            </p>
          )}

          {user ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#F7F8F6] border border-[#E3E6E0] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Account avatar'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#DCE0D8]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#3D5A4C] text-white text-sm font-medium flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1C2420] truncate">
                      {user.displayName || 'Personal Account'}
                    </p>
                    <p className="text-xs text-[#5A655E] truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenSchedule}
                  className="text-xs font-medium text-[#3D5A4C] hover:underline whitespace-nowrap shrink-0 tabular-nums"
                >
                  {settings.dailyCount}x / day · {formatTime12h(settings.wakeTime)}–{formatTime12h(settings.bedTime)}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE0D8] bg-white text-xs font-medium text-[#1C2420] hover:bg-[#EFF2ED] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#3D5A4C]" />
                  Switch Account
                </button>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE0D8] bg-white text-xs font-medium text-[#5A655E] hover:text-[#1C2420] hover:bg-[#EFF2ED] transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void onSignIn()}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] disabled:opacity-50 transition-colors"
            >
              {isSigningIn ? 'Signing in...' : 'Sign Up / Sign In with Google'}
            </button>
          )}
        </section>

        {/* iPhone Home Screen Card */}
        <section className="rounded-3xl bg-white border border-[#E3E6E0] p-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#EFF2ED] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-[#3D5A4C]" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#1C2420]">
                Use as an iPhone App
              </h2>
              <p className="text-sm text-[#5A655E] mt-1 leading-relaxed">
                Install Seven Times onto your iPhone Home Screen from Safari for a
                distraction-free sanctuary view, offline verses, and iOS notifications.
              </p>
            </div>
          </div>

          <PWAInstallButton variant="card" />
        </section>
      </div>

      {/* Scripture Praise Library */}
      <section className="space-y-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <BookMarked className="w-5 h-5 text-[#3D5A4C] shrink-0" />
              <div>
                <h2 className="font-scripture text-2xl font-semibold text-[#1C2420]">
                  Scripture Praise Library
                </h2>
                <p className="text-xs text-[#5A655E]">
                  Select any verse to pause and write a gratitude reflection.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1.5">
              <div
                className="inline-flex items-center rounded-xl bg-white border border-[#E3E6E0] p-1 gap-0.5 self-start sm:self-auto"
                role="group"
                aria-label="Bible translation"
              >
                {BIBLE_VERSIONS.map((version) => {
                  const isSelected = activeVersion === version.id;
                  return (
                    <button
                      key={version.id}
                      type="button"
                      onClick={() => handleSelectBibleVersion(version.id)}
                      aria-pressed={isSelected}
                      title={version.fullName}
                      className={`min-h-[38px] min-w-[48px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#3D5A4C] text-white'
                          : 'text-[#5A655E] hover:text-[#1C2420] hover:bg-[#F3F5F2]'
                      }`}
                    >
                      {version.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#5A655E]">
                {activeVersionInfo.fullName} · {activeVersionInfo.description}
              </p>
            </div>
          </div>

          {activeVersion === 'ESV' && esv.status === 'loading' && (
            <p className="text-xs text-[#5A655E] bg-[#F3F5F2] border border-[#E3E6E0] rounded-xl px-4 py-2.5">
              Loading live ESV® passages from api.esv.org...
            </p>
          )}

          {activeVersion === 'ESV' &&
            (esv.status === 'unconfigured' || esv.status === 'error') && (
              <div className="rounded-xl bg-[#FAF6F0] border border-[#E6DAC7] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#5C492B] leading-relaxed">
                  {esv.error ??
                    'Live ESV® passages are not connected yet.'}{' '}
                  Showing WEB text until ESV® connects.
                </p>
                <button
                  type="button"
                  onClick={() => void esv.retry()}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-[#DECFAF] text-xs font-medium text-[#5C492B] hover:bg-[#F5EFE4] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  Retry
                </button>
              </div>
            )}

          <div
            className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0"
            role="group"
            aria-label="Filter verses by theme"
          >
            {(['All', ...PRAISE_THEMES] as const).map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() => setLibraryFilter(theme)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  libraryFilter === theme
                    ? 'bg-[#3D5A4C] text-white'
                    : 'bg-white border border-[#E3E6E0] text-[#5A655E] hover:text-[#1C2420]'
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {verses.map((verse) => (
            <button
              key={verse.id}
              type="button"
              onClick={() => onReflectOnVerse(verse)}
              className="text-left rounded-2xl bg-white border border-[#E3E6E0] p-5 flex flex-col justify-between gap-4 hover:bg-[#FAFBF9] hover:border-[#C9D0C6] transition-colors"
            >
              <div className="space-y-2.5">
                <p className="text-xs text-[#5A655E]">
                  {verse.reference} · {verse.theme} · {verse.version ?? 'WEB'}
                </p>
                <p className="font-scripture text-xl leading-snug text-[#1C2420]">
                  &ldquo;{verse.text}&rdquo;
                </p>
              </div>
              <p className="text-xs text-[#5A655E] leading-relaxed border-t border-[#ECEFE9] pt-3">
                {verse.prompt}
              </p>
            </button>
          ))}
        </div>

        {isEsvLive && (
          <p className="text-[11px] leading-relaxed text-[#5A655E] pt-1">
            {ESV_COPYRIGHT_NOTICE}
          </p>
        )}
      </section>
    </div>
  );
};
