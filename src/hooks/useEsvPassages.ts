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
  const attemptedCustomIds = useRef<Set<string>>(new Set());

  const load = useCallback(async (force = false) => {
    setStatus('loading');
    setError(null);
    const result = await fetchLiveEsvPassages(force);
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
  useEffect(() => {
    if (bibleVersion !== 'ESV' || status !== 'ready') return;
    const pending = customVerses.filter(
      (v) => v.isCustom && !passages[v.id] && !attemptedCustomIds.current.has(v.id),
    );
    if (pending.length === 0) return;

    pending.forEach((v) => attemptedCustomIds.current.add(v.id));
    let cancelled = false;

    void (async () => {
      const additions: Record<string, string> = {};
      for (const verse of pending) {
        const res = await lookupLiveEsvReference(verse.reference);
        if (res.ok) {
          additions[verse.id] = res.text;
        }
      }
      if (!cancelled && Object.keys(additions).length > 0) {
        setPassages((prev) => ({ ...prev, ...additions }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bibleVersion, customVerses, passages, status]);

  const retry = useCallback(async () => {
    attemptedCustomIds.current.clear();
    await load(true);
  }, [load]);

  return {
    passages,
    status,
    error,
    retry,
  };
}
