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
  const isMountedRef = useRef(true);
  const inFlightCustomKeys = useRef<Set<string>>(new Set());
  const failedCustomKeys = useRef<Set<string>>(new Set());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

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
    if (!isMountedRef.current) return;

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
      const key = `${activeApiVersion}:${v.id}:${v.reference}`;
      return (
        Boolean(v.reference?.trim()) &&
        !activeBucket.passages[v.id] &&
        !inFlightCustomKeys.current.has(key) &&
        !failedCustomKeys.current.has(key)
      );
    });
    if (missing.length === 0) return;

    missing.forEach((v) =>
      inFlightCustomKeys.current.add(`${activeApiVersion}:${v.id}:${v.reference}`),
    );

    const version = activeApiVersion;

    // Fetch in small batches to avoid tripping API.Bible rate limits, and never
    // cancel/discard in-flight results just because Firestore onSnapshot emitted a
    // new customVerses array reference while the request was pending.
    void (async () => {
      const batchSize = 3;
      for (let i = 0; i < missing.length; i += batchSize) {
        const slice = missing.slice(i, i + batchSize);
        const results = await Promise.all(
          slice.map(async (v) => {
            const key = `${version}:${v.id}:${v.reference}`;
            try {
              const res = await lookupLiveApiBibleReference(version, v.reference);
              if (res.ok && res.text.trim()) {
                return { id: v.id, key, text: res.text.trim() };
              }
              failedCustomKeys.current.add(key);
              return null;
            } catch {
              failedCustomKeys.current.add(key);
              return null;
            } finally {
              inFlightCustomKeys.current.delete(key);
            }
          }),
        );

        if (!isMountedRef.current) return;

        const updates: Record<string, string> = {};
        for (const item of results) {
          if (item) updates[item.id] = item.text;
        }
        if (Object.keys(updates).length > 0) {
          setBuckets((prev) => {
            const existing = prev[version] ?? EMPTY_BUCKET;
            return {
              ...prev,
              [version]: {
                ...existing,
                passages: { ...existing.passages, ...updates },
              },
            };
          });
        }
      }
    })();
  }, [activeApiVersion, activeBucket.passages, activeBucket.status, customVerses]);

  const retry = useCallback(async () => {
    if (!activeApiVersion) return;
    for (const key of Array.from(failedCustomKeys.current)) {
      if (key.startsWith(`${activeApiVersion}:`)) {
        failedCustomKeys.current.delete(key);
      }
    }
    for (const key of Array.from(inFlightCustomKeys.current)) {
      if (key.startsWith(`${activeApiVersion}:`)) {
        inFlightCustomKeys.current.delete(key);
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
