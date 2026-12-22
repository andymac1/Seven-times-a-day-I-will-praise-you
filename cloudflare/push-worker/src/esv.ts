// Server-side proxy helper for Crossway's official ESV® API (non-commercial use).
// No copyrighted Scripture text is stored in this repository; passages are fetched
// live using the server-side ESV_API_KEY secret and strictly limited to the app's
// 31 curated praise passages (~45 verses total, well within Crossway's 500-verse limit).

export const ESV_COPYRIGHT_NOTICE =
  'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.';

interface EsvPassageEntry {
  id: string;
  queries: string[];
}

export const ESV_PASSAGE_ALLOWLIST: EsvPassageEntry[] = [
  { id: 'ps-119-164', queries: ['Psalm 119:164'] },
  { id: 'ps-113-3', queries: ['Psalm 113:3'] },
  { id: 'lam-3-22-23', queries: ['Lamentations 3:22-23'] },
  { id: 'ps-92-1-2', queries: ['Psalm 92:1-2'] },
  { id: 'ps-118-24', queries: ['Psalm 118:24'] },
  { id: 'ps-5-3', queries: ['Psalm 5:3'] },
  { id: 'ps-143-8', queries: ['Psalm 143:8'] },
  { id: 'ps-103-1-2', queries: ['Psalm 103:1-2'] },
  { id: 'ps-145-2', queries: ['Psalm 145:2'] },
  { id: 'ps-100-4-5', queries: ['Psalm 100:4-5'] },
  { id: 'ps-34-1', queries: ['Psalm 34:1'] },
  { id: '1-thess-5-16-18', queries: ['1 Thessalonians 5:16-18'] },
  { id: 'phil-4-4-7', queries: ['Philippians 4:4', 'Philippians 4:6'] },
  { id: 'ps-28-7', queries: ['Psalm 28:7'] },
  { id: 'ps-19-1', queries: ['Psalm 19:1'] },
  { id: 'ps-139-14', queries: ['Psalm 139:14'] },
  { id: 'ps-136-1', queries: ['Psalm 136:1'] },
  { id: 'col-3-15-17', queries: ['Colossians 3:15', 'Colossians 3:17'] },
  { id: 'eph-5-19-20', queries: ['Ephesians 5:19-20'] },
  { id: 'heb-13-15', queries: ['Hebrews 13:15'] },
  { id: 'ps-146-1-2', queries: ['Psalm 146:1-2'] },
  { id: 'ps-107-1', queries: ['Psalm 107:1'] },
  { id: 'ps-63-3-4', queries: ['Psalm 63:3-4'] },
  { id: 'ps-42-8', queries: ['Psalm 42:8'] },
  { id: 'ps-150-6', queries: ['Psalm 150:6'] },
  { id: 'ps-4-8', queries: ['Psalm 4:8'] },
  { id: 'isa-25-1', queries: ['Isaiah 25:1'] },
  { id: 'ps-95-1-2', queries: ['Psalm 95:1-2'] },
  { id: 'ps-9-7-8', queries: ['Psalm 9:7-8'] },
  { id: 'ps-119-137', queries: ['Psalm 119:137'] },
  { id: 'ps-89-14', queries: ['Psalm 89:14'] },
];

const ALLOWLIST_ID_SET = new Set(ESV_PASSAGE_ALLOWLIST.map((entry) => entry.id));

// Short-lived in-memory cache per Worker isolate (respects Crossway rate limits
// and keeps at most 31 short praise passages in memory).
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
let cachedPassages: Record<string, string> | null = null;
let cachedAtMs = 0;

function cleanPassageText(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/\(\s*ESV\s*\)\s*$/i, '')
    .trim();
}

export function isAllowedEsvPassageId(id: string): boolean {
  return ALLOWLIST_ID_SET.has(id);
}

export async function fetchEsvPassages(
  apiKey: string,
): Promise<{ ok: true; passages: Record<string, string> } | { ok: false; status: number; error: string }> {
  const now = Date.now();
  if (cachedPassages && now - cachedAtMs < CACHE_TTL_MS) {
    return { ok: true, passages: cachedPassages };
  }

  const allQueries: string[] = [];
  for (const entry of ESV_PASSAGE_ALLOWLIST) {
    for (const q of entry.queries) {
      allQueries.push(q);
    }
  }

  const apiUrl = new URL('https://api.esv.org/v3/passage/text/');
  apiUrl.searchParams.set('q', allQueries.join('; '));
  apiUrl.searchParams.set('include-passage-references', 'false');
  apiUrl.searchParams.set('include-verse-numbers', 'false');
  apiUrl.searchParams.set('include-first-verse-numbers', 'false');
  apiUrl.searchParams.set('include-footnotes', 'false');
  apiUrl.searchParams.set('include-footnote-body', 'false');
  apiUrl.searchParams.set('include-headings', 'false');
  apiUrl.searchParams.set('include-short-copyright', 'false');
  apiUrl.searchParams.set('include-selahs', 'false');
  apiUrl.searchParams.set('indent-poetry', 'false');
  apiUrl.searchParams.set('horizontal-lines', 'false');

  let response: Response;
  try {
    response = await fetch(apiUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Token ${apiKey.trim()}`,
      },
    });
  } catch {
    return { ok: false, status: 502, error: 'Could not reach the ESV API right now.' };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      status: 502,
      error: 'The ESV_API_KEY secret on the Cloudflare Worker was rejected by api.esv.org.',
    };
  }

  if (response.status === 429) {
    return {
      ok: false,
      status: 429,
      error: 'ESV API rate limit reached. Please try again in a few minutes.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 502,
      error: `ESV API returned status ${response.status}.`,
    };
  }

  let payload: { passages?: unknown };
  try {
    payload = (await response.json()) as { passages?: unknown };
  } catch {
    return { ok: false, status: 502, error: 'Unexpected response format from ESV API.' };
  }

  const rawPassages = Array.isArray(payload.passages)
    ? payload.passages.map((item) => (typeof item === 'string' ? cleanPassageText(item) : ''))
    : [];

  if (rawPassages.length !== allQueries.length) {
    return {
      ok: false,
      status: 502,
      error: 'ESV API returned an unexpected number of passages.',
    };
  }

  const mapped: Record<string, string> = {};
  let cursor = 0;
  for (const entry of ESV_PASSAGE_ALLOWLIST) {
    const parts: string[] = [];
    for (let i = 0; i < entry.queries.length; i++) {
      const part = rawPassages[cursor++];
      if (part) parts.push(part);
    }
    if (parts.length > 0) {
      mapped[entry.id] = parts.join(' ... ');
    }
  }

  cachedPassages = mapped;
  cachedAtMs = now;
  return { ok: true, passages: mapped };
}

const BIBLE_REF_RE = /^[1-3]?\s*[A-Za-z][A-Za-z.\s]{0,24}\d+(?::\d+)?(?:\s*[-–—,]\s*\d+(?::\d+)?)*$/;
const MAX_LOOKUP_CACHE = 50;
const lookupCache = new Map<string, { reference: string; text: string; cachedAt: number }>();

export function isValidBibleReference(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length >= 3 && trimmed.length <= 80 && BIBLE_REF_RE.test(trimmed);
}

export async function lookupEsvPassage(
  apiKey: string,
  reference: string,
): Promise<
  | { ok: true; reference: string; text: string }
  | { ok: false; status: number; error: string }
> {
  const trimmed = reference.trim();
  if (!isValidBibleReference(trimmed)) {
    return {
      ok: false,
      status: 400,
      error: 'Please enter a valid Scripture reference (e.g., Psalm 23:1-2 or Romans 8:28).',
    };
  }

  const cacheKey = trimmed.toLowerCase().replace(/\s+/g, ' ');
  const now = Date.now();
  const cached = lookupCache.get(cacheKey);
  if (cached && now - cached.cachedAt < CACHE_TTL_MS) {
    return { ok: true, reference: cached.reference, text: cached.text };
  }

  const apiUrl = new URL('https://api.esv.org/v3/passage/text/');
  apiUrl.searchParams.set('q', trimmed);
  apiUrl.searchParams.set('include-passage-references', 'false');
  apiUrl.searchParams.set('include-verse-numbers', 'false');
  apiUrl.searchParams.set('include-first-verse-numbers', 'false');
  apiUrl.searchParams.set('include-footnotes', 'false');
  apiUrl.searchParams.set('include-footnote-body', 'false');
  apiUrl.searchParams.set('include-headings', 'false');
  apiUrl.searchParams.set('include-short-copyright', 'false');
  apiUrl.searchParams.set('include-selahs', 'false');
  apiUrl.searchParams.set('indent-poetry', 'false');
  apiUrl.searchParams.set('horizontal-lines', 'false');

  let response: Response;
  try {
    response = await fetch(apiUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Token ${apiKey.trim()}`,
      },
    });
  } catch {
    return { ok: false, status: 502, error: 'Could not reach the ESV API right now.' };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      status: 502,
      error: 'The ESV_API_KEY secret on the Cloudflare Worker was rejected by api.esv.org.',
    };
  }

  if (response.status === 429) {
    return {
      ok: false,
      status: 429,
      error: 'ESV API rate limit reached. Please try again shortly.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 502,
      error: `ESV API returned status ${response.status}.`,
    };
  }

  let payload: { canonical?: unknown; passages?: unknown };
  try {
    payload = (await response.json()) as { canonical?: unknown; passages?: unknown };
  } catch {
    return { ok: false, status: 502, error: 'Unexpected response format from ESV API.' };
  }

  const firstRaw = Array.isArray(payload.passages) && typeof payload.passages[0] === 'string'
    ? cleanPassageText(payload.passages[0])
    : '';
  if (!firstRaw) {
    return {
      ok: false,
      status: 404,
      error: `No ESV® passage found for "${trimmed}".`,
    };
  }

  if (firstRaw.length > 1500) {
    return {
      ok: false,
      status: 400,
      error: 'Please choose a shorter passage (a few verses) for your praise library.',
    };
  }

  const canonical =
    typeof payload.canonical === 'string' && payload.canonical.trim().length > 0
      ? payload.canonical.trim()
      : trimmed;

  if (lookupCache.size >= MAX_LOOKUP_CACHE) {
    const oldestKey = lookupCache.keys().next().value;
    if (oldestKey !== undefined) lookupCache.delete(oldestKey);
  }
  lookupCache.set(cacheKey, { reference: canonical, text: firstRaw, cachedAt: now });

  return { ok: true, reference: canonical, text: firstRaw };
}

