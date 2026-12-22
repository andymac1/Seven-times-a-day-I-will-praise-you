import React, { useEffect, useState } from 'react';
import { Bookmark, Check, Pencil, RefreshCw, X } from 'lucide-react';
import { getVerseForSlot, getVerseInVersion } from '../data/verses';
import {
  ESV_COPYRIGHT_NOTICE,
  PRAISE_THEMES,
  type BibleVersion,
  type JournalEntryType,
  type PraiseTheme,
  type PraiseVerse,
} from '../types';
import { isApiBibleVersion } from '../utils/apiBible';
import { formatTime12h, getLocalDateKey, getWatchLabel } from '../utils/schedule';

interface PraiseMomentSheetProps {
  isOpen: boolean;
  slotIndex: number;
  slotTime: string;
  totalSlots: number;
  bibleVersion: BibleVersion;
  esvPassages: Record<string, string>;
  liveCopyright?: string;
  libraryVerses: PraiseVerse[];
  initialVerse?: PraiseVerse;
  isAlreadyCompleted: boolean;
  onClose: () => void;
  onMarkPraisedOnly: (slotIndex: number) => Promise<void>;
  onSaveReflection: (input: {
    slotIndex: number;
    verseRef: string;
    verseText: string;
    prompt: string;
    content: string;
    theme: PraiseTheme;
    entryType?: JournalEntryType;
  }) => Promise<void>;
  onUpdateVersePrompt?: (verseId: string, prompt: string, isCustom: boolean) => Promise<void>;
  onResetDefaultVersePrompt?: (verseId: string) => Promise<void>;
}

export const PraiseMomentSheet: React.FC<PraiseMomentSheetProps> = ({
  isOpen,
  slotIndex,
  slotTime,
  totalSlots,
  bibleVersion,
  esvPassages,
  liveCopyright,
  libraryVerses,
  initialVerse,
  isAlreadyCompleted,
  onClose,
  onMarkPraisedOnly,
  onSaveReflection,
  onUpdateVersePrompt,
  onResetDefaultVersePrompt,
}) => {
  const dateKey = getLocalDateKey();
  const [cycleOffset, setCycleOffset] = useState(0);
  const [content, setContent] = useState('');
  const [theme, setTheme] = useState<PraiseTheme>('Gratitude');
  const [entryType, setEntryType] = useState<JournalEntryType>('praise');
  const [isSaving, setIsSaving] = useState(false);
  const [isEditingPrompt, setIsEditingPrompt] = useState(false);
  const [promptDraft, setPromptDraft] = useState('');
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);

  const syncedInitialVerse = initialVerse
    ? (libraryVerses.find((v) => v.id === initialVerse.id) ?? initialVerse)
    : undefined;

  const activeVerse =
    cycleOffset === 0 && syncedInitialVerse
      ? getVerseInVersion(syncedInitialVerse, bibleVersion, esvPassages)
      : getVerseForSlot(
          dateKey,
          Math.max(0, slotIndex),
          totalSlots,
          cycleOffset,
          bibleVersion,
          esvPassages,
          libraryVerses,
        );
  const displayedVersion = activeVerse.version ?? 'WEB';

  useEffect(() => {
    if (isOpen) {
      setCycleOffset(0);
      setContent('');
      setTheme(initialVerse?.theme ?? 'Gratitude');
      setEntryType('praise');
      setIsSaving(false);
      setIsEditingPrompt(false);
      setPromptDraft('');
      setIsSavingPrompt(false);
    }
  }, [isOpen, slotIndex, initialVerse]);

  if (!isOpen) return null;

  const watchLabel =
    slotIndex >= 0
      ? getWatchLabel(slotIndex, totalSlots, slotTime)
      : 'Quiet Reflection';

  const hasText = content.trim().length > 0;
  const canSubmit = !isSaving && (hasText || slotIndex >= 0);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setIsSaving(true);
    const trimmed = content.trim();
    const activeSlot = slotIndex;
    const verseSnapshot = activeVerse;
    const selectedTheme = theme;
    const selectedType = entryType;

    // Close immediately so the UI feels instant; Firestore syncs optimistically in the background.
    onClose();

    if (hasText) {
      void onSaveReflection({
        slotIndex: activeSlot,
        verseRef: `${verseSnapshot.reference} (${displayedVersion})`,
        verseText: verseSnapshot.text,
        prompt: verseSnapshot.prompt,
        content: trimmed,
        theme: selectedTheme,
        entryType: selectedType,
      }).catch(() => {
        // Store logs sync errors without trapping the user in the modal
      });
    }
    if (activeSlot >= 0) {
      void onMarkPraisedOnly(activeSlot).catch(() => {
        // Store logs sync errors without trapping the user in the modal
      });
    }
  };

  const handleSilentPraise = () => {
    if (isSaving) return;
    setIsSaving(true);
    const activeSlot = slotIndex;
    onClose();

    if (activeSlot >= 0) {
      void onMarkPraisedOnly(activeSlot).catch(() => {
        // Store logs sync errors without trapping the user in the modal
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C2420]/50 dark:bg-black/70 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="praise-sheet-title"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] shadow-2xl">
        {/* Grab handle on mobile */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1.5 rounded-full bg-[#DCE0D8] dark:bg-[#344039]" />
        </div>

        {/* Soothing botanical morning light banner */}
        <div className="relative h-32 sm:h-40 overflow-hidden sm:rounded-t-3xl bg-[#3D5A4C] dark:bg-[#1F2F27]">
          <img
            src="/src/assets/images/sanctuary_morning_light_1797254979880.jpg"
            alt="Soft morning light through olive branches on stone"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85 dark:brightness-85"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C2420]/80 via-[#1C2420]/35 to-transparent dark:from-[#0E1310]/88 dark:via-[#121714]/45" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reflection"
            className="absolute top-3 right-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 backdrop-blur-sm transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-6 right-6 text-white">
            <div className="flex items-center gap-2 text-xs text-white/85">
              <span>{watchLabel}</span>
              {slotIndex >= 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatTime12h(slotTime)}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{activeVerse.theme}</span>
            </div>
            <h2
              id="praise-sheet-title"
              className="font-scripture text-2xl font-semibold text-white mt-0.5"
            >
              Stop &amp; Praise
            </h2>
          </div>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="p-6 space-y-6">
          {/* Scripture Card */}
          <div className="space-y-3">
            <p className="font-scripture text-2xl sm:text-[26px] leading-[1.35] text-[#1C2420] dark:text-[#ECEFE9]">
              &ldquo;{activeVerse.text}&rdquo;
            </p>
            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="inline-flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#3D5A4C] dark:text-[#86B09A]">
                {activeVerse.isCustom && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase text-[#3D5A4C] dark:text-[#86B09A]">
                    <Bookmark className="w-3 h-3 fill-[#3D5A4C]/20 dark:fill-[#86B09A]/20" />
                    Custom
                    <span aria-hidden="true" className="font-normal text-[#8C968F] dark:text-[#66736B]">·</span>
                  </span>
                )}
                <span>
                  {activeVerse.reference} · {displayedVersion}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setCycleOffset((c) => c + 1);
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Another verse
              </button>
            </div>
            {(displayedVersion === 'ESV' ||
              (isApiBibleVersion(displayedVersion) && Boolean(liveCopyright))) && (
              <p className="text-[11px] leading-relaxed text-[#6E7972] dark:text-[#849188]">
                {displayedVersion === 'ESV' ? ESV_COPYRIGHT_NOTICE : liveCopyright}
              </p>
            )}
          </div>

          <hr className="border-[#E9ECE6] dark:border-[#26302A]" />

          {/* Gratitude Prompt & Journal Input */}
          <div className="space-y-3">
            {isEditingPrompt && onUpdateVersePrompt ? (
              <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#141A16] border border-[#DCE0D8] dark:border-[#344039] p-3 space-y-2.5">
                <label
                  htmlFor="sheet-prompt-editor"
                  className="block text-[11px] font-medium text-[#5A655E] dark:text-[#9BA89F]"
                >
                  Edit prompt for {activeVerse.reference}
                </label>
                <textarea
                  id="sheet-prompt-editor"
                  rows={2}
                  maxLength={300}
                  value={promptDraft}
                  onChange={(e) => setPromptDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsEditingPrompt(false);
                      setPromptDraft('');
                    }
                  }}
                  autoFocus
                  className="w-full rounded-lg border border-[#C6D2C9] dark:border-[#344A3D] bg-white dark:bg-[#1A211D] px-3 py-2 text-sm text-[#1C2420] dark:text-[#ECEFE9] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86] resize-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] tabular-nums text-[#6A756E] dark:text-[#8E9B92]">
                    {promptDraft.length} / 300
                  </span>
                  <div className="flex items-center gap-1.5">
                    {!activeVerse.isCustom &&
                      activeVerse.hasCustomPrompt &&
                      onResetDefaultVersePrompt && (
                        <button
                          type="button"
                          disabled={isSavingPrompt}
                          onClick={async () => {
                            setIsSavingPrompt(true);
                            try {
                              await onResetDefaultVersePrompt(activeVerse.id);
                              setIsEditingPrompt(false);
                              setPromptDraft('');
                            } finally {
                              setIsSavingPrompt(false);
                            }
                          }}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] disabled:opacity-45"
                        >
                          Reset
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingPrompt(false);
                        setPromptDraft('');
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!promptDraft.trim() || isSavingPrompt}
                      onClick={async () => {
                        const cleaned = promptDraft.trim();
                        if (!cleaned) return;
                        setIsSavingPrompt(true);
                        try {
                          await onUpdateVersePrompt(
                            activeVerse.id,
                            cleaned,
                            Boolean(activeVerse.isCustom),
                          );
                          setIsEditingPrompt(false);
                          setPromptDraft('');
                        } finally {
                          setIsSavingPrompt(false);
                        }
                      }}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-45"
                    >
                      {isSavingPrompt ? 'Saving...' : 'Save Prompt'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <label
                  htmlFor="praise-journal-input"
                  className="block text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9] leading-relaxed"
                >
                  {activeVerse.prompt}
                </label>
                {onUpdateVersePrompt && (
                  <button
                    type="button"
                    onClick={() => {
                      setPromptDraft(activeVerse.prompt);
                      setIsEditingPrompt(true);
                    }}
                    aria-label="Edit prompt"
                    title="Edit prompt"
                    className="min-h-[34px] min-w-[34px] -mr-1 -mt-1 flex items-center justify-center rounded-lg text-[#7D8881] dark:text-[#8E9B92] hover:text-[#3D5A4C] dark:hover:text-[#86B09A] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
            <div
              className="inline-flex items-center rounded-xl bg-[#F1F3EE] dark:bg-[#121714] border border-transparent dark:border-[#2C3630] p-1 gap-0.5"
              role="group"
              aria-label="Entry type"
            >
              <button
                type="button"
                aria-pressed={entryType === 'praise'}
                onClick={() => setEntryType('praise')}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  entryType === 'praise'
                    ? 'bg-white dark:bg-[#222B26] text-[#1C2420] dark:text-[#ECEFE9] shadow-xs'
                    : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
                }`}
              >
                Praise &amp; Gratitude
              </button>
              <button
                type="button"
                aria-pressed={entryType === 'prayer'}
                onClick={() => setEntryType('prayer')}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  entryType === 'prayer'
                    ? 'bg-white dark:bg-[#222B26] text-[#1C2420] dark:text-[#ECEFE9] shadow-xs'
                    : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
                }`}
              >
                Prayer Request
              </button>
            </div>
            <textarea
              id="praise-journal-input"
              rows={4}
              maxLength={4000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                entryType === 'prayer'
                  ? 'Write a prayer, burden, or request to revisit later and record how God answers...'
                  : 'Optional: write a brief prayer, gratitude note, or praise thought...'
              }
              className="w-full rounded-2xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-4 py-3.5 text-[15px] text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6E7D73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86] transition-colors resize-none"
            />
            <div className="flex items-center justify-between text-xs text-[#5A655E] dark:text-[#9BA89F]">
              <span>Theme</span>
              <span className="tabular-nums">{content.length} / 4000</span>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reflection theme">
              {PRAISE_THEMES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTheme(item)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    theme === item
                      ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                      : 'bg-[#EFF2ED] dark:bg-[#222B26] text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1 pb-safe">
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              {isSaving ? (
                'Saving...'
              ) : slotIndex >= 0 ? (
                hasText ? (
                  entryType === 'prayer'
                    ? 'Save Prayer & Mark Praised'
                    : 'Save to Journal & Mark Praised'
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {isAlreadyCompleted ? 'Praised · Done' : 'Mark Praised'}
                  </>
                )
              ) : entryType === 'prayer' ? (
                'Save Prayer Request'
              ) : (
                'Save to Journal'
              )}
            </button>
            {slotIndex >= 0 && hasText && !isAlreadyCompleted && (
              <button
                type="button"
                onClick={() => void handleSilentPraise()}
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-[#1C2420] dark:text-[#ECEFE9] text-sm font-medium hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4 text-[#3D5A4C] dark:text-[#86B09A]" />
                Mark Praised Only
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
