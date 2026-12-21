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
  type JournalEntry,
  type PraiseTheme,
  type UserSettings,
} from '../types';
import { createDefaultSettings, getLocalDateKey } from '../utils/schedule';

const GUEST_SETTINGS_KEY = 'seven_times_guest_settings_v1';
const GUEST_JOURNAL_KEY = 'seven_times_guest_journal_v1';
const GUEST_PRAISE_LOG_KEY = 'seven_times_guest_praise_log_v1';

function getStorageKeys(uid: string | null) {
  if (!uid) {
    return {
      settings: GUEST_SETTINGS_KEY,
      journal: GUEST_JOURNAL_KEY,
      logs: GUEST_PRAISE_LOG_KEY,
    };
  }
  return {
    settings: `seven_times_user_${uid}_settings_v1`,
    journal: `seven_times_user_${uid}_journal_v1`,
    logs: `seven_times_user_${uid}_praise_log_v1`,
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
    };
  } catch {
    return createDefaultSettings();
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
          return {
            id: d.id,
            dateKey: String(data.dateKey || todayKey),
            slotIndex: typeof data.slotIndex === 'number' ? data.slotIndex : -1,
            verseRef: String(data.verseRef || ''),
            verseText: String(data.verseText || ''),
            prompt: String(data.prompt || ''),
            content: String(data.content || ''),
            theme: sanitizeTheme(String(data.theme || 'Gratitude')),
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

    return () => {
      unsubSettings();
      unsubEntries();
      unsubLogs();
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
    }) => {
      const trimmedContent = input.content.trim().slice(0, 4000);
      if (!trimmedContent) return;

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
    async (entryId: string, updates: { content: string; theme: PraiseTheme }) => {
      const trimmed = updates.content.trim().slice(0, 4000);
      if (!trimmed) return;

      const safeTheme = sanitizeTheme(updates.theme);
      const uid = user?.uid;

      if (!uid) {
        setEntries((prev) =>
          prev.map((e) =>
            e.id === entryId
              ? { ...e, content: trimmed, theme: safeTheme, updatedAtMs: Date.now() }
              : e,
          ),
        );
        return;
      }

      const path = `users/${uid}/journalEntries/${entryId}`;
      try {
        await updateDoc(doc(db, path), {
          content: trimmed,
          theme: safeTheme,
          updatedAt: serverTimestamp(),
        });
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
    todayKey,
    completedToday,
    updateSettings,
    toggleSlotCompleted,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    signInWithGoogle,
    signOutUser,
  };
}
