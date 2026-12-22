import { useCallback, useEffect, useRef, useState } from 'react';
import type { BibleVersion, PraiseVerse } from '../types';
import {
  fetchLiveEsvPassages,
  getCachedEsvPassages,
  lookupLiveEsvReference,
  type EsvFetchStatus,
} from '../utils/esvApi';

export interface EsvPassagesState {
  passages: Record<string, string>;
  status: EsvFetchStatus;
  error: string | null;
  retry: () => Promise<void>;
}

export function useEsvPassages(
  bibleVersion: BibleVersion,
  customVerses: PraiseVerse[] = [],
): EsvPassagesState {
  const [passages, setPassages] = useState<Record<string, string>>(
    () => getCachedEsvPassages() ?? {},
  );
  const [status, setStatus] = useState<EsvFetchStatus>(() =>
    getCachedEsvPassages() ? 'ready' : 'idle',
  );
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const inFlightCustomKeys = useRef<Set<string>>(new Set());
  const failedCustomKeys = useRef<Set<string>>(new Set());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const load = useCallback(async (force = false) => {
    setStatus('loading');
    setError(null);
    const result = await fetchLiveEsvPassages(force);
    if (!isMountedRef.current) return;
    if (result.status === 'ready') {
      setPassages((prev) => ({ ...prev, ...result.passages }));
    }
    setStatus(result.status);
    setError(result.error);
  }, []);

  useEffect(() => {
    if (bibleVersion !== 'ESV') return;
    if (status !== 'idle') return;
    void load(false);
  }, [bibleVersion, load, status]);

  // Fetch live ESV® text for any custom verses added by the user (memory only)
  // without cancelling/dropping in-flight results on Firestore snapshot updates.
  useEffect(() => {
    if (bibleVersion !== 'ESV' || status !== 'ready') return;
    const pending = customVerses.filter((v) => {
      const key = `${v.id}:${v.reference}`;
      return (
        v.isCustom &&
        Boolean(v.reference?.trim()) &&
        !passages[v.id] &&
        !inFlightCustomKeys.current.has(key) &&
        !failedCustomKeys.current.has(key)
      );
    });
    if (pending.length === 0) return;

    pending.forEach((v) => inFlightCustomKeys.current.add(`${v.id}:${v.reference}`));

    void (async () => {
      const additions: Record<string, string> = {};
      for (const verse of pending) {
        const key = `${verse.id}:${verse.reference}`;
        try {
          const res = await lookupLiveEsvReference(verse.reference);
          if (res.ok && res.text.trim()) {
            additions[verse.id] = res.text.trim();
          } else {
            failedCustomKeys.current.add(key);
          }
        } catch {
          failedCustomKeys.current.add(key);
        } finally {
          inFlightCustomKeys.current.delete(key);
        }
      }
      if (isMountedRef.current && Object.keys(additions).length > 0) {
        setPassages((prev) => ({ ...prev, ...additions }));
      }
    })();
  }, [bibleVersion, customVerses, passages, status]);

  const retry = useCallback(async () => {
    failedCustomKeys.current.clear();
    inFlightCustomKeys.current.clear();
    await load(true);
  }, [load]);

  return {
    passages,
    status,
    error,
    retry,
  };
}
