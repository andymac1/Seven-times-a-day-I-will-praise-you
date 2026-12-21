import { useCallback, useEffect, useState } from 'react';
import type { BibleVersion } from '../types';
import {
  fetchLiveEsvPassages,
  getCachedEsvPassages,
  type EsvFetchStatus,
} from '../utils/esvApi';

export interface EsvPassagesState {
  passages: Record<string, string>;
  status: EsvFetchStatus;
  error: string | null;
  retry: () => Promise<void>;
}

export function useEsvPassages(bibleVersion: BibleVersion): EsvPassagesState {
  const [passages, setPassages] = useState<Record<string, string>>(
    () => getCachedEsvPassages() ?? {},
  );
  const [status, setStatus] = useState<EsvFetchStatus>(() =>
    getCachedEsvPassages() ? 'ready' : 'idle',
  );
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    setStatus('loading');
    setError(null);
    const result = await fetchLiveEsvPassages(force);
    setPassages(result.passages);
    setStatus(result.status);
    setError(result.error);
  }, []);

  useEffect(() => {
    if (bibleVersion !== 'ESV') return;
    if (status !== 'idle') return;
    void load(false);
  }, [bibleVersion, load, status]);

  const retry = useCallback(async () => {
    await load(true);
  }, [load]);

  return {
    passages,
    status,
    error,
    retry,
  };
}
