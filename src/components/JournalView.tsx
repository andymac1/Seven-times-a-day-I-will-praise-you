import React, { useMemo, useState } from 'react';
import { CheckCircle2, Edit3, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import {
  PRAISE_THEMES,
  type JournalEntry,
  type JournalEntryType,
  type PraiseTheme,
  type PrayerStatus,
} from '../types';
import { formatDateDisplay, getLocalDateKey } from '../utils/schedule';

type StatusFilter = 'All' | 'OpenPrayers' | 'Answered' | 'Praise';

interface JournalViewProps {
  entries: JournalEntry[];
  onOpenNewReflection: () => void;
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
  onUpdateEntry,
  onDeleteEntry,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [selectedTheme, setSelectedTheme] = useState<'All' | PraiseTheme>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editTheme, setEditTheme] = useState<PraiseTheme>('Gratitude');
  const [editType, setEditType] = useState<JournalEntryType>('praise');
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [answeredDraft, setAnsweredDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const openPrayerCount = useMemo(
    () =>
      entries.filter((e) => e.entryType === 'prayer' && e.prayerStatus !== 'answered')
        .length,
    [entries],
  );
  const answeredCount = useMemo(
    () =>
      entries.filter((e) => e.entryType === 'prayer' && e.prayerStatus === 'answered')
        .length,
    [entries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      const isPrayer = entry.entryType === 'prayer';
      const isAnswered = isPrayer && entry.prayerStatus === 'answered';
      if (statusFilter === 'OpenPrayers' && (!isPrayer || isAnswered)) {
        return false;
      }
      if (statusFilter === 'Answered' && !isAnswered) {
        return false;
      }
      if (statusFilter === 'Praise' && isPrayer) {
        return false;
      }
      if (selectedTheme !== 'All' && entry.theme !== selectedTheme) {
        return false;
      }
      if (!q) return true;
      return (
        entry.content.toLowerCase().includes(q) ||
        entry.verseRef.toLowerCase().includes(q) ||
        entry.verseText.toLowerCase().includes(q) ||
        (entry.answeredNote ?? '').toLowerCase().includes(q)
      );
    });
  }, [entries, search, selectedTheme, statusFilter]);

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setEditContent(entry.content);
    setEditTheme(entry.theme);
    setEditType(entry.entryType === 'prayer' ? 'prayer' : 'praise');
    setAnsweringId(null);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (entry: JournalEntry) => {
    if (!editContent.trim() || isBusy) return;
    setIsBusy(true);
    try {
      const wasPrayer = entry.entryType === 'prayer';
      if (editType === 'praise') {
        await onUpdateEntry(entry.id, {
          content: editContent.trim(),
          theme: editTheme,
          entryType: 'praise',
          prayerStatus: null,
          answeredNote: null,
          answeredDateKey: null,
        });
      } else {
        await onUpdateEntry(entry.id, {
          content: editContent.trim(),
          theme: editTheme,
          entryType: 'prayer',
          prayerStatus: wasPrayer ? (entry.prayerStatus ?? 'open') : 'open',
        });
      }
      setEditingId(null);
    } finally {
      setIsBusy(false);
    }
  };

  const startAnswer = (entry: JournalEntry) => {
    setAnsweringId(entry.id);
    setAnsweredDraft(entry.answeredNote ?? '');
    setEditingId(null);
    setConfirmDeleteId(null);
  };

  const handleSaveAnswered = async (entry: JournalEntry) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const note = answeredDraft.trim();
      await onUpdateEntry(entry.id, {
        entryType: 'prayer',
        prayerStatus: 'answered',
        answeredNote: note || null,
        answeredDateKey: entry.answeredDateKey ?? getLocalDateKey(),
      });
      setAnsweringId(null);
      setAnsweredDraft('');
    } finally {
      setIsBusy(false);
    }
  };

  const handleReopenPrayer = async (entryId: string) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await onUpdateEntry(entryId, {
        entryType: 'prayer',
        prayerStatus: 'open',
        answeredNote: null,
        answeredDateKey: null,
      });
      setAnsweringId(null);
      setAnsweredDraft('');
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

  const statusTabs: { id: StatusFilter; label: string }[] = [
    { id: 'All', label: 'All' },
    {
      id: 'OpenPrayers',
      label: openPrayerCount > 0 ? `Prayers (${openPrayerCount})` : 'Prayers',
    },
    {
      id: 'Answered',
      label: answeredCount > 0 ? `Answered (${answeredCount})` : 'Answered',
    },
    { id: 'Praise', label: 'Praise' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-scripture text-3xl font-semibold text-[#1C2420]">
            Praise &amp; Gratitude Journal
          </h1>
          <p className="text-sm text-[#5A655E] mt-1">
            A quiet record of faithfulness, prayers brought to God, and answered praise.
            {(openPrayerCount > 0 || answeredCount > 0) && (
              <span className="tabular-nums text-[#3D5A4C]">
                {' '}· {openPrayerCount} {openPrayerCount === 1 ? 'prayer' : 'prayers'} waiting
                {answeredCount > 0 ? ` · ${answeredCount} answered` : ''}
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewReflection}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Reflection
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white border border-[#E3E6E0] p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            className="inline-flex items-center rounded-xl bg-[#F1F3EE] p-1 gap-0.5 overflow-x-auto max-w-full"
            role="group"
            aria-label="Filter journal by entry type"
          >
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#1C2420] shadow-xs'
                    : 'text-[#5A655E] hover:text-[#1C2420]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative md:w-64 shrink-0">
            <Search className="w-4 h-4 text-[#7D8881] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search thoughts or verses..."
              aria-label="Search journal entries"
              className="w-full min-h-[40px] rounded-xl border border-[#DCE0D8] bg-[#F7F8F6] pl-9 pr-3 py-2 text-sm text-[#1C2420] placeholder:text-[#7D8881] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 focus:border-[#3D5A4C]"
            />
          </div>
        </div>

        <div
          className="flex items-center gap-1 overflow-x-auto pt-2 border-t border-[#ECEFE9] pb-0.5"
          role="group"
          aria-label="Filter journal by theme"
        >
          {(['All', ...PRAISE_THEMES] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => setSelectedTheme(theme)}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedTheme === theme
                  ? 'bg-[#3D5A4C] text-white'
                  : 'text-[#5A655E] hover:bg-[#EFF2ED] hover:text-[#1C2420]'
              }`}
            >
              {theme}
            </button>
          ))}
        </div>
      </div>

      {/* Journal Entries List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#E3E6E0] p-10 text-center max-w-2xl mx-auto">
          <h2 className="font-scripture text-2xl font-semibold text-[#1C2420] mb-2">
            {entries.length === 0
              ? 'Your journal is ready for its first entry'
              : statusFilter === 'OpenPrayers'
                ? 'No open prayer requests right now'
                : statusFilter === 'Answered'
                  ? 'No answered prayers recorded yet'
                  : 'No reflections match this filter'}
          </h2>
          <p className="text-sm text-[#5A655E] max-w-md mx-auto leading-relaxed mb-6">
            {entries.length === 0
              ? 'Capture a note of gratitude or tag a prayer request so you can return later and record God’s faithfulness.'
              : statusFilter === 'OpenPrayers'
                ? 'Tag any new reflection as a Prayer Request to revisit it later and record answered praise.'
                : statusFilter === 'Answered'
                  ? 'When God answers a prayer request, tap “Record Answered Praise” on that card to remember it here.'
                  : 'Try clearing your search or choosing a different filter above.'}
          </p>
          {entries.length === 0 && (
            <button
              type="button"
              onClick={onOpenNewReflection}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] transition-colors"
            >
              Write First Reflection
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((entry) => {
            const isEditing = editingId === entry.id;
            const isAnswering = answeringId === entry.id;
            const isPrayer = entry.entryType === 'prayer';
            const isAnswered = isPrayer && entry.prayerStatus === 'answered';
            const timeLabel = new Date(entry.createdAtMs).toLocaleTimeString(
              'en-US',
              { hour: 'numeric', minute: '2-digit' },
            );

            return (
              <article
                key={entry.id}
                className={`rounded-3xl border p-6 flex flex-col justify-between gap-5 transition-colors ${
                  isAnswered
                    ? 'bg-[#F4F7F3] border-[#C6D2C9]'
                    : 'bg-white border-[#E3E6E0]'
                }`}
              >
                <div className="space-y-4">
                  {/* Unboxed Metadata Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      {isPrayer && (
                        <p
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            isAnswered ? 'text-[#2F483C]' : 'text-[#7B5D2E]'
                          }`}
                        >
                          {isAnswered && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#3D5A4C] shrink-0" />
                          )}
                          <span>
                            {isAnswered
                              ? `Answered prayer${entry.answeredDateKey ? ` · ${formatDateDisplay(entry.answeredDateKey)}` : ''}`
                              : 'Prayer request · Waiting'}
                          </span>
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A655E]">
                        <span>{formatDateDisplay(entry.dateKey)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{timeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#3D5A4C] font-medium">
                          {entry.theme}
                        </span>
                      </div>
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
                        <button
                          type="button"
                          onClick={() => startEdit(entry)}
                          aria-label="Edit reflection"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5A655E] hover:text-[#1C2420] hover:bg-[#EFF2ED] transition-colors"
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
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5A655E] hover:text-[#8E3B36] hover:bg-[#F7ECEB] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {confirmDeleteId === entry.id && (
                    <div className="rounded-xl bg-[#FAF4F3] border border-[#E6CFCB] p-3 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#6B2B27]">
                        Remove this journal reflection?
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium text-[#5A655E] hover:bg-white"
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
                      <div
                        className="inline-flex items-center rounded-xl bg-[#F1F3EE] p-1 gap-0.5"
                        role="group"
                        aria-label="Entry type"
                      >
                        <button
                          type="button"
                          onClick={() => setEditType('praise')}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium ${
                            editType === 'praise'
                              ? 'bg-white text-[#1C2420] shadow-xs'
                              : 'text-[#5A655E]'
                          }`}
                        >
                          Praise
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditType('prayer')}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium ${
                            editType === 'prayer'
                              ? 'bg-white text-[#1C2420] shadow-xs'
                              : 'text-[#5A655E]'
                          }`}
                        >
                          Prayer Request
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        maxLength={4000}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full rounded-2xl border border-[#DCE0D8] bg-[#F7F8F6] px-4 py-3 text-[15px] text-[#1C2420] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 focus:border-[#3D5A4C] resize-none"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {PRAISE_THEMES.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setEditTheme(t)}
                            className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium ${
                              editTheme === t
                                ? 'bg-[#3D5A4C] text-white'
                                : 'bg-[#EFF2ED] text-[#5A655E]'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy || !editContent.trim()}
                          onClick={() => void handleSaveEdit(entry)}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#3D5A4C] text-white text-xs font-medium hover:bg-[#2F483C]"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="min-h-[40px] px-4 py-2 rounded-xl border border-[#DCE0D8] text-xs font-medium text-[#5A655E] hover:bg-[#EFF2ED]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[15px] leading-relaxed text-[#1C2420] whitespace-pre-wrap">
                      {entry.content}
                    </p>
                  )}

                  {/* Answered-Prayer Follow-Up Block */}
                  {isPrayer && !isEditing && (
                    <div
                      className={`pt-4 border-t space-y-2.5 ${
                        isAnswered ? 'border-[#D5E0D7]' : 'border-[#ECEFE9]'
                      }`}
                    >
                      {isAnswering ? (
                        <div className="space-y-2.5">
                          <label
                            htmlFor={`answer-note-${entry.id}`}
                            className="block text-xs font-medium text-[#2F483C]"
                          >
                            Praise follow-up note (optional)
                          </label>
                          <textarea
                            id={`answer-note-${entry.id}`}
                            rows={3}
                            maxLength={2000}
                            value={answeredDraft}
                            onChange={(e) => setAnsweredDraft(e.target.value)}
                            autoFocus
                            placeholder="Record how God answered or how you saw His faithfulness..."
                            className="w-full rounded-xl border border-[#C6D2C9] bg-white px-3.5 py-2.5 text-sm text-[#1C2420] placeholder:text-[#7D8881] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 focus:border-[#3D5A4C] resize-none"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] tabular-nums text-[#6A756E]">
                              {answeredDraft.length} / 2000
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setAnsweringId(null);
                                  setAnsweredDraft('');
                                }}
                                className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium text-[#5A655E] hover:bg-[#EFF2ED]"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveAnswered(entry)}
                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1 rounded-lg bg-[#3D5A4C] text-white text-xs font-medium hover:bg-[#2F483C] disabled:opacity-45"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {isAnswered ? 'Save Praise Note' : 'Mark Answered'}
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : isAnswered ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#2F483C]">
                              Praise follow-up
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startAnswer(entry)}
                                className="text-xs font-medium text-[#3D5A4C] hover:underline whitespace-nowrap"
                              >
                                {entry.answeredNote ? 'Edit note' : 'Add note'}
                              </button>
                              <span aria-hidden="true" className="text-[#B8C4BA]">·</span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleReopenPrayer(entry.id)}
                                className="inline-flex items-center gap-1 text-xs text-[#5A655E] hover:text-[#1C2420] whitespace-nowrap"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Reopen
                              </button>
                            </div>
                          </div>
                          {entry.answeredNote && (
                            <p className="text-sm leading-relaxed text-[#2F3B34] whitespace-pre-wrap">
                              {entry.answeredNote}
                            </p>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startAnswer(entry)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#EFF2ED] text-[#2F483C] text-xs font-medium hover:bg-[#E4ECE5] transition-colors whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3D5A4C]" />
                          Record Answered Praise
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Linked Scripture Footer */}
                <div
                  className={`pt-4 border-t space-y-1 ${
                    isAnswered ? 'border-[#D5E0D7]' : 'border-[#ECEFE9]'
                  }`}
                >
                  <p className="font-scripture italic text-lg leading-snug text-[#46514B]">
                    &ldquo;{entry.verseText}&rdquo;
                  </p>
                  <p className="text-xs font-medium text-[#5A655E]">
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
