import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import {
  PRAISE_THEMES,
  type JournalEntry,
  type JournalEntryType,
  type PraiseTheme,
  type PrayerStatus,
} from '../types';
import { formatDateDisplay } from '../utils/schedule';

interface JournalViewProps {
  entries: JournalEntry[];
  onOpenNewReflection: () => void;
  onOpenPrayers: () => void;
  onUpdateEntry: (
    entryId: string,
    updates: {
      content?: string;
      theme?: PraiseTheme;
      entryType?: JournalEntryType;
      prayerStatus?: PrayerStatus | null;
      answeredNote?: string | null;
      answeredDateKey?: string | null;
    },
  ) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

export const JournalView: React.FC<JournalViewProps> = ({
  entries,
  onOpenNewReflection,
  onOpenPrayers,
  onUpdateEntry,
  onDeleteEntry,
}) => {
  const [search, setSearch] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<'All' | PraiseTheme>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editTheme, setEditTheme] = useState<PraiseTheme>('Gratitude');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const praiseEntries = useMemo(
    () => entries.filter((entry) => entry.entryType !== 'prayer'),
    [entries],
  );
  const openPrayerCount = useMemo(
    () =>
      entries.filter((e) => e.entryType === 'prayer' && e.prayerStatus !== 'answered')
        .length,
    [entries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return praiseEntries.filter((entry) => {
      if (selectedTheme !== 'All' && entry.theme !== selectedTheme) {
        return false;
      }
      if (!q) return true;
      return (
        entry.content.toLowerCase().includes(q) ||
        entry.verseRef.toLowerCase().includes(q) ||
        entry.verseText.toLowerCase().includes(q)
      );
    });
  }, [praiseEntries, search, selectedTheme]);

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setEditContent(entry.content);
    setEditTheme(entry.theme);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (entryId: string) => {
    if (!editContent.trim() || isBusy) return;
    setIsBusy(true);
    try {
      await onUpdateEntry(entryId, {
        content: editContent.trim(),
        theme: editTheme,
      });
      setEditingId(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleMoveToPrayers = async (entry: JournalEntry) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await onUpdateEntry(entry.id, {
        entryType: 'prayer',
        prayerStatus: 'open',
      });
      setEditingId(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async (entryId: string) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await onDeleteEntry(entryId);
      setConfirmDeleteId(null);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-scripture text-3xl font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
            Praise &amp; Gratitude Journal
          </h1>
          <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] mt-1">
            A quiet record of thankfulness and daily reflections.
            {openPrayerCount > 0 && (
              <>
                {' '}·{' '}
                <button
                  type="button"
                  onClick={onOpenPrayers}
                  className="text-[#3D5A4C] dark:text-[#86B09A] font-medium hover:underline tabular-nums"
                >
                  {openPrayerCount} open {openPrayerCount === 1 ? 'prayer' : 'prayers'} in Prayers
                </button>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewReflection}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Reflection
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0"
          role="group"
          aria-label="Filter journal by theme"
        >
          {(['All', ...PRAISE_THEMES] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => setSelectedTheme(theme)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedTheme === theme
                  ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                  : 'text-[#5A655E] dark:text-[#9BA89F] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
              }`}
            >
              {theme}
            </button>
          ))}
        </div>

        <div className="relative md:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#7D8881] dark:text-[#6D7C73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search thoughts or verses..."
            aria-label="Search journal entries"
            className="w-full min-h-[40px] rounded-xl border border-[#DCE0D8] dark:border-[#2C3630] bg-[#F7F8F6] dark:bg-[#121714] pl-9 pr-3 py-2 text-sm text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6D7C73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/40 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
          />
        </div>
      </div>

      {/* Journal Entries List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-10 text-center max-w-2xl mx-auto">
          <h2 className="font-scripture text-2xl font-semibold text-[#1C2420] dark:text-[#ECEFE9] mb-2">
            {praiseEntries.length === 0
              ? 'Your journal is ready for its first entry'
              : 'No reflections match this filter'}
          </h2>
          <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] max-w-md mx-auto leading-relaxed mb-6">
            {praiseEntries.length === 0
              ? 'Each time you pause to praise God, you can capture a sentence of gratitude alongside the verse that spoke to you.'
              : 'Try clearing your search or choosing a different theme above.'}
          </p>
          {praiseEntries.length === 0 && (
            <button
              type="button"
              onClick={onOpenNewReflection}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors"
            >
              Write First Reflection
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((entry) => {
            const isEditing = editingId === entry.id;
            const timeLabel = new Date(entry.createdAtMs).toLocaleTimeString(
              'en-US',
              { hour: 'numeric', minute: '2-digit' },
            );

            return (
              <article
                key={entry.id}
                className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A655E] dark:text-[#9BA89F]">
                      <span>{formatDateDisplay(entry.dateKey)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{timeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#3D5A4C] dark:text-[#86B09A] font-medium">
                        {entry.theme}
                      </span>
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
                        <button
                          type="button"
                          onClick={() => startEdit(entry)}
                          aria-label="Edit reflection"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteId(
                              confirmDeleteId === entry.id ? null : entry.id,
                            )
                          }
                          aria-label="Delete reflection"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5A655E] dark:text-[#9BA89F] hover:text-[#8E3B36] dark:hover:text-[#E59B95] hover:bg-[#F7ECEB] dark:hover:bg-[#31201F] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {confirmDeleteId === entry.id && (
                    <div className="rounded-xl bg-[#FAF4F3] dark:bg-[#2A1D1C] border border-[#E6CFCB] dark:border-[#4E312E] p-3 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#6B2B27] dark:text-[#E8B1AC]">
                        Remove this journal reflection?
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium text-[#5A655E] dark:text-[#B8C4BC] hover:bg-white dark:hover:bg-[#222B26]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(entry.id)}
                          className="min-h-[36px] px-3 py-1 rounded-lg bg-[#8E3B36] text-white text-xs font-medium hover:bg-[#76302C]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}

                  {isEditing ? (
                    <div className="space-y-3">
                      <textarea
                        rows={4}
                        maxLength={4000}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full rounded-2xl border border-[#DCE0D8] dark:border-[#2C3630] bg-[#F7F8F6] dark:bg-[#121714] px-4 py-3 text-[15px] text-[#1C2420] dark:text-[#ECEFE9] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/40 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86] resize-none"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {PRAISE_THEMES.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setEditTheme(t)}
                            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium ${
                              editTheme === t
                                ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                                : 'bg-[#EFF2ED] dark:bg-[#222B26] text-[#5A655E] dark:text-[#A4B2A9]'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy || !editContent.trim()}
                            onClick={() => void handleSaveEdit(entry.id)}
                            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570]"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-[40px] px-4 py-2 rounded-xl border border-[#DCE0D8] dark:border-[#2C3630] text-xs font-medium text-[#5A655E] dark:text-[#A4B2A9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26]"
                          >
                            Cancel
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleMoveToPrayers(entry)}
                          className="text-xs font-medium text-[#3D5A4C] dark:text-[#86B09A] hover:underline whitespace-nowrap"
                        >
                          Move to Prayers
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[15px] leading-relaxed text-[#1C2420] dark:text-[#ECEFE9] whitespace-pre-wrap">
                      {entry.content}
                    </p>
                  )}
                </div>

                {/* Linked Scripture Footer */}
                <div className="pt-4 border-t border-[#ECEFE9] dark:border-[#26302A] space-y-1">
                  <p className="font-scripture italic text-lg leading-snug text-[#46514B] dark:text-[#C5D1C9]">
                    &ldquo;{entry.verseText}&rdquo;
                  </p>
                  <p className="text-xs font-medium text-[#5A655E] dark:text-[#9BA89F]">
                    {entry.verseRef}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
