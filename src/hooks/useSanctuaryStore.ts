import React, { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  BIBLE_VERSIONS,
  PRAISE_THEMES,
  type BibleVersion,
  type CustomVerseInput,
  type JournalEntry,
  type JournalEntryType,
  type PraiseTheme,
  type PraiseVerse,
  type PrayerStatus,
  type UserSettings,
} from '../types';
import { createDefaultSettings, getLocalDateKey } from '../utils/schedule';

const GUEST_SETTINGS_KEY = 'seven_times_guest_settings_v1';
const GUEST_JOURNAL_KEY = 'seven_times_guest_journal_v1';
const GUEST_PRAISE_LOG_KEY = 'seven_times_guest_praise_log_v1';
const GUEST_CUSTOM_VERSES_KEY = 'seven_times_guest_custom_verses_v1';
const GUEST_VERSE_PROMPTS_KEY = 'seven_times_guest_verse_prompts_v1';

function getStorageKeys(uid: string | null) {
  if (!uid) {
    return {
      settings: GUEST_SETTINGS_KEY,
      journal: GUEST_JOURNAL_KEY,
      logs: GUEST_PRAISE_LOG_KEY,
      customVerses: GUEST_CUSTOM_VERSES_KEY,
      versePrompts: GUEST_VERSE_PROMPTS_KEY,
    };
  }
  return {
    settings: `seven_times_user_${uid}_settings_v1`,
    journal: `seven_times_user_${uid}_journal_v1`,
    logs: `seven_times_user_${uid}_praise_log_v1`,
    customVerses: `seven_times_user_${uid}_custom_verses_v1`,
    versePrompts: `seven_times_user_${uid}_verse_prompts_v1`,
  };
}

function readStoredSettings(key: string): UserSettings {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    const fallback = createDefaultSettings();
    const count =
      typeof parsed.dailyCount === 'number' &&
      parsed.dailyCount >= 1 &&
      parsed.dailyCount <= 12
        ? Math.round(parsed.dailyCount)
        : fallback.dailyCount;
    const times =
      Array.isArray(parsed.times) && parsed.times.length === count
        ? parsed.times
        : fallback.times;
    const enabledSlots =
      Array.isArray(parsed.enabledSlots) && parsed.enabledSlots.length === count
        ? parsed.enabledSlots
        : Array(count).fill(true);
    return {
      wakeTime: typeof parsed.wakeTime === 'string' ? parsed.wakeTime : fallback.wakeTime,
      bedTime: typeof parsed.bedTime === 'string' ? parsed.bedTime : fallback.bedTime,
      dailyCount: count,
      times,
      enabledSlots,
      notificationsEnabled: Boolean(parsed.notificationsEnabled),
      chimeEnabled: parsed.chimeEnabled ?? true,
      bibleVersion: sanitizeBibleVersion(parsed.bibleVersion),
      hiddenVerseIds: sanitizeHiddenVerseIds(parsed.hiddenVerseIds),
    };
  } catch {
    return createDefaultSettings();
  }
}

function readStoredCustomVerses(key: string): PraiseVerse[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredVersePrompts(key: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim().length > 0) {
        out[k] = v.trim().slice(0, 300);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function readStoredJournal(key: string): JournalEntry[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredPraiseLogs(key: string): Record<string, number[]> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function clearGuestStorage() {
  try {
    localStorage.removeItem(GUEST_SETTINGS_KEY);
    localStorage.removeItem(GUEST_JOURNAL_KEY);
    localStorage.removeItem(GUEST_PRAISE_LOG_KEY);
  } catch {
    // Ignore storage errors
  }
}

function sanitizeTheme(theme: string): PraiseTheme {
  return PRAISE_THEMES.includes(theme as PraiseTheme)
    ? (theme as PraiseTheme)
    : 'Gratitude';
}

const VALID_BIBLE_VERSIONS = BIBLE_VERSIONS.map((v) => v.id);

function sanitizeBibleVersion(raw: unknown): BibleVersion {
  if (typeof raw === 'string' && VALID_BIBLE_VERSIONS.includes(raw as BibleVersion)) {
    return raw as BibleVersion;
  }
  return 'WEB';
}

function sanitizeHiddenVerseIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const cleaned = item.trim().slice(0, 64);
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        out.push(cleaned);
      }
    }
    if (out.length >= 40) break;
  }
  return out;
}

const VALID_TIMES_OF_DAY: PraiseVerse['timeOfDay'][] = ['morning', 'midday', 'evening', 'any'];

function sanitizeTimeOfDay(raw: unknown): PraiseVerse['timeOfDay'] {
  if (typeof raw === 'string' && VALID_TIMES_OF_DAY.includes(raw as PraiseVerse['timeOfDay'])) {
    return raw as PraiseVerse['timeOfDay'];
  }
  return 'any';
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return (cleaned || `id_${Date.now()}`).slice(0, 128);
}

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  const message = err instanceof Error ? err.message : String(err);

  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the sign-in popup. Please allow popups for this site and tap Sign In again.';
  }
  if (code === 'auth/popup-closed-by-user' || message.includes('popup-closed-by-user')) {
    return 'The sign-in window closed before finishing. Please try again and keep third-party cookies enabled for sign-in.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'A previous sign-in window was still open. Please tap Sign In once more.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Sign-in is not authorized on "${window.location.hostname}". Add this domain in Firebase Console -> Authentication -> Settings -> Authorized domains.`;
  }
  return message || 'Unable to sign in right now. Please try again.';
}

export function useSanctuaryStore() {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isNewUserOnboarding, setIsNewUserOnboarding] = useState(false);

  const [settings, setSettings] = useState<UserSettings>(() =>
    readStoredSettings(getStorageKeys(auth.currentUser?.uid ?? null).settings),
  );
  const [entries, setEntries] = useState<JournalEntry[]>(() =>
    readStoredJournal(getStorageKeys(auth.currentUser?.uid ?? null).journal),
  );
  const [praiseLogs, setPraiseLogs] = useState<Record<string, number[]>>(() =>
    readStoredPraiseLogs(getStorageKeys(auth.currentUser?.uid ?? null).logs),
  );
  const [customVerses, setCustomVerses] = useState<PraiseVerse[]>(() =>
    readStoredCustomVerses(getStorageKeys(auth.currentUser?.uid ?? null).customVerses),
  );
  const [versePrompts, setVersePrompts] = useState<Record<string, string>>(() =>
    readStoredVersePrompts(getStorageKeys(auth.currentUser?.uid ?? null).versePrompts),
  );

  const todayKey = getLocalDateKey();
  const completedToday = praiseLogs[todayKey] ?? [];
  const activeUid = user?.uid ?? null;

  const activeUidRef = React.useRef<string | null>(auth.currentUser?.uid ?? null);

  const applyActiveUser = useCallback((nextUser: User | null) => {
    const nextUid = nextUser?.uid ?? null;
    if (activeUidRef.current !== nextUid) {
      activeUidRef.current = nextUid;
      const keys = getStorageKeys(nextUid);
      setSettings(readStoredSettings(keys.settings));
      setEntries(readStoredJournal(keys.journal));
      setPraiseLogs(readStoredPraiseLogs(keys.logs));
      setCustomVerses(readStoredCustomVerses(keys.customVerses));
      setVersePrompts(readStoredVersePrompts(keys.versePrompts));
      setIsNewUserOnboarding(false);
    }
    setUser(nextUser);
    setAuthReady(true);
  }, []);

  // Persist to user-scoped localStorage cache (isolated per uid or guest)
  useEffect(() => {
    if (!authReady) return;
    const keys = getStorageKeys(activeUid);
    try {
      localStorage.setItem(keys.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [authReady, activeUid, settings]);

  useEffect(() => {
    if (!authReady) return;
    const keys = getStorageKeys(activeUid);
    try {
      localStorage.setItem(keys.journal, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors
    }
  }, [authReady, activeUid, entries]);

  useEffect(() => {
    if (!authReady) return;
    const keys = getStorageKeys(activeUid);
    try {
      localStorage.setItem(keys.logs, JSON.stringify(praiseLogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [authReady, activeUid, praiseLogs]);

  useEffect(() => {
    if (!authReady) return;
    const keys = getStorageKeys(activeUid);
    try {
      localStorage.setItem(keys.customVerses, JSON.stringify(customVerses));
    } catch {
      // Ignore storage quota errors
    }
  }, [authReady, activeUid, customVerses]);

  useEffect(() => {
    if (!authReady) return;
    const keys = getStorageKeys(activeUid);
    try {
      localStorage.setItem(keys.versePrompts, JSON.stringify(versePrompts));
    } catch {
      // Ignore storage quota errors
    }
  }, [authReady, activeUid, versePrompts]);

  // Auth state listener — isolate state strictly whenever active user changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      applyActiveUser(nextUser);
    });
    return unsub;
  }, [applyActiveUser]);

  // Firestore real-time sync scoped strictly to the signed-in user's UID
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) return;

    const userDocRef = doc(db, 'users', uid);

    const initializeUserAccount = async () => {
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists()) {
          const hasGuestSettings = Boolean(localStorage.getItem(GUEST_SETTINGS_KEY));
          const guestSettings = hasGuestSettings
            ? readStoredSettings(GUEST_SETTINGS_KEY)
            : createDefaultSettings();
          const guestEntries = readStoredJournal(GUEST_JOURNAL_KEY).slice(0, 10);
          const guestLogs = readStoredPraiseLogs(GUEST_PRAISE_LOG_KEY);

          await setDoc(userDocRef, {
            uid,
            wakeTime: guestSettings.wakeTime,
            bedTime: guestSettings.bedTime,
            dailyCount: guestSettings.dailyCount,
            times: guestSettings.times.slice(0, 12),
            enabledSlots: guestSettings.enabledSlots.slice(0, 12),
            notificationsEnabled: guestSettings.notificationsEnabled,
            chimeEnabled: guestSettings.chimeEnabled,
            bibleVersion: sanitizeBibleVersion(guestSettings.bibleVersion),
            updatedAt: serverTimestamp(),
          });

          for (const entry of guestEntries) {
            const entryId = sanitizeId(entry.id);
            const entryRef = doc(db, 'users', uid, 'journalEntries', entryId);
            await setDoc(entryRef, {
              uid,
              entryId,
              dateKey: entry.dateKey,
              slotIndex: Math.max(-1, Math.min(11, entry.slotIndex)),
              verseRef: entry.verseRef.slice(0, 80) || 'Psalm 119:164',
              verseText: entry.verseText.slice(0, 600) || 'Seven times a day, I praise you.',
              prompt: entry.prompt.slice(0, 300) || 'Give thanks in this moment.',
              content: entry.content.slice(0, 4000) || 'Praise the Lord.',
              theme: sanitizeTheme(entry.theme),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          const guestToday = guestLogs[todayKey];
          if (Array.isArray(guestToday) && guestToday.length > 0) {
            const logRef = doc(db, 'users', uid, 'praiseLogs', todayKey);
            await setDoc(logRef, {
              uid,
              dateKey: todayKey,
              completedSlots: guestToday
                .filter((n) => Number.isInteger(n) && n >= 0 && n <= 11)
                .slice(0, 12),
              updatedAt: serverTimestamp(),
            });
          }

          clearGuestStorage();
          setIsNewUserOnboarding(true);
        } else {
          clearGuestStorage();
        }
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        } catch (wrapped) {
          setAuthError(
            wrapped instanceof Error
              ? 'Unable to sync your cloud profile right now. Please try signing out and back in.'
              : 'Unable to sync your cloud profile.',
          );
        }
      }
    };

    void initializeUserAccount();

    const unsubSettings = onSnapshot(
      userDocRef,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const dailyCount = Number(data.dailyCount) || 7;
        setSettings({
          wakeTime: String(data.wakeTime || '07:00'),
          bedTime: String(data.bedTime || '22:00'),
          dailyCount,
          times: Array.isArray(data.times) ? data.times.map(String) : createDefaultSettings().times,
          enabledSlots: Array.isArray(data.enabledSlots)
            ? data.enabledSlots.map(Boolean)
            : Array(dailyCount).fill(true),
          notificationsEnabled: Boolean(data.notificationsEnabled),
          chimeEnabled: data.chimeEnabled ?? true,
          bibleVersion: sanitizeBibleVersion(data.bibleVersion),
          hiddenVerseIds: sanitizeHiddenVerseIds(data.hiddenVerseIds),
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const entriesPath = `users/${uid}/journalEntries`;
    const entriesQuery = query(
      collection(db, entriesPath),
      where('uid', '==', uid),
      limit(100),
    );
    const unsubEntries = onSnapshot(
      entriesQuery,
      (snapshot) => {
        const list: JournalEntry[] = snapshot.docs.map((d) => {
          const data = d.data();
          const createdTs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : createdTs;
          const entryType: JournalEntryType =
            data.entryType === 'prayer' ? 'prayer' : 'praise';
          const prayerStatus: PrayerStatus | undefined =
            entryType === 'prayer'
              ? data.prayerStatus === 'answered'
                ? 'answered'
                : 'open'
              : undefined;
          const answeredNote =
            typeof data.answeredNote === 'string' && data.answeredNote.trim().length > 0
              ? data.answeredNote
              : undefined;
          const answeredDateKey =
            typeof data.answeredDateKey === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(data.answeredDateKey)
              ? data.answeredDateKey
              : undefined;
          return {
            id: d.id,
            dateKey: String(data.dateKey || todayKey),
            slotIndex: typeof data.slotIndex === 'number' ? data.slotIndex : -1,
            verseRef: String(data.verseRef || ''),
            verseText: String(data.verseText || ''),
            prompt: String(data.prompt || ''),
            content: String(data.content || ''),
            theme: sanitizeTheme(String(data.theme || 'Gratitude')),
            entryType,
            prayerStatus,
            answeredNote,
            answeredDateKey,
            createdAtMs: createdTs,
            updatedAtMs: updatedTs,
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setEntries(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, entriesPath),
    );

    const logsPath = `users/${uid}/praiseLogs`;
    const logsQuery = query(
      collection(db, logsPath),
      where('uid', '==', uid),
      limit(60),
    );
    const unsubLogs = onSnapshot(
      logsQuery,
      (snapshot) => {
        const mapped: Record<string, number[]> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data();
          if (Array.isArray(data.completedSlots)) {
            mapped[d.id] = data.completedSlots.map(Number);
          }
        });
        setPraiseLogs(mapped);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, logsPath),
    );

    const customVersesPath = `users/${uid}/customVerses`;
    const customVersesQuery = query(
      collection(db, customVersesPath),
      where('uid', '==', uid),
      limit(100),
    );
    const unsubCustomVerses = onSnapshot(
      customVersesQuery,
      (snapshot) => {
        const list: PraiseVerse[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reference: String(data.reference || ''),
            text: String(data.text || ''),
            kjvText: typeof data.kjvText === 'string' ? data.kjvText : '',
            prompt: String(data.prompt || ''),
            theme: sanitizeTheme(String(data.theme || 'Gratitude')),
            timeOfDay: sanitizeTimeOfDay(data.timeOfDay),
            isCustom: true,
          };
        });
        setCustomVerses(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, customVersesPath),
    );

    const versePromptsPath = `users/${uid}/versePrompts`;
    const versePromptsQuery = query(
      collection(db, versePromptsPath),
      where('uid', '==', uid),
      limit(100),
    );
    const unsubVersePrompts = onSnapshot(
      versePromptsQuery,
      (snapshot) => {
        const mapped: Record<string, string> = {};
        snapshot.docs.forEach((d) => {
          const data = d.data();
          if (typeof data.prompt === 'string' && data.prompt.trim().length > 0) {
            mapped[d.id] = data.prompt.trim().slice(0, 300);
          }
        });
        setVersePrompts(mapped);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, versePromptsPath),
    );

    return () => {
      unsubSettings();
      unsubEntries();
      unsubLogs();
      unsubCustomVerses();
      unsubVersePrompts();
    };
  }, [authReady, user?.uid, todayKey]);

  const updateSettings = useCallback(
    async (next: UserSettings) => {
      const clampedCount = Math.max(1, Math.min(12, Math.round(next.dailyCount)));
      const normalized: UserSettings = {
        ...next,
        dailyCount: clampedCount,
        times: next.times.slice(0, clampedCount),
        enabledSlots: next.enabledSlots.slice(0, clampedCount),
        bibleVersion: sanitizeBibleVersion(next.bibleVersion),
        hiddenVerseIds: sanitizeHiddenVerseIds(next.hiddenVerseIds),
      };
      setSettings(normalized);

      const uid = user?.uid;
      if (!uid) return;

      const path = `users/${uid}`;
      try {
        const ref = doc(db, path);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            wakeTime: normalized.wakeTime,
            bedTime: normalized.bedTime,
            dailyCount: normalized.dailyCount,
            times: normalized.times,
            enabledSlots: normalized.enabledSlots,
            notificationsEnabled: normalized.notificationsEnabled,
            chimeEnabled: normalized.chimeEnabled,
            bibleVersion: normalized.bibleVersion,
            hiddenVerseIds: normalized.hiddenVerseIds ?? [],
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            uid,
            wakeTime: normalized.wakeTime,
            bedTime: normalized.bedTime,
            dailyCount: normalized.dailyCount,
            times: normalized.times,
            enabledSlots: normalized.enabledSlots,
            notificationsEnabled: normalized.notificationsEnabled,
            chimeEnabled: normalized.chimeEnabled,
            bibleVersion: normalized.bibleVersion,
            hiddenVerseIds: normalized.hiddenVerseIds ?? [],
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user?.uid],
  );

  const toggleSlotCompleted = useCallback(
    async (slotIndex: number, forceComplete?: boolean) => {
      const current = praiseLogs[todayKey] ?? [];
      const exists = current.includes(slotIndex);
      const shouldComplete = forceComplete !== undefined ? forceComplete : !exists;

      let nextSlots: number[];
      if (shouldComplete && !exists) {
        nextSlots = [...current, slotIndex]
          .filter((n) => n >= 0 && n <= 11)
          .sort((a, b) => a - b)
          .slice(0, 12);
      } else if (!shouldComplete && exists) {
        nextSlots = current.filter((n) => n !== slotIndex);
      } else {
        return;
      }

      setPraiseLogs((prev) => ({ ...prev, [todayKey]: nextSlots }));

      const uid = user?.uid;
      if (!uid) return;

      const path = `users/${uid}/praiseLogs/${todayKey}`;
      try {
        await setDoc(doc(db, path), {
          uid,
          dateKey: todayKey,
          completedSlots: nextSlots,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [praiseLogs, todayKey, user?.uid],
  );

  const addJournalEntry = useCallback(
    async (input: {
      slotIndex: number;
      verseRef: string;
      verseText: string;
      prompt: string;
      content: string;
      theme: PraiseTheme;
      entryType?: JournalEntryType;
    }) => {
      const trimmedContent = input.content.trim().slice(0, 4000);
      if (!trimmedContent) return;

      const entryType: JournalEntryType = input.entryType === 'prayer' ? 'prayer' : 'praise';
      const nowMs = Date.now();
      const entryId = `entry_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;
      const newEntry: JournalEntry = {
        id: entryId,
        dateKey: todayKey,
        slotIndex: Math.max(-1, Math.min(11, input.slotIndex)),
        verseRef: input.verseRef.trim().slice(0, 80) || 'Psalm 119:164',
        verseText:
          input.verseText.trim().slice(0, 600) ||
          'Seven times a day, I praise you, because of your righteous ordinances.',
        prompt:
          input.prompt.trim().slice(0, 300) ||
          'Give thanks to God in this quiet moment.',
        content: trimmedContent,
        theme: sanitizeTheme(input.theme),
        entryType,
        ...(entryType === 'prayer' ? { prayerStatus: 'open' as PrayerStatus } : {}),
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };

      // Show immediately while Firestore persists in the background
      setEntries((prev) => [newEntry, ...prev.filter((e) => e.id !== entryId)]);

      const uid = user?.uid;
      if (!uid) {
        return;
      }

      const path = `users/${uid}/journalEntries/${entryId}`;
      try {
        await setDoc(doc(db, path), {
          uid,
          entryId,
          dateKey: newEntry.dateKey,
          slotIndex: newEntry.slotIndex,
          verseRef: newEntry.verseRef,
          verseText: newEntry.verseText,
          prompt: newEntry.prompt,
          content: newEntry.content,
          theme: newEntry.theme,
          entryType: newEntry.entryType,
          ...(entryType === 'prayer' ? { prayerStatus: 'open' } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [todayKey, user?.uid],
  );

  const updateJournalEntry = useCallback(
    async (
      entryId: string,
      updates: {
        content?: string;
        theme?: PraiseTheme;
        entryType?: JournalEntryType;
        prayerStatus?: PrayerStatus | null;
        answeredNote?: string | null;
        answeredDateKey?: string | null;
      },
    ) => {
      const uid = user?.uid;
      const cleanedContent =
        updates.content !== undefined ? updates.content.trim().slice(0, 4000) : undefined;
      if (updates.content !== undefined && !cleanedContent) return;

      const safeTheme =
        updates.theme !== undefined ? sanitizeTheme(updates.theme) : undefined;
      const cleanedNote =
        typeof updates.answeredNote === 'string'
          ? updates.answeredNote.trim().slice(0, 2000)
          : updates.answeredNote;
      const validAnsweredDate =
        typeof updates.answeredDateKey === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(updates.answeredDateKey)
          ? updates.answeredDateKey
          : updates.answeredDateKey === null
            ? null
            : undefined;

      // Optimistic local update
      setEntries((prev) =>
        prev.map((e) => {
          if (e.id !== entryId) return e;
          const next: JournalEntry = {
            ...e,
            ...(cleanedContent !== undefined ? { content: cleanedContent } : {}),
            ...(safeTheme !== undefined ? { theme: safeTheme } : {}),
            ...(updates.entryType !== undefined ? { entryType: updates.entryType } : {}),
            updatedAtMs: Date.now(),
          };
          if (updates.prayerStatus === null) {
            delete next.prayerStatus;
          } else if (updates.prayerStatus !== undefined) {
            next.prayerStatus = updates.prayerStatus;
          }
          if (cleanedNote === null || cleanedNote === '') {
            delete next.answeredNote;
          } else if (cleanedNote !== undefined) {
            next.answeredNote = cleanedNote;
          }
          if (validAnsweredDate === null) {
            delete next.answeredDateKey;
          } else if (validAnsweredDate !== undefined) {
            next.answeredDateKey = validAnsweredDate;
          }
          return next;
        }),
      );

      if (!uid) {
        return;
      }

      const firestoreUpdates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (cleanedContent !== undefined) firestoreUpdates.content = cleanedContent;
      if (safeTheme !== undefined) firestoreUpdates.theme = safeTheme;
      if (updates.entryType !== undefined) firestoreUpdates.entryType = updates.entryType;
      if (updates.prayerStatus === null) {
        firestoreUpdates.prayerStatus = deleteField();
      } else if (updates.prayerStatus !== undefined) {
        firestoreUpdates.prayerStatus = updates.prayerStatus;
      }
      if (cleanedNote === null || cleanedNote === '') {
        firestoreUpdates.answeredNote = deleteField();
      } else if (cleanedNote !== undefined) {
        firestoreUpdates.answeredNote = cleanedNote;
      }
      if (validAnsweredDate === null) {
        firestoreUpdates.answeredDateKey = deleteField();
      } else if (validAnsweredDate !== undefined) {
        firestoreUpdates.answeredDateKey = validAnsweredDate;
      }

      const path = `users/${uid}/journalEntries/${entryId}`;
      try {
        await updateDoc(doc(db, path), firestoreUpdates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user?.uid],
  );

  const deleteJournalEntry = useCallback(
    async (entryId: string) => {
      const uid = user?.uid;
      if (!uid) {
        setEntries((prev) => prev.filter((e) => e.id !== entryId));
        return;
      }

      const path = `users/${uid}/journalEntries/${entryId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user?.uid],
  );

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (credential?.user) {
        applyActiveUser(credential.user);
      } else if (auth.currentUser) {
        applyActiveUser(auth.currentUser);
      }
    } catch (err) {
      if (auth.currentUser) {
        applyActiveUser(auth.currentUser);
      } else {
        setAuthError(formatAuthError(err));
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [applyActiveUser]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    applyActiveUser(null);
  }, [applyActiveUser]);

  const addCustomVerse = useCallback(
    async (input: CustomVerseInput): Promise<PraiseVerse | null> => {
      const reference = input.reference.trim().slice(0, 80);
      const text = input.text.trim().slice(0, 1500);
      const kjvText = input.kjvText.trim().slice(0, 1500);
      const prompt =
        input.prompt.trim().slice(0, 300) ||
        'What does this verse invite you to thank or praise God for right now?';
      if (!reference || !text) return null;

      const verseId = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newVerse: PraiseVerse = {
        id: verseId,
        reference,
        text,
        kjvText,
        prompt,
        theme: sanitizeTheme(input.theme),
        timeOfDay: sanitizeTimeOfDay(input.timeOfDay),
        isCustom: true,
      };

      setCustomVerses((prev) => [newVerse, ...prev.filter((v) => v.id !== verseId)]);

      const uid = user?.uid;
      if (!uid) return newVerse;

      const path = `users/${uid}/customVerses/${verseId}`;
      try {
        await setDoc(doc(db, path), {
          uid,
          verseId,
          reference: newVerse.reference,
          text: newVerse.text,
          kjvText: newVerse.kjvText ?? '',
          prompt: newVerse.prompt,
          theme: newVerse.theme,
          timeOfDay: newVerse.timeOfDay,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
      return newVerse;
    },
    [user?.uid],
  );

  const deleteCustomVerse = useCallback(
    async (verseId: string) => {
      setCustomVerses((prev) => prev.filter((v) => v.id !== verseId));
      const uid = user?.uid;
      if (!uid) return;

      const path = `users/${uid}/customVerses/${verseId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user?.uid],
  );

  const hideDefaultVerse = useCallback(
    async (verseId: string) => {
      const current = sanitizeHiddenVerseIds(settings.hiddenVerseIds);
      if (current.includes(verseId)) return;
      const nextHidden = [...current, verseId].slice(0, 40);
      await updateSettings({ ...settings, hiddenVerseIds: nextHidden });
    },
    [settings, updateSettings],
  );

  const restoreDefaultVerses = useCallback(async () => {
    await updateSettings({ ...settings, hiddenVerseIds: [] });
  }, [settings, updateSettings]);

  const updateVersePrompt = useCallback(
    async (verseId: string, prompt: string, isCustom: boolean) => {
      const cleaned = prompt.trim().slice(0, 300);
      if (!cleaned) return;

      if (isCustom) {
        setCustomVerses((prev) =>
          prev.map((v) => (v.id === verseId ? { ...v, prompt: cleaned } : v)),
        );
        const uid = user?.uid;
        if (!uid) return;
        const path = `users/${uid}/customVerses/${verseId}`;
        try {
          await updateDoc(doc(db, path), {
            prompt: cleaned,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
        return;
      }

      const safeVerseId = sanitizeId(verseId).slice(0, 64);
      setVersePrompts((prev) => ({ ...prev, [safeVerseId]: cleaned }));
      const uid = user?.uid;
      if (!uid) return;
      const path = `users/${uid}/versePrompts/${safeVerseId}`;
      try {
        await setDoc(doc(db, path), {
          uid,
          verseId: safeVerseId,
          prompt: cleaned,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [user?.uid],
  );

  const resetDefaultVersePrompt = useCallback(
    async (verseId: string) => {
      const safeVerseId = sanitizeId(verseId).slice(0, 64);
      setVersePrompts((prev) => {
        const next = { ...prev };
        delete next[safeVerseId];
        return next;
      });
      const uid = user?.uid;
      if (!uid) return;
      const path = `users/${uid}/versePrompts/${safeVerseId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user?.uid],
  );

  const dismissOnboarding = useCallback(() => {
    setIsNewUserOnboarding(false);
  }, []);

  return {
    user,
    authReady,
    authError,
    isSigningIn,
    isNewUserOnboarding,
    dismissOnboarding,
    settings,
    entries,
    praiseLogs,
    customVerses,
    versePrompts,
    todayKey,
    completedToday,
    updateSettings,
    toggleSlotCompleted,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    addCustomVerse,
    deleteCustomVerse,
    hideDefaultVerse,
    restoreDefaultVerses,
    updateVersePrompt,
    resetDefaultVersePrompt,
    signInWithGoogle,
    signOutUser,
  };
}
