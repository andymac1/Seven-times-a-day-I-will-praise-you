// Client helper for fetching live NASB, NKJV, and NIV passages through the
// app's Cloudflare Worker proxy (keeps API_BIBLE_KEY strictly on the server).
// Copyrighted Scripture text is held in session memory only (never persisted).

import type { BibleVersion } from '../types';

export type ApiBibleVersion = Extract<BibleVersion, 'NASB' | 'NKJV' | 'NIV'>;

export const API_BIBLE_VERSIONS: ApiBibleVersion[] = ['NASB', 'NKJV', 'NIV'];

export function isApiBibleVersion(version: BibleVersion): version is ApiBibleVersion {
  return API_BIBLE_VERSIONS.includes(version as ApiBibleVersion);
}

const PUSH_API_URL = (import.meta.env.VITE_PUSH_API_URL ?? '')
  .trim()
  .replace(/\/+$/, '');

export type ApiBibleFetchStatus = 'idle' | 'loading' | 'ready' | 'unconfigured' | 'error';

export interface ApiBibleFetchResult {
  status: ApiBibleFetchStatus;
  passages: Record<string, string>;
  copyright: string;
  error: string | null;
}

const memoryCache = new Map<ApiBibleVersion, { passages: Record<string, string>; copyright: string }>();
const inflightMap = new Map<ApiBibleVersion, Promise<ApiBibleFetchResult>>();
const lookupMemoryCache = new Map<string, { reference: string; text: string; copyright: string }>();

export async function fetchLiveApiBiblePassages(
  version: ApiBibleVersion,
  force = false,
): Promise<ApiBibleFetchResult> {
  if (!PUSH_API_URL) {
    return {
      status: 'unconfigured',
      passages: {},
      copyright: '',
      error: `Connect your Cloudflare Worker by setting VITE_PUSH_API_URL, then add API_BIBLE_KEY as a secret on that Worker for live ${version} passages.`,
    };
  }

  if (!force) {
    const cached = memoryCache.get(version);
    if (cached) {
      return {
        status: 'ready',
        passages: cached.passages,
        copyright: cached.copyright,
        error: null,
      };
    }
    const inflight = inflightMap.get(version);
    if (inflight) return inflight;
  }

  const promise = (async (): Promise<ApiBibleFetchResult> => {
    try {
      const response = await fetch(
        `${PUSH_API_URL}/api/bible?version=${encodeURIComponent(version)}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
        },
      );

      let payload: { passages?: unknown; copyright?: unknown; error?: unknown } = {};
      try {
        payload = (await response.json()) as {
          passages?: unknown;
          copyright?: unknown;
          error?: unknown;
        };
      } catch {
        payload = {};
      }

      if (response.status === 503) {
        const message =
          typeof payload.error === 'string' && payload.error.trim().length > 0
            ? payload.error.trim()
            : `Add your free non-commercial API_BIBLE_KEY from api.bible to seven-times-push-worker (Settings → Variables and Secrets), enable ${version}, then tap Retry.`;
        return {
          status: 'unconfigured',
          passages: {},
          copyright: '',
          error: message,
        };
      }

      if (!response.ok) {
        const message =
          typeof payload.error === 'string' && payload.error.trim().length > 0
            ? payload.error.trim()
            : `Unable to load live ${version} passages (status ${response.status}).`;
        return {
          status: 'error',
          passages: {},
          copyright: '',
          error: message,
        };
      }

      const raw =
        payload.passages && typeof payload.passages === 'object'
          ? (payload.passages as Record<string, unknown>)
          : {};
      const cleaned: Record<string, string> = {};
      for (const [id, value] of Object.entries(raw)) {
        if (typeof value === 'string' && value.trim().length > 0) {
          cleaned[id] = value.trim();
        }
      }

      if (Object.keys(cleaned).length === 0) {
        return {
          status: 'error',
          passages: {},
          copyright: '',
          error: `API.Bible returned no ${version} passages. Check your Worker key and enabled Bibles.`,
        };
      }

      const copyright =
        typeof payload.copyright === 'string' ? payload.copyright.trim() : '';
      memoryCache.set(version, { passages: cleaned, copyright });
      return {
        status: 'ready',
        passages: cleaned,
        copyright,
        error: null,
      };
    } catch {
      return {
        status: 'error',
        passages: {},
        copyright: '',
        error: `Could not reach your Cloudflare Worker for live ${version} passages. Make sure the latest Worker code is deployed.`,
      };
    } finally {
      inflightMap.delete(version);
    }
  })();

  inflightMap.set(version, promise);
  return promise;
}

export async function lookupLiveApiBibleReference(
  version: ApiBibleVersion,
  reference: string,
): Promise<
  | { ok: true; reference: string; text: string; copyright: string }
  | { ok: false; status: ApiBibleFetchStatus; error: string }
> {
  if (!PUSH_API_URL) {
    return {
      ok: false,
      status: 'unconfigured',
      error: `Cloudflare Worker URL is not configured for live ${version} lookups.`,
    };
  }

  const trimmed = reference.trim();
  const key = `${version}:${trimmed.toLowerCase().replace(/\s+/g, ' ')}`;
  const cached = lookupMemoryCache.get(key);
  if (cached) {
    return { ok: true, ...cached };
  }

  try {
    const response = await fetch(
      `${PUSH_API_URL}/api/bible/lookup?version=${encodeURIComponent(version)}&q=${encodeURIComponent(trimmed)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
      },
    );

    let payload: {
      reference?: unknown;
      text?: unknown;
      copyright?: unknown;
      error?: unknown;
    } = {};
    try {
      payload = (await response.json()) as {
        reference?: unknown;
        text?: unknown;
        copyright?: unknown;
        error?: unknown;
      };
    } catch {
      payload = {};
    }

    if (response.status === 503) {
      return {
        ok: false,
        status: 'unconfigured',
        error:
          typeof payload.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : `API_BIBLE_KEY is not configured on seven-times-push-worker for ${version}.`,
      };
    }

    if (!response.ok) {
      const msg =
        typeof payload.error === 'string' && payload.error.trim()
          ? payload.error.trim()
          : `Unable to look up ${version} passage (status ${response.status}).`;
      return { ok: false, status: 'error', error: msg };
    }

    const text = typeof payload.text === 'string' ? payload.text.trim() : '';
    const ref =
      typeof payload.reference === 'string' && payload.reference.trim()
        ? payload.reference.trim()
        : trimmed;
    const copyright =
      typeof payload.copyright === 'string' ? payload.copyright.trim() : '';
    if (!text) {
      return {
        ok: false,
        status: 'error',
        error: `No ${version} text returned for "${trimmed}".`,
      };
    }

    lookupMemoryCache.set(key, { reference: ref, text, copyright });
    return { ok: true, reference: ref, text, copyright };
  } catch {
    return {
      ok: false,
      status: 'error',
      error: `Could not reach the Cloudflare Worker for ${version} lookup.`,
    };
  }
}
