import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Bookmark,
  BookMarked,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { getPraiseVerses } from '../data/verses';
import type { ApiBiblePassagesState } from '../hooks/useApiBiblePassages';
import type { EsvPassagesState } from '../hooks/useEsvPassages';
import {
  BIBLE_VERSIONS,
  ESV_COPYRIGHT_NOTICE,
  PRAISE_THEMES,
  type BibleVersion,
  type CustomVerseInput,
  type PraiseTheme,
  type PraiseVerse,
  type UserSettings,
} from '../types';
import { isApiBibleVersion, lookupLiveApiBibleReference } from '../utils/apiBible';
import { lookupPublicDomainVerse } from '../utils/bibleLookup';
import { lookupLiveEsvReference } from '../utils/esvApi';
import { formatTime12h } from '../utils/schedule';
import type { ThemePreference } from '../hooks/useTheme';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeSegmentedControl } from './ThemeToggle';

export type AccountSection = 'profile' | 'library' | 'schedule';

interface SettingsViewProps {
  user: User | null;
  isSigningIn: boolean;
  authError: string | null;
  settings: UserSettings;
  esv: EsvPassagesState;
  apiBible: ApiBiblePassagesState;
  libraryVerses: PraiseVerse[];
  hiddenCount: number;
  activeSection: AccountSection;
  onSectionChange: (section: AccountSection) => void;
  themePreference: ThemePreference;
  onThemePreferenceChange: (next: ThemePreference) => void;
  scheduleContent: React.ReactNode;
  onUpdateSettings: (next: UserSettings) => Promise<void>;
  onAddCustomVerse: (input: CustomVerseInput) => Promise<PraiseVerse | null>;
  onDeleteCustomVerse: (verseId: string) => Promise<void>;
  onHideDefaultVerse: (verseId: string) => Promise<void>;
  onRestoreDefaultVerses: () => Promise<void>;
  onUpdateVersePrompt: (verseId: string, prompt: string, isCustom: boolean) => Promise<void>;
  onResetDefaultVersePrompt: (verseId: string) => Promise<void>;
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
  apiBible,
  libraryVerses,
  hiddenCount,
  activeSection,
  onSectionChange,
  themePreference,
  onThemePreferenceChange,
  scheduleContent,
  onUpdateSettings,
  onAddCustomVerse,
  onDeleteCustomVerse,
  onHideDefaultVerse,
  onRestoreDefaultVerses,
  onUpdateVersePrompt,
  onResetDefaultVersePrompt,
  onSignIn,
  onSignOut,
  onReflectOnVerse,
  onOpenSchedule,
}) => {
  const [libraryFilter, setLibraryFilter] = useState<'All' | 'Custom' | PraiseTheme>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [referenceInput, setReferenceInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [esvPreviewNote, setEsvPreviewNote] = useState<string | null>(null);
  const [pulledVerse, setPulledVerse] = useState<{
    reference: string;
    webText: string;
    kjvText: string;
    esvText?: string;
    apiBibleVersion?: BibleVersion;
    apiBibleText?: string;
    apiBibleCopyright?: string;
  } | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [customTheme, setCustomTheme] = useState<PraiseTheme>('Gratitude');
  const [customTimeOfDay, setCustomTimeOfDay] = useState<PraiseVerse['timeOfDay']>('any');
  const [isSavingVerse, setIsSavingVerse] = useState(false);
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  const [editingPromptValue, setEditingPromptValue] = useState('');
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);

  const activeVersion: BibleVersion = settings.bibleVersion ?? 'WEB';
  const activeVersionInfo =
    BIBLE_VERSIONS.find((v) => v.id === activeVersion) ?? BIBLE_VERSIONS[0];

  const activeIsApiBible = isApiBibleVersion(activeVersion);
  const isEsvLive = activeVersion === 'ESV' && esv.status === 'ready';
  const isApiBibleLive = activeIsApiBible && apiBible.status === 'ready';
  const activeLivePassages = activeIsApiBible ? apiBible.passages : esv.passages;

  const allLibraryVerses = getPraiseVerses(activeVersion, activeLivePassages, libraryVerses);
  const customLibraryVerses = allLibraryVerses.filter((v) => v.isCustom);
  const defaultLibraryVerses = allLibraryVerses.filter((v) => !v.isCustom);
  const customCount = customLibraryVerses.length;
  const verses = allLibraryVerses.filter((v) => {
    if (libraryFilter === 'All') return true;
    if (libraryFilter === 'Custom') return Boolean(v.isCustom);
    return v.theme === libraryFilter;
  });

  const handleSelectBibleVersion = (nextVersion: BibleVersion) => {
    if (nextVersion === activeVersion) return;
    void onUpdateSettings({
      ...settings,
      bibleVersion: nextVersion,
    });
  };

  const handleStartEditPrompt = (verse: PraiseVerse) => {
    setEditingPromptId(verse.id);
    setEditingPromptValue(verse.prompt);
  };

  const handleCancelEditPrompt = () => {
    setEditingPromptId(null);
    setEditingPromptValue('');
  };

  const handleSavePrompt = async (verse: PraiseVerse) => {
    const cleaned = editingPromptValue.trim();
    if (!cleaned || isSavingPrompt) return;
    setIsSavingPrompt(true);
    try {
      await onUpdateVersePrompt(verse.id, cleaned, Boolean(verse.isCustom));
      setEditingPromptId(null);
      setEditingPromptValue('');
    } finally {
      setIsSavingPrompt(false);
    }
  };

  const handleResetPrompt = async (verse: PraiseVerse) => {
    if (isSavingPrompt) return;
    setIsSavingPrompt(true);
    try {
      await onResetDefaultVersePrompt(verse.id);
      setEditingPromptId(null);
      setEditingPromptValue('');
    } finally {
      setIsSavingPrompt(false);
    }
  };

  const renderVerseCard = (verse: PraiseVerse) => {
    const isCustom = Boolean(verse.isCustom);
    const isEditing = editingPromptId === verse.id;

    return (
      <article
        key={verse.id}
        className={
          isCustom
            ? 'rounded-2xl bg-[#F4F7F3] dark:bg-[#19241E] border border-[#C6D2C9] dark:border-[#344A3D] border-l-4 border-l-[#3D5A4C] dark:border-l-[#6F9E86] p-5 flex flex-col justify-between gap-4 hover:bg-[#EFF4EE] dark:hover:bg-[#1E2B24] hover:border-[#A9BBAD] dark:hover:border-[#425C4D] hover:border-l-[#2F483C] dark:hover:border-l-[#86B09A] transition-colors'
            : 'rounded-2xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-5 flex flex-col justify-between gap-4 hover:border-[#C9D0C6] dark:hover:border-[#3D4B42] transition-colors'
        }
      >
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            {isCustom ? (
              <div className="space-y-1 pt-0.5 min-w-0">
                <p className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase text-[#3D5A4C] dark:text-[#86B09A]">
                  <Bookmark className="w-3 h-3 fill-[#3D5A4C]/20 dark:fill-[#86B09A]/20" />
                  Custom
                </p>
                <p className="text-xs text-[#4A5951] dark:text-[#A4B5AA] leading-relaxed">
                  {verse.reference} · {verse.theme} · {verse.version ?? 'WEB'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] leading-relaxed pt-1 min-w-0">
                {verse.reference} · {verse.theme} · {verse.version ?? 'WEB'}
              </p>
            )}

            <div className="flex items-center gap-0.5 -mr-1.5 -mt-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  isEditing ? handleCancelEditPrompt() : handleStartEditPrompt(verse)
                }
                aria-label={`Edit prompt for ${verse.reference}`}
                title="Edit prompt"
                className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                  isEditing
                    ? 'text-[#3D5A4C] dark:text-[#86B09A] bg-[#E8EFE9] dark:bg-[#24322A]'
                    : isCustom
                      ? 'text-[#6B7A71] dark:text-[#8FA095] hover:text-[#3D5A4C] dark:hover:text-[#86B09A] hover:bg-[#E4ECE5] dark:hover:bg-[#24322A]'
                      : 'text-[#7D8881] dark:text-[#8E9B92] hover:text-[#3D5A4C] dark:hover:text-[#86B09A] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26]'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isCustom) {
                    if (customCount <= 1 && libraryFilter === 'Custom') {
                      setLibraryFilter('All');
                    }
                    void onDeleteCustomVerse(verse.id);
                  } else {
                    void onHideDefaultVerse(verse.id);
                  }
                }}
                aria-label={`Remove ${verse.reference}`}
                title={isCustom ? 'Delete custom verse' : 'Remove from library'}
                className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:text-[#8E3B36] dark:hover:text-[#E5A39E] hover:bg-[#FAF4F3] dark:hover:bg-[#2B1D1B] transition-colors ${
                  isCustom ? 'text-[#6B7A71] dark:text-[#8FA095]' : 'text-[#7D8881] dark:text-[#8E9B92]'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onReflectOnVerse(verse)}
            className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3D5A4C]/30 dark:focus-visible:ring-[#6F9E86]/45 rounded-lg"
          >
            <p className="font-scripture text-xl leading-snug text-[#1C2420] dark:text-[#ECEFE9]">
              &ldquo;{verse.text}&rdquo;
            </p>
          </button>

          {isEditing ? (
            <div
              className={`space-y-2.5 border-t pt-3 ${
                isCustom
                  ? 'border-[#DCE5DD] dark:border-[#2C3F34]'
                  : 'border-[#ECEFE9] dark:border-[#26302A]'
              }`}
            >
              <label htmlFor={`edit-prompt-${verse.id}`} className="sr-only">
                Prompt for {verse.reference}
              </label>
              <textarea
                id={`edit-prompt-${verse.id}`}
                rows={3}
                maxLength={300}
                value={editingPromptValue}
                onChange={(e) => setEditingPromptValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    handleCancelEditPrompt();
                  }
                }}
                autoFocus
                placeholder="Write a personal gratitude or praise prompt..."
                className="w-full rounded-xl border border-[#C6D2C9] dark:border-[#344A3D] bg-white dark:bg-[#141A16] px-3 py-2 text-xs leading-relaxed text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6E7D73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86] resize-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] tabular-nums text-[#6A756E] dark:text-[#8E9B92]">
                  {editingPromptValue.length} / 300
                </span>
                <div className="flex items-center gap-1.5">
                  {!isCustom && verse.hasCustomPrompt && (
                    <button
                      type="button"
                      disabled={isSavingPrompt}
                      onClick={() => void handleResetPrompt(verse)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] disabled:opacity-45 transition-colors"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCancelEditPrompt}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!editingPromptValue.trim() || isSavingPrompt}
                    onClick={() => void handleSavePrompt(verse)}
                    className="min-h-[32px] px-3 py-1 rounded-lg bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-[11px] font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-45 transition-colors"
                  >
                    {isSavingPrompt ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onReflectOnVerse(verse)}
              className={`w-full text-left text-xs leading-relaxed border-t pt-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3D5A4C]/30 dark:focus-visible:ring-[#6F9E86]/45 rounded-b-lg ${
                isCustom
                  ? 'text-[#4F5D55] dark:text-[#A4B5AA] border-[#DCE5DD] dark:border-[#2C3F34]'
                  : 'text-[#5A655E] dark:text-[#9BA89F] border-[#ECEFE9] dark:border-[#26302A]'
              }`}
            >
              <span>{verse.prompt}</span>
              {!isCustom && verse.hasCustomPrompt && (
                <span className="block text-[10px] font-medium text-[#3D5A4C] dark:text-[#86B09A] mt-1">
                  Edited prompt
                </span>
              )}
            </button>
          )}
        </div>
      </article>
    );
  };

  const resetAddForm = () => {
    setReferenceInput('');
    setPulledVerse(null);
    setLookupError(null);
    setEsvPreviewNote(null);
    setCustomPrompt('');
    setCustomTheme('Gratitude');
    setCustomTimeOfDay('any');
  };

  const handlePullVerse = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = referenceInput.trim();
    if (!trimmed || isLookingUp) return;

    setIsLookingUp(true);
    setLookupError(null);
    setEsvPreviewNote(null);
    setPulledVerse(null);

    try {
      const publicPromise = lookupPublicDomainVerse(trimmed);
      const esvPromise =
        activeVersion === 'ESV' ? lookupLiveEsvReference(trimmed) : Promise.resolve(null);
      const apiBiblePromise = isApiBibleVersion(activeVersion)
        ? lookupLiveApiBibleReference(activeVersion, trimmed)
        : Promise.resolve(null);

      const [publicResult, esvResult, apiBibleResult] = await Promise.all([
        publicPromise,
        esvPromise,
        apiBiblePromise,
      ]);

      if (!publicResult.ok) {
        setLookupError(publicResult.error);
        return;
      }

      let esvText: string | undefined;
      if (activeVersion === 'ESV' && esvResult) {
        if (esvResult.ok) {
          esvText = esvResult.text;
        } else {
          setEsvPreviewNote(
            'Live ESV® preview is unavailable right now — showing WEB text. ESV® will load automatically when connected.',
          );
        }
      }

      let apiBibleText: string | undefined;
      let apiBibleCopyright: string | undefined;
      if (isApiBibleVersion(activeVersion) && apiBibleResult) {
        if (apiBibleResult.ok) {
          apiBibleText = apiBibleResult.text;
          apiBibleCopyright = apiBibleResult.copyright;
        } else {
          setEsvPreviewNote(
            `Live ${activeVersion} preview is unavailable right now — showing WEB text. ${activeVersion} will load automatically when connected.`,
          );
        }
      }

      setPulledVerse({
        reference: publicResult.reference,
        webText: publicResult.webText,
        kjvText: publicResult.kjvText,
        esvText,
        apiBibleVersion: isApiBibleVersion(activeVersion) ? activeVersion : undefined,
        apiBibleText,
        apiBibleCopyright,
      });
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleSaveCustomVerse = async () => {
    if (!pulledVerse || isSavingVerse) return;
    setIsSavingVerse(true);
    try {
      await onAddCustomVerse({
        reference: pulledVerse.reference,
        text: pulledVerse.webText,
        kjvText: pulledVerse.kjvText,
        prompt: customPrompt.trim(),
        theme: customTheme,
        timeOfDay: customTimeOfDay,
      });
      resetAddForm();
      setShowAddForm(false);
      setLibraryFilter('All');
    } finally {
      setIsSavingVerse(false);
    }
  };

  const hasLiveApiBiblePreview = Boolean(
    pulledVerse &&
      activeIsApiBible &&
      pulledVerse.apiBibleVersion === activeVersion &&
      pulledVerse.apiBibleText,
  );
  const previewText = pulledVerse
    ? activeVersion === 'ESV' && pulledVerse.esvText
      ? pulledVerse.esvText
      : hasLiveApiBiblePreview && pulledVerse.apiBibleText
        ? pulledVerse.apiBibleText
        : activeVersion === 'KJV'
          ? pulledVerse.kjvText
          : pulledVerse.webText
    : '';
  const previewVersionLabel: BibleVersion =
    pulledVerse && activeVersion === 'ESV' && pulledVerse.esvText
      ? 'ESV'
      : hasLiveApiBiblePreview
        ? activeVersion
        : activeVersion === 'KJV'
          ? 'KJV'
          : 'WEB';

  const initials = (user?.displayName || user?.email || 'U')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Top Account Sub-Navigation Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E3E6E0] dark:border-[#26302A] pb-5">
        <div>
          <h1 className="font-scripture text-3xl font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
            {activeSection === 'schedule'
              ? 'Schedule & Alerts'
              : activeSection === 'library'
                ? 'Library'
                : 'Account'}
          </h1>
          <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] mt-1">
            {activeSection === 'schedule'
              ? 'Tailor your daily praise times, reminders, and calendar export.'
              : activeSection === 'library'
                ? 'Choose your Bible translation and curate your Scripture praise library.'
                : 'Manage your profile, appearance, and iPhone app.'}
          </p>
        </div>

        <div
          className="inline-flex items-center rounded-xl bg-[#ECEFE9] dark:bg-[#1A211D] border border-transparent dark:border-[#2C3630] p-1 gap-1 self-start sm:self-auto"
          role="tablist"
          aria-label="Account sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'profile'}
            onClick={() => onSectionChange('profile')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeSection === 'profile'
                ? 'bg-white dark:bg-[#242F28] text-[#1C2420] dark:text-[#ECEFE9] shadow-xs'
                : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
            }`}
          >
            Profile
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'schedule'}
            onClick={() => onSectionChange('schedule')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeSection === 'schedule'
                ? 'bg-white dark:bg-[#242F28] text-[#1C2420] dark:text-[#ECEFE9] shadow-xs'
                : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
            }`}
          >
            Schedule &amp; Alerts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'library'}
            onClick={() => onSectionChange('library')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeSection === 'library'
                ? 'bg-white dark:bg-[#242F28] text-[#1C2420] dark:text-[#ECEFE9] shadow-xs'
                : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
            }`}
          >
            Library
          </button>
        </div>
      </div>

      {activeSection === 'schedule' && scheduleContent}

      {activeSection === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Account & Multi-User Profile Card */}
            <section className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-6 space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#EFF2ED] dark:bg-[#222B26] flex items-center justify-center shrink-0">
                  <UserIcon className="w-5 h-5 text-[#3D5A4C] dark:text-[#86B09A]" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
                    Personal Account &amp; Sync
                  </h2>
                  <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] mt-1 leading-relaxed">
                    Each user has their own customized praise schedule, daily progress,
                    and private journal saved securely to their account.
                  </p>
                </div>
              </div>

              {authError && (
                <p className="text-xs text-[#8E3B36] dark:text-[#E5A39E] bg-[#FAF4F3] dark:bg-[#2B1D1B] border border-[#E6CFCB] dark:border-[#523431] rounded-xl px-4 py-2.5">
                  {authError}
                </p>
              )}

              {user ? (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#F7F8F6] dark:bg-[#141A16] border border-[#E3E6E0] dark:border-[#2C3630] p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {user.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.displayName || 'Account avatar'}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#DCE0D8] dark:border-[#344039]"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9] truncate">
                          {user.displayName || 'Personal Account'}
                        </p>
                        <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] truncate">
                          {user.email}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onOpenSchedule}
                      className="text-xs font-medium text-[#3D5A4C] dark:text-[#86B09A] hover:underline whitespace-nowrap shrink-0 tabular-nums"
                    >
                      {settings.dailyCount}x / day · {formatTime12h(settings.wakeTime)}–{formatTime12h(settings.bedTime)}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={() => void onSignIn()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-xs font-medium text-[#1C2420] dark:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[#3D5A4C] dark:text-[#86B09A]" />
                      Switch Account
                    </button>
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap"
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
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-50 transition-colors"
                >
                  {isSigningIn ? 'Signing in...' : 'Sign Up / Sign In with Google'}
                </button>
              )}

              {/* Appearance Preference Row */}
              <div className="pt-4 border-t border-[#ECEFE9] dark:border-[#26302A] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                    Appearance
                  </p>
                  <p className="text-xs text-[#5A655E] dark:text-[#9BA89F]">
                    Light, calm evening dark, or match your device
                  </p>
                </div>
                <ThemeSegmentedControl
                  preference={themePreference}
                  onChange={onThemePreferenceChange}
                />
              </div>
            </section>

            {/* iPhone Home Screen Card */}
            <section className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-6 space-y-5 flex flex-col justify-between">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#EFF2ED] dark:bg-[#222B26] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-[#3D5A4C] dark:text-[#86B09A]" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
                    Use as an iPhone App
                  </h2>
                  <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] mt-1 leading-relaxed">
                    Install Seven Times onto your iPhone Home Screen from Safari for a
                    distraction-free sanctuary view, offline verses, and iOS notifications.
                  </p>
                </div>
              </div>

              <div>
                <PWAInstallButton variant="card" />
              </div>
            </section>
          </div>
      )}

      {activeSection === 'library' && (
          <section className="space-y-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <BookMarked className="w-5 h-5 text-[#3D5A4C] dark:text-[#86B09A] shrink-0" />
                  <div>
                    <h2 className="font-scripture text-2xl font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
                      Scripture Praise Library
                    </h2>
                    <p className="text-xs text-[#5A655E] dark:text-[#9BA89F]">
                      Select any verse to pause and write a gratitude reflection.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      className="inline-flex flex-wrap items-center rounded-xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-1 gap-0.5"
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
                                ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                                : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#F3F5F2] dark:hover:bg-[#222B26]'
                            }`}
                          >
                            {version.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm((open) => {
                          if (open) resetAddForm();
                          return !open;
                        });
                      }}
                      aria-expanded={showAddForm}
                      className={`inline-flex items-center gap-1.5 min-h-[46px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        showAddForm
                          ? 'bg-[#EFF2ED] dark:bg-[#222B26] text-[#1C2420] dark:text-[#ECEFE9] border border-[#DCE0D8] dark:border-[#344039]'
                          : 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white hover:bg-[#2F483C] dark:hover:bg-[#5B8570]'
                      }`}
                    >
                      {showAddForm ? (
                        <>
                          <X className="w-3.5 h-3.5" />
                          Close
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          Add Verse
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-[#5A655E] dark:text-[#9BA89F]">
                    {activeVersionInfo.fullName} · {activeVersionInfo.description}
                  </p>
                </div>
              </div>

              {showAddForm && (
                <div className="rounded-2xl bg-white dark:bg-[#1A211D] border border-[#DCE0D8] dark:border-[#344039] p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
                      Add a Custom Verse
                    </h3>
                    <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5">
                      Enter a Scripture reference and we&apos;ll pull the verse text automatically.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => void handlePullVerse(e)}
                    className="flex flex-col sm:flex-row gap-2.5"
                  >
                    <label htmlFor="custom-verse-ref" className="sr-only">
                      Scripture reference
                    </label>
                    <input
                      id="custom-verse-ref"
                      type="text"
                      maxLength={80}
                      value={referenceInput}
                      onChange={(e) => {
                        setReferenceInput(e.target.value);
                        if (pulledVerse) setPulledVerse(null);
                        if (lookupError) setLookupError(null);
                      }}
                      placeholder="e.g., Psalm 23:1-2 or Romans 8:28"
                      className="flex-1 min-h-[44px] rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-4 py-2.5 text-sm text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6E7D73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
                    />
                    <button
                      type="submit"
                      disabled={!referenceInput.trim() || isLookingUp}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
                    >
                      {isLookingUp ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Pulling...
                        </>
                      ) : (
                        <>
                          <Search className="w-3.5 h-3.5" />
                          Pull Verse
                        </>
                      )}
                    </button>
                  </form>

                  {lookupError && (
                    <p className="text-xs text-[#8E3B36] dark:text-[#E5A39E] bg-[#FAF4F3] dark:bg-[#2B1D1B] border border-[#E6CFCB] dark:border-[#523431] rounded-xl px-4 py-2.5">
                      {lookupError}
                    </p>
                  )}

                  {esvPreviewNote && (
                    <p className="text-xs text-[#5C492B] dark:text-[#DEC9A4] bg-[#FAF6F0] dark:bg-[#292319] border border-[#E6DAC7] dark:border-[#4C3F2D] rounded-xl px-4 py-2.5">
                      {esvPreviewNote}
                    </p>
                  )}

                  {pulledVerse && (
                    <div className="space-y-4 pt-2 border-t border-[#ECEFE9] dark:border-[#26302A]">
                      <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#141A16] border border-[#E3E6E0] dark:border-[#2C3630] p-4 space-y-2">
                        <p className="text-xs text-[#5A655E] dark:text-[#9BA89F]">
                          {pulledVerse.reference} · {previewVersionLabel}
                        </p>
                        <p className="font-scripture text-xl leading-snug text-[#1C2420] dark:text-[#ECEFE9]">
                          &ldquo;{previewText}&rdquo;
                        </p>
                        {previewVersionLabel === 'ESV' && (
                          <p className="text-[11px] leading-relaxed text-[#6E7972] dark:text-[#849188]">
                            {ESV_COPYRIGHT_NOTICE}
                          </p>
                        )}
                        {isApiBibleVersion(previewVersionLabel) && pulledVerse.apiBibleCopyright && (
                          <p className="text-[11px] leading-relaxed text-[#6E7972] dark:text-[#849188]">
                            {pulledVerse.apiBibleCopyright}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="custom-verse-prompt"
                          className="block text-xs font-medium text-[#5A655E] dark:text-[#9BA89F]"
                        >
                          Gratitude prompt (optional)
                        </label>
                        <input
                          id="custom-verse-prompt"
                          type="text"
                          maxLength={300}
                          value={customPrompt}
                          onChange={(e) => setCustomPrompt(e.target.value)}
                          placeholder="What does this verse invite you to thank or praise God for right now?"
                          className="w-full min-h-[44px] rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-4 py-2.5 text-sm text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6E7D73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label
                            htmlFor="custom-verse-theme"
                            className="block text-xs font-medium text-[#5A655E] dark:text-[#9BA89F]"
                          >
                            Theme
                          </label>
                          <select
                            id="custom-verse-theme"
                            value={customTheme}
                            onChange={(e) => setCustomTheme(e.target.value as PraiseTheme)}
                            className="w-full min-h-[44px] rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-3 py-2 text-sm text-[#1C2420] dark:text-[#ECEFE9] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
                          >
                            {PRAISE_THEMES.map((theme) => (
                              <option key={theme} value={theme}>
                                {theme}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="custom-verse-time"
                            className="block text-xs font-medium text-[#5A655E] dark:text-[#9BA89F]"
                          >
                            Best time of day
                          </label>
                          <select
                            id="custom-verse-time"
                            value={customTimeOfDay}
                            onChange={(e) =>
                              setCustomTimeOfDay(e.target.value as PraiseVerse['timeOfDay'])
                            }
                            className="w-full min-h-[44px] rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-3 py-2 text-sm text-[#1C2420] dark:text-[#ECEFE9] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
                          >
                            <option value="any">Any time</option>
                            <option value="morning">Morning</option>
                            <option value="midday">Midday</option>
                            <option value="evening">Evening</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={isSavingVerse}
                          onClick={() => void handleSaveCustomVerse()}
                          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-45 transition-colors whitespace-nowrap"
                        >
                          {isSavingVerse ? 'Saving...' : 'Save to Library'}
                        </button>
                        <button
                          type="button"
                          onClick={resetAddForm}
                          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeVersion === 'ESV' && esv.status === 'loading' && (
                <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] bg-[#F3F5F2] dark:bg-[#1E2621] border border-[#E3E6E0] dark:border-[#2C3630] rounded-xl px-4 py-2.5">
                  Loading live ESV® passages from api.esv.org...
                </p>
              )}

              {activeVersion === 'ESV' &&
                (esv.status === 'unconfigured' || esv.status === 'error') && (
                  <div className="rounded-xl bg-[#FAF6F0] dark:bg-[#292319] border border-[#E6DAC7] dark:border-[#4C3F2D] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#5C492B] dark:text-[#DEC9A4] leading-relaxed">
                      {esv.error ??
                        'Live ESV® passages are not connected yet.'}{' '}
                      Showing WEB text until ESV® connects.
                    </p>
                    <button
                      type="button"
                      onClick={() => void esv.retry()}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white dark:bg-[#1A211D] border border-[#DECFAF] dark:border-[#5D4C35] text-xs font-medium text-[#5C492B] dark:text-[#DEC9A4] hover:bg-[#F5EFE4] dark:hover:bg-[#332B1F] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      Retry
                    </button>
                  </div>
                )}

              {activeIsApiBible && apiBible.status === 'loading' && (
                <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] bg-[#F3F5F2] dark:bg-[#1E2621] border border-[#E3E6E0] dark:border-[#2C3630] rounded-xl px-4 py-2.5">
                  Loading live {activeVersion} passages from API.Bible...
                </p>
              )}

              {activeIsApiBible &&
                (apiBible.status === 'unconfigured' || apiBible.status === 'error') && (
                  <div className="rounded-xl bg-[#FAF6F0] dark:bg-[#292319] border border-[#E6DAC7] dark:border-[#4C3F2D] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#5C492B] dark:text-[#DEC9A4] leading-relaxed">
                      {apiBible.error ??
                        `Live ${activeVersion} passages are not connected yet. Add API_BIBLE_KEY as a Secret on seven-times-push-worker and enable ${activeVersion} in API.Bible.`}{' '}
                      Showing WEB text until {activeVersion} connects.
                    </p>
                    <button
                      type="button"
                      onClick={() => void apiBible.retry()}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white dark:bg-[#1A211D] border border-[#DECFAF] dark:border-[#5D4C35] text-xs font-medium text-[#5C492B] dark:text-[#DEC9A4] hover:bg-[#F5EFE4] dark:hover:bg-[#332B1F] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      Retry
                    </button>
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0"
                  role="group"
                  aria-label="Filter verses by theme"
                >
                  <button
                    type="button"
                    onClick={() => setLibraryFilter('All')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      libraryFilter === 'All'
                        ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                        : 'bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
                    }`}
                  >
                    All
                  </button>
                  {customCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setLibraryFilter('Custom')}
                      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        libraryFilter === 'Custom'
                          ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                          : 'bg-[#EEF3EE] dark:bg-[#1D2A22] border border-[#C6D2C9] dark:border-[#344A3D] text-[#2F483C] dark:text-[#9BC1AC] hover:bg-[#E4ECE5] dark:hover:bg-[#24342B]'
                      }`}
                    >
                      <Bookmark className="w-3 h-3" />
                      Custom ({customCount})
                    </button>
                  )}
                  {PRAISE_THEMES.map((theme) => (
                    <button
                      key={theme}
                      type="button"
                      onClick={() => setLibraryFilter(theme)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        libraryFilter === theme
                          ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                          : 'bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
                      }`}
                    >
                      {theme}
                    </button>
                  ))}
                </div>

                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void onRestoreDefaultVerses()}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-xs font-medium text-[#3D5A4C] dark:text-[#86B09A] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore defaults ({hiddenCount} hidden)
                  </button>
                )}
              </div>
            </div>

            {allLibraryVerses.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-8 text-center space-y-4">
                <p className="text-sm text-[#5A655E] dark:text-[#9BA89F]">
                  Your Scripture Praise Library is currently empty. Add a custom verse or restore the built-in passages.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(true)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Verse
                  </button>
                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void onRestoreDefaultVerses()}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-xs font-medium text-[#1C2420] dark:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#3D5A4C] dark:text-[#86B09A]" />
                      Restore defaults ({hiddenCount})
                    </button>
                  )}
                </div>
              </div>
            ) : verses.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-6 text-center">
                <p className="text-sm text-[#5A655E] dark:text-[#9BA89F]">
                  {libraryFilter === 'Custom'
                    ? 'You haven’t added any custom verses yet.'
                    : `No verses under ${libraryFilter} yet.`}
                </p>
              </div>
            ) : libraryFilter === 'All' && customCount > 0 ? (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#2F483C] dark:text-[#9BC1AC]">
                    <Bookmark className="w-3.5 h-3.5 fill-[#3D5A4C]/15 dark:fill-[#86B09A]/20" />
                    <span>Your Custom Verses</span>
                    <span className="text-[#5A655E] dark:text-[#9BA89F] font-normal tabular-nums">
                      · {customCount} added
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {customLibraryVerses.map(renderVerseCard)}
                  </div>
                </div>

                {defaultLibraryVerses.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-[#E3E6E0] dark:border-[#26302A]">
                    <p className="text-xs font-medium text-[#5A655E] dark:text-[#9BA89F]">
                      Built-in Library
                      <span className="font-normal tabular-nums">
                        {' '}· {defaultLibraryVerses.length} verses
                      </span>
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {defaultLibraryVerses.map(renderVerseCard)}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {verses.map(renderVerseCard)}
              </div>
            )}

            {isEsvLive && (
              <p className="text-[11px] leading-relaxed text-[#5A655E] dark:text-[#849188] pt-1">
                {ESV_COPYRIGHT_NOTICE}
              </p>
            )}
            {isApiBibleLive && apiBible.copyright && (
              <p className="text-[11px] leading-relaxed text-[#5A655E] dark:text-[#849188] pt-1">
                {apiBible.copyright}
              </p>
            )}
          </section>
      )}
    </div>
  );
};
