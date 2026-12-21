// Client helper for fetching official live ESV® passages through the
// app's Cloudflare Worker proxy (keeps ESV_API_KEY strictly on the server).
// Passages are held in memory only for the active session (not persisted to localStorage).

const PUSH_API_URL = (import.meta.env.VITE_PUSH_API_URL ?? '')
  .trim()
  .replace(/\/+$/, '');

export type EsvFetchStatus = 'idle' | 'loading' | 'ready' | 'unconfigured' | 'error';

export interface EsvFetchResult {
  status: EsvFetchStatus;
  passages: Record<string, string>;
  error: string | null;
}

let memoryCache: Record<string, string> | null = null;
let inflightPromise: Promise<EsvFetchResult> | null = null;

export function isEsvProxyConfigured(): boolean {
  return PUSH_API_URL.length > 0;
}

export function getCachedEsvPassages(): Record<string, string> | null {
  return memoryCache;
}

export async function fetchLiveEsvPassages(force = false): Promise<EsvFetchResult> {
  if (!PUSH_API_URL) {
    return {
      status: 'unconfigured',
      passages: {},
      error:
        'Connect your Cloudflare Worker by setting VITE_PUSH_API_URL, then add ESV_API_KEY as a secret on that Worker.',
    };
  }

  if (!force && memoryCache) {
    return {
      status: 'ready',
      passages: memoryCache,
      error: null,
    };
  }

  if (!force && inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = (async (): Promise<EsvFetchResult> => {
    try {
      const response = await fetch(`${PUSH_API_URL}/api/esv`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
      });

      let payload: { passages?: unknown; error?: unknown } = {};
      try {
        payload = (await response.json()) as { passages?: unknown; error?: unknown };
      } catch {
        payload = {};
      }

      if (response.status === 503) {
        return {
          status: 'unconfigured',
          passages: {},
          error:
            'Add your free non-commercial ESV_API_KEY from api.esv.org to seven-times-push-worker (Settings → Variables and Secrets), then tap Retry.',
        };
      }

      if (!response.ok) {
        const message =
          typeof payload.error === 'string' && payload.error.trim().length > 0
            ? payload.error.trim()
            : `Unable to load live ESV® passages (status ${response.status}).`;
        return {
          status: 'error',
          passages: {},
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
          error: 'The ESV® proxy returned no passages. Check your Worker deployment and API key.',
        };
      }

      memoryCache = cleaned;
      return {
        status: 'ready',
        passages: cleaned,
        error: null,
      };
    } catch {
      return {
        status: 'error',
        passages: {},
        error:
          'Could not reach your Cloudflare Worker for live ESV® passages. Make sure the latest Worker code is deployed and ALLOWED_ORIGINS includes this site.',
      };
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}
