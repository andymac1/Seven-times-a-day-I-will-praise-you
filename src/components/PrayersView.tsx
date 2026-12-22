import React, { useMemo, useState } from 'react';
import { CheckCircle2, Edit3, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import {
  PRAISE_THEMES,
  type JournalEntry,
  type JournalEntryType,
  type PraiseTheme,
  type PraiseVerse,
  type PrayerStatus,
} from '../types';
import { formatDateDisplay, getLocalDateKey } from '../utils/schedule';

type PrayerFilter = 'Open' | 'Answered' | 'All';

interface PrayersViewProps {
  entries: JournalEntry[];
  suggestedVerse: PraiseVerse;
  onAddPrayer: (input: {
    slotIndex: number;
    verseRef: string;
    verseText: string;
    prompt: string;
    content: string;
    theme: PraiseTheme;
    entryType: JournalEntryType;
  }) => Promise<void>;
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

export const PrayersView: React.FC<PrayersViewProps> = ({
  entries,
  suggestedVerse,
  onAddPrayer,
  onUpdateEntry,
  onDeleteEntry,
}) => {
  const [filter, setFilter] = useState<PrayerFilter>('Open');
  const [selectedTheme, setSelectedTheme] = useState<'All' | PraiseTheme>('All');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newTheme, setNewTheme] = useState<PraiseTheme>('Peace');
  const [includeVerse, setIncludeVerse] = useState(true);
  const [isAdding, setIsAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editTheme, setEditTheme] = useState<PraiseTheme>('Peace');
  const [answeringId, setAnsweringId] = useState<string | null>(null);
  const [answeredDraft, setAnsweredDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const prayerEntries = useMemo(
    () => entries.filter((e) => e.entryType === 'prayer'),
    [entries],
  );
  const openCount = useMemo(
    () => prayerEntries.filter((e) => e.prayerStatus !== 'answered').length,
    [prayerEntries],
  );
  const answeredCount = useMemo(
    () => prayerEntries.filter((e) => e.prayerStatus === 'answered').length,
    [prayerEntries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prayerEntries.filter((entry) => {
      const isAnswered = entry.prayerStatus === 'answered';
      if (filter === 'Open' && isAnswered) return false;
      if (filter === 'Answered' && !isAnswered) return false;
      if (selectedTheme !== 'All' && entry.theme !== selectedTheme) return false;
      if (!q) return true;
      return (
        entry.content.toLowerCase().includes(q) ||
        entry.verseRef.toLowerCase().includes(q) ||
        entry.verseText.toLowerCase().includes(q) ||
        (entry.answeredNote ?? '').toLowerCase().includes(q)
      );
    });
  }, [filter, prayerEntries, search, selectedTheme]);

  const handleCreatePrayer = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newContent.trim();
    if (!cleaned || isAdding) return;
    setIsAdding(true);
    try {
      const displayedVersion = suggestedVerse.version ?? 'WEB';
      await onAddPrayer({
        slotIndex: -1,
        verseRef: includeVerse
          ? `${suggestedVerse.reference} (${displayedVersion})`
          : 'Psalm 119:164 (WEB)',
        verseText: includeVerse
          ? suggestedVerse.text
          : 'Seven times a day, I praise you, because of your righteous ordinances.',
        prompt: includeVerse
          ? suggestedVerse.prompt
          : 'Bring this request before God with thanksgiving.',
        content: cleaned,
        theme: newTheme,
        entryType: 'prayer',
      });
      setNewContent('');
      setShowAddForm(false);
      setFilter('Open');
    } finally {
      setIsAdding(false);
    }
  };

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setEditContent(entry.content);
    setEditTheme(entry.theme);
    setAnsweringId(null);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (entryId: string) => {
    if (!editContent.trim() || isBusy) return;
    setIsBusy(true);
    try {
      await onUpdateEntry(entryId, {
        content: editContent.trim(),
        theme: editTheme,
        entryType: 'prayer',
      });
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

  const handleReopen = async (entryId: string) => {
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

  const filterTabs: { id: PrayerFilter; label: string }[] = [
    { id: 'Open', label: openCount > 0 ? `Open (${openCount})` : 'Open' },
    {
      id: 'Answered',
      label: answeredCount > 0 ? `Answered (${answeredCount})` : 'Answered',
    },
    { id: 'All', label: 'All' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-scripture text-3xl font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
            Prayers &amp; Answered Praise
          </h1>
          <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] mt-1">
            Bring requests before God and return later to record His faithfulness.
            {(openCount > 0 || answeredCount > 0) && (
              <span className="tabular-nums text-[#3D5A4C] dark:text-[#86B09A]">
                {' '}· {openCount} waiting
                {answeredCount > 0 ? ` · ${answeredCount} answered` : ''}
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((open) => !open)}
          aria-expanded={showAddForm}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            showAddForm
              ? 'bg-[#EFF2ED] dark:bg-[#222B26] text-[#1C2420] dark:text-[#ECEFE9] border border-[#DCE0D8] dark:border-[#2C3630]'
              : 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white hover:bg-[#2F483C] dark:hover:bg-[#5B8570]'
          }`}
        >
          {showAddForm ? (
            <>
              <X className="w-4 h-4" />
              Close
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Add Prayer
            </>
          )}
        </button>
      </div>

      {/* Inline Add Prayer Form */}
      {showAddForm && (
        <form
          onSubmit={(e) => void handleCreatePrayer(e)}
          className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#DCE0D8] dark:border-[#2C3630] p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
              New Prayer Request
            </h2>
            <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5">
              Private to your account. You can mark it answered anytime with a praise note.
            </p>
          </div>

          <textarea
            rows={4}
            maxLength={4000}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            autoFocus
            placeholder="Write a prayer, person, or burden you want to lift up..."
            className="w-full rounded-2xl border border-[#DCE0D8] dark:border-[#2C3630] bg-[#F7F8F6] dark:bg-[#121714] px-4 py-3.5 text-[15px] text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6D7C73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/40 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86] resize-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A655E] dark:text-[#9BA89F]">
            <span>Theme</span>
            <span className="tabular-nums">{newContent.length} / 4000</span>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Prayer theme">
            {PRAISE_THEMES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setNewTheme(item)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  newTheme === item
                    ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                    : 'bg-[#EFF2ED] dark:bg-[#222B26] text-[#5A655E] dark:text-[#A4B2A9] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#5A655E] dark:text-[#9BA89F] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={includeVerse}
              onChange={(e) => setIncludeVerse(e.target.checked)}
              className="mt-0.5 rounded border-[#C9D0C6] dark:border-[#3B4840] accent-[#3D5A4C]"
            />
            <span>
              Pair with today&rsquo;s verse ({suggestedVerse.reference})
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={!newContent.trim() || isAdding}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-45 transition-colors"
            >
              {isAdding ? 'Saving...' : 'Save Prayer Request'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setNewContent('');
              }}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DCE0D8] dark:border-[#2C3630] bg-white dark:bg-[#1A211D] text-xs font-medium text-[#5A655E] dark:text-[#A4B2A9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            className="inline-flex items-center rounded-xl bg-[#F1F3EE] dark:bg-[#121714] border border-transparent dark:border-[#2C3630] p-1 gap-0.5 overflow-x-auto max-w-full"
            role="group"
            aria-label="Filter prayers by status"
          >
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  filter === tab.id
                    ? 'bg-white dark:bg-[#222B26] text-[#1C2420] dark:text-[#ECEFE9] shadow-xs'
                    : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative md:w-64 shrink-0">
            <Search className="w-4 h-4 text-[#7D8881] dark:text-[#6D7C73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search prayers or notes..."
              aria-label="Search prayers"
              className="w-full min-h-[40px] rounded-xl border border-[#DCE0D8] dark:border-[#2C3630] bg-[#F7F8F6] dark:bg-[#121714] pl-9 pr-3 py-2 text-sm text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6D7C73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/40 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
            />
          </div>
        </div>

        <div
          className="flex items-center gap-1 overflow-x-auto pt-2 border-t border-[#ECEFE9] dark:border-[#26302A] pb-0.5"
          role="group"
          aria-label="Filter prayers by theme"
        >
          {(['All', ...PRAISE_THEMES] as const).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => setSelectedTheme(theme)}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedTheme === theme
                  ? 'bg-[#3D5A4C] dark:bg-[#4E7461] text-white'
                  : 'text-[#5A655E] dark:text-[#9BA89F] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
              }`}
            >
              {theme}
            </button>
          ))}
        </div>
      </div>

      {/* Prayers Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-10 text-center max-w-2xl mx-auto">
          <h2 className="font-scripture text-2xl font-semibold text-[#1C2420] dark:text-[#ECEFE9] mb-2">
            {prayerEntries.length === 0
              ? 'Keep your prayers close at hand'
              : filter === 'Open'
                ? 'No open prayer requests right now'
                : filter === 'Answered'
                  ? 'No answered prayers recorded yet'
                  : 'No prayers match this filter'}
          </h2>
          <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] max-w-md mx-auto leading-relaxed mb-6">
            {prayerEntries.length === 0
              ? 'Add a prayer request here or tag any reflection during your daily watches. When it is answered, come back to record a praise note.'
              : filter === 'Open'
                ? 'Every saved request has been answered—or add a new prayer whenever something weighs on your heart.'
                : filter === 'Answered'
                  ? 'Tap “Record Answered Praise” on any open prayer to celebrate God’s faithfulness here.'
                  : 'Try clearing your search or choosing a different theme above.'}
          </p>
          {prayerEntries.length === 0 && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors"
            >
              Add First Prayer
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((entry) => {
            const isEditing = editingId === entry.id;
            const isAnswering = answeringId === entry.id;
            const isAnswered = entry.prayerStatus === 'answered';
            const timeLabel = new Date(entry.createdAtMs).toLocaleTimeString(
              'en-US',
              { hour: 'numeric', minute: '2-digit' },
            );

            return (
              <article
                key={entry.id}
                className={`rounded-3xl border p-6 flex flex-col justify-between gap-5 transition-colors ${
                  isAnswered
                    ? 'bg-[#F4F7F3] dark:bg-[#19241E] border-[#C6D2C9] dark:border-[#344A3D]'
                    : 'bg-white dark:bg-[#1A211D] border-[#E3E6E0] dark:border-[#2C3630]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          isAnswered
                            ? 'text-[#2F483C] dark:text-[#86B09A]'
                            : 'text-[#7B5D2E] dark:text-[#D9BA82]'
                        }`}
                      >
                        {isAnswered && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3D5A4C] dark:text-[#7AA890] shrink-0" />
                        )}
                        <span>
                          {isAnswered
                            ? `Answered prayer${entry.answeredDateKey ? ` · ${formatDateDisplay(entry.answeredDateKey)}` : ''}`
                            : 'Waiting in prayer'}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A655E] dark:text-[#9BA89F]">
                        <span>{formatDateDisplay(entry.dateKey)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{timeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#3D5A4C] dark:text-[#86B09A] font-medium">
                          {entry.theme}
                        </span>
                      </div>
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
                        <button
                          type="button"
                          onClick={() => startEdit(entry)}
                          aria-label="Edit prayer"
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
                          aria-label="Delete prayer"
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
                        Remove this prayer request?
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
                      <div className="flex flex-wrap items-center gap-2 pt-1">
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
                    </div>
                  ) : (
                    <p className="text-[15px] leading-relaxed text-[#1C2420] dark:text-[#ECEFE9] whitespace-pre-wrap">
                      {entry.content}
                    </p>
                  )}

                  {!isEditing && (
                    <div
                      className={`pt-4 border-t space-y-2.5 ${
                        isAnswered
                          ? 'border-[#D5E0D7] dark:border-[#2D4035]'
                          : 'border-[#ECEFE9] dark:border-[#26302A]'
                      }`}
                    >
                      {isAnswering ? (
                        <div className="space-y-2.5">
                          <label
                            htmlFor={`prayer-answer-${entry.id}`}
                            className="block text-xs font-medium text-[#2F483C] dark:text-[#86B09A]"
                          >
                            Praise follow-up note (optional)
                          </label>
                          <textarea
                            id={`prayer-answer-${entry.id}`}
                            rows={3}
                            maxLength={2000}
                            value={answeredDraft}
                            onChange={(e) => setAnsweredDraft(e.target.value)}
                            autoFocus
                            placeholder="Record how God answered or how you saw His faithfulness..."
                            className="w-full rounded-xl border border-[#C6D2C9] dark:border-[#344A3D] bg-white dark:bg-[#121714] px-3.5 py-2.5 text-sm text-[#1C2420] dark:text-[#ECEFE9] placeholder:text-[#7D8881] dark:placeholder:text-[#6D7C73] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/40 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86] resize-none"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] tabular-nums text-[#6A756E] dark:text-[#849289]">
                              {answeredDraft.length} / 2000
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setAnsweringId(null);
                                  setAnsweredDraft('');
                                }}
                                className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium text-[#5A655E] dark:text-[#A4B2A9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26]"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveAnswered(entry)}
                                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1 rounded-lg bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] disabled:opacity-45"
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
                            <p className="text-xs font-medium text-[#2F483C] dark:text-[#86B09A]">
                              Praise follow-up
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => startAnswer(entry)}
                                className="text-xs font-medium text-[#3D5A4C] dark:text-[#86B09A] hover:underline whitespace-nowrap"
                              >
                                {entry.answeredNote ? 'Edit note' : 'Add note'}
                              </button>
                              <span aria-hidden="true" className="text-[#B8C4BA] dark:text-[#3A4A40]">
                                ·
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleReopen(entry.id)}
                                className="inline-flex items-center gap-1 text-xs text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] whitespace-nowrap"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Reopen
                              </button>
                            </div>
                          </div>
                          {entry.answeredNote && (
                            <p className="text-sm leading-relaxed text-[#2F3B34] dark:text-[#D1DDD5] whitespace-pre-wrap">
                              {entry.answeredNote}
                            </p>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startAnswer(entry)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#EFF2ED] dark:bg-[#222B26] text-[#2F483C] dark:text-[#98C2AC] text-xs font-medium hover:bg-[#E4ECE5] dark:hover:bg-[#2A352F] transition-colors whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3D5A4C] dark:text-[#7AA890]" />
                          Record Answered Praise
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Linked Scripture Footer */}
                <div
                  className={`pt-4 border-t space-y-1 ${
                    isAnswered
                      ? 'border-[#D5E0D7] dark:border-[#2D4035]'
                      : 'border-[#ECEFE9] dark:border-[#26302A]'
                  }`}
                >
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
