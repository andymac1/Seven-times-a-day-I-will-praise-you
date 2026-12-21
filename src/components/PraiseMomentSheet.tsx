import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { getVerseForSlot, getVerseInVersion } from '../data/verses';
import {
  ESV_COPYRIGHT_NOTICE,
  PRAISE_THEMES,
  type BibleVersion,
  type PraiseTheme,
  type PraiseVerse,
} from '../types';
import { formatTime12h, getLocalDateKey, getWatchLabel } from '../utils/schedule';

interface PraiseMomentSheetProps {
  isOpen: boolean;
  slotIndex: number;
  slotTime: string;
  totalSlots: number;
  bibleVersion: BibleVersion;
  esvPassages: Record<string, string>;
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
  }) => Promise<void>;
}

export const PraiseMomentSheet: React.FC<PraiseMomentSheetProps> = ({
  isOpen,
  slotIndex,
  slotTime,
  totalSlots,
  bibleVersion,
  esvPassages,
  initialVerse,
  isAlreadyCompleted,
  onClose,
  onMarkPraisedOnly,
  onSaveReflection,
}) => {
  const dateKey = getLocalDateKey();
  const [cycleOffset, setCycleOffset] = useState(0);
  const [content, setContent] = useState('');
  const [theme, setTheme] = useState<PraiseTheme>('Gratitude');
  const [isSaving, setIsSaving] = useState(false);

  const activeVerse =
    cycleOffset === 0 && initialVerse
      ? getVerseInVersion(initialVerse, bibleVersion, esvPassages)
      : getVerseForSlot(
          dateKey,
          Math.max(0, slotIndex),
          totalSlots,
          cycleOffset,
          bibleVersion,
          esvPassages,
        );
  const displayedVersion = activeVerse.version ?? 'WEB';

  useEffect(() => {
    if (isOpen) {
      setCycleOffset(0);
      setContent('');
      setTheme(initialVerse?.theme ?? 'Gratitude');
      setIsSaving(false);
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C2420]/50 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="praise-sheet-title"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white border border-[#E3E6E0] shadow-2xl">
        {/* Grab handle on mobile */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1.5 rounded-full bg-[#DCE0D8]" />
        </div>

        {/* Soothing botanical morning light banner */}
        <div className="relative h-32 sm:h-40 overflow-hidden sm:rounded-t-3xl bg-[#3D5A4C]">
          <img
            src="/src/assets/images/sanctuary_morning_light_1797254979880.jpg"
            alt="Soft morning light through olive branches on stone"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C2420]/80 via-[#1C2420]/35 to-transparent" />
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
            <p className="font-scripture text-2xl sm:text-[26px] leading-[1.35] text-[#1C2420]">
              &ldquo;{activeVerse.text}&rdquo;
            </p>
            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-sm font-medium text-[#3D5A4C]">
                {activeVerse.reference} · {displayedVersion}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCycleOffset((c) => c + 1);
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-[#5A655E] hover:text-[#1C2420] hover:bg-[#EFF2ED] transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Another verse
              </button>
            </div>
            {displayedVersion === 'ESV' && (
              <p className="text-[11px] leading-relaxed text-[#6E7972]">
                {ESV_COPYRIGHT_NOTICE}
              </p>
            )}
          </div>

          <hr className="border-[#E9ECE6]" />

          {/* Gratitude Prompt & Journal Input */}
          <div className="space-y-3">
            <label
              htmlFor="praise-journal-input"
              className="block text-sm font-medium text-[#1C2420] leading-relaxed"
            >
              {activeVerse.prompt}
            </label>
            <textarea
              id="praise-journal-input"
              rows={4}
              maxLength={4000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Optional: write a brief prayer, gratitude note, or praise thought..."
              className="w-full rounded-2xl border border-[#DCE0D8] bg-[#F7F8F6] px-4 py-3.5 text-[15px] text-[#1C2420] placeholder:text-[#7D8881] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 focus:border-[#3D5A4C] transition-colors resize-none"
            />
            <div className="flex items-center justify-between text-xs text-[#5A655E]">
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
                      ? 'bg-[#3D5A4C] text-white'
                      : 'bg-[#EFF2ED] text-[#5A655E] hover:text-[#1C2420]'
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
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              {isSaving ? (
                'Saving...'
              ) : slotIndex >= 0 ? (
                hasText ? (
                  'Save to Journal & Mark Praised'
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {isAlreadyCompleted ? 'Praised · Done' : 'Mark Praised'}
                  </>
                )
              ) : (
                'Save to Journal'
              )}
            </button>
            {slotIndex >= 0 && hasText && !isAlreadyCompleted && (
              <button
                type="button"
                onClick={() => void handleSilentPraise()}
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#DCE0D8] bg-white text-[#1C2420] text-sm font-medium hover:bg-[#EFF2ED] transition-colors whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4 text-[#3D5A4C]" />
                Mark Praised Only
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
