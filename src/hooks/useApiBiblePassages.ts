import { useCallback, useEffect, useRef, useState } from 'react';
import type { BibleVersion, PraiseVerse } from '../types';
import {
  fetchLiveApiBiblePassages,
  isApiBibleVersion,
  lookupLiveApiBibleReference,
  type ApiBibleFetchStatus,
  type ApiBibleVersion,
} from '../utils/apiBible';

export interface ApiBiblePassagesState {
  status: ApiBibleFetchStatus;
  passages: Record<string, string>;
  copyright: string;
  error: string | null;
  retry: () => Promise<void>;
}

interface VersionBucket {
  status: ApiBibleFetchStatus;
  passages: Record<string, string>;
  copyright: string;
  error: string | null;
}

const EMPTY_BUCKET: VersionBucket = {
  status: 'idle',
  passages: {},
  copyright: '',
  error: null,
};

export function useApiBiblePassages(
  bibleVersion: BibleVersion,
  customVerses: PraiseVerse[] = [],
): ApiBiblePassagesState {
  const [buckets, setBuckets] = useState<Partial<Record<ApiBibleVersion, VersionBucket>>>({});
  const attemptedCustomKeys = useRef<Set<string>>(new Set());

  const activeApiVersion: ApiBibleVersion | null = isApiBibleVersion(bibleVersion)
    ? bibleVersion
    : null;

  const activeBucket: VersionBucket = activeApiVersion
    ? (buckets[activeApiVersion] ?? EMPTY_BUCKET)
    : EMPTY_BUCKET;

  const load = useCallback(async (version: ApiBibleVersion, force = false) => {
    setBuckets((prev) => ({
      ...prev,
      [version]: {
        status: 'loading',
        passages: prev[version]?.passages ?? {},
        copyright: prev[version]?.copyright ?? '',
        error: null,
      },
    }));

    const result = await fetchLiveApiBiblePassages(version, force);
    if (result.status === 'ready') {
      setBuckets((prev) => ({
        ...prev,
        [version]: {
          status: 'ready',
          passages: { ...(prev[version]?.passages ?? {}), ...result.passages },
          copyright: result.copyright,
          error: null,
        },
      }));
    } else {
      setBuckets((prev) => ({
        ...prev,
        [version]: {
          status: result.status,
          passages: prev[version]?.passages ?? {},
          copyright: prev[version]?.copyright ?? '',
          error: result.error,
        },
      }));
    }
  }, []);

  useEffect(() => {
    if (!activeApiVersion) return;
    const currentStatus = buckets[activeApiVersion]?.status ?? 'idle';
    if (currentStatus !== 'idle') return;
    void load(activeApiVersion, false);
  }, [activeApiVersion, buckets, load]);

  useEffect(() => {
    if (!activeApiVersion || activeBucket.status !== 'ready') return;
    const missing = customVerses.filter((v) => {
      const key = `${activeApiVersion}:${v.id}`;
      return !activeBucket.passages[v.id] && !attemptedCustomKeys.current.has(key);
    });
    if (missing.length === 0) return;

    missing.forEach((v) => attemptedCustomKeys.current.add(`${activeApiVersion}:${v.id}`));
    let cancelled = false;

    void Promise.all(
      missing.map(async (v) => {
        const res = await lookupLiveApiBibleReference(activeApiVersion, v.reference);
        return res.ok ? { id: v.id, text: res.text } : null;
      }),
    ).then((items) => {
      if (cancelled) return;
      const updates: Record<string, string> = {};
      for (const item of items) {
        if (item) updates[item.id] = item.text;
      }
      if (Object.keys(updates).length > 0) {
        setBuckets((prev) => {
          const existing = prev[activeApiVersion] ?? EMPTY_BUCKET;
          return {
            ...prev,
            [activeApiVersion]: {
              ...existing,
              passages: { ...existing.passages, ...updates },
            },
          };
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeApiVersion, activeBucket.passages, activeBucket.status, customVerses]);

  const retry = useCallback(async () => {
    if (!activeApiVersion) return;
    for (const key of Array.from(attemptedCustomKeys.current)) {
      if (key.startsWith(`${activeApiVersion}:`)) {
        attemptedCustomKeys.current.delete(key);
      }
    }
    await load(activeApiVersion, true);
  }, [activeApiVersion, load]);

  return {
    status: activeBucket.status,
    passages: activeBucket.passages,
    copyright: activeBucket.copyright,
    error: activeBucket.error,
    retry,
  };
}
