// Server-side proxy helper for API.Bible (American Bible Society).
// Keeps API_BIBLE_KEY strictly on the Cloudflare Worker and caches short praise
// passages in isolate memory to stay comfortably within free-tier quotas.

export type ApiBibleVersion = 'NASB' | 'NKJV' | 'NIV';

const API_BIBLE_BASE = 'https://rest.api.bible/v1';

interface ApiBiblePassageEntry {
  id: string;
  queries: string[];
}

export const API_BIBLE_PASSAGE_ALLOWLIST: ApiBiblePassageEntry[] = [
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

const ALLOWLIST_ID_SET = new Set(API_BIBLE_PASSAGE_ALLOWLIST.map((e) => e.id));
export const VALID_API_BIBLE_VERSIONS: ApiBibleVersion[] = ['NASB', 'NKJV', 'NIV'];

export function isApiBibleVersion(raw: string): raw is ApiBibleVersion {
  return VALID_API_BIBLE_VERSIONS.includes(raw as ApiBibleVersion);
}

export function isAllowedApiBiblePassageId(id: string): boolean {
  return ALLOWLIST_ID_SET.has(id);
}

const BOOK_TO_USFM: Record<string, string> = {
  genesis: 'GEN', gen: 'GEN', ge: 'GEN',
  exodus: 'EXO', exod: 'EXO', ex: 'EXO',
  leviticus: 'LEV', lev: 'LEV',
  numbers: 'NUM', num: 'NUM',
  deuteronomy: 'DEU', deut: 'DEU', dt: 'DEU',
  joshua: 'JOS', josh: 'JOS',
  judges: 'JDG', judg: 'JDG',
  ruth: 'RUT',
  '1 samuel': '1SA', '1sam': '1SA', '1 sa': '1SA', '1sm': '1SA',
  '2 samuel': '2SA', '2sam': '2SA', '2 sa': '2SA', '2sm': '2SA',
  '1 kings': '1KI', '1kgs': '1KI', '1ki': '1KI',
  '2 kings': '2KI', '2kgs': '2KI', '2ki': '2KI',
  '1 chronicles': '1CH', '1chron': '1CH', '1chr': '1CH', '1ch': '1CH',
  '2 chronicles': '2CH', '2chron': '2CH', '2chr': '2CH', '2ch': '2CH',
  ezra: 'EZR',
  nehemiah: 'NEH', neh: 'NEH',
  esther: 'EST', est: 'EST',
  job: 'JOB',
  psalm: 'PSA', psalms: 'PSA', psa: 'PSA', ps: 'PSA',
  proverbs: 'PRO', prov: 'PRO', pro: 'PRO',
  ecclesiastes: 'ECC', eccl: 'ECC', ecc: 'ECC',
  'song of solomon': 'SNG', 'song of songs': 'SNG', song: 'SNG', sos: 'SNG',
  isaiah: 'ISA', isa: 'ISA',
  jeremiah: 'JER', jer: 'JER',
  lamentations: 'LAM', lam: 'LAM',
  ezekiel: 'EZK', ezek: 'EZK', ezk: 'EZK',
  daniel: 'DAN', dan: 'DAN',
  hosea: 'HOS', hos: 'HOS',
  joel: 'JOL',
  amos: 'AMO', amo: 'AMO',
  obadiah: 'OBA', obad: 'OBA',
  jonah: 'JON', jon: 'JON',
  micah: 'MIC', mic: 'MIC',
  nahum: 'NAM', nah: 'NAM',
  habakkuk: 'HAB', hab: 'HAB',
  zephaniah: 'ZEP', zeph: 'ZEP',
  haggai: 'HAG', hag: 'HAG',
  zechariah: 'ZEC', zech: 'ZEC',
  malachi: 'MAL', mal: 'MAL',
  matthew: 'MAT', matt: 'MAT', mat: 'MAT', mt: 'MAT',
  mark: 'MRK', mrk: 'MRK', mk: 'MRK',
  luke: 'LUK', luk: 'LUK', lk: 'LUK',
  john: 'JHN', jhn: 'JHN', jn: 'JHN',
  acts: 'ACT', act: 'ACT',
  romans: 'ROM', rom: 'ROM',
  '1 corinthians': '1CO', '1cor': '1CO', '1co': '1CO',
  '2 corinthians': '2CO', '2cor': '2CO', '2co': '2CO',
  galatians: 'GAL', gal: 'GAL',
  ephesians: 'EPH', eph: 'EPH',
  philippians: 'PHP', phil: 'PHP', php: 'PHP',
  colossians: 'COL', col: 'COL',
  '1 thessalonians': '1TH', '1thess': '1TH', '1th': '1TH',
  '2 thessalonians': '2TH', '2thess': '2TH', '2th': '2TH',
  '1 timothy': '1TI', '1tim': '1TI', '1ti': '1TI',
  '2 timothy': '2TI', '2tim': '2TI', '2ti': '2TI',
  titus: 'TIT', tit: 'TIT',
  philemon: 'PHM', phlm: 'PHM', phm: 'PHM',
  hebrews: 'HEB', heb: 'HEB',
  james: 'JAS', jas: 'JAS',
  '1 peter': '1PE', '1pet': '1PE', '1pe': '1PE',
  '2 peter': '2PE', '2pet': '2PE', '2pe': '2PE',
  '1 john': '1JN', '1jhn': '1JN', '1jn': '1JN',
  '2 john': '2JN', '2jhn': '2JN', '2jn': '2JN',
  '3 john': '3JN', '3jhn': '3JN', '3jn': '3JN',
  jude: 'JUD',
  revelation: 'REV', rev: 'REV',
};

export function toUsfmPassageId(rawRef: string): string | null {
  const cleaned = rawRef
    .trim()
    .replace(/[–—]/g, '-')
    .replace(/\.(\s)/g, '$1')
    .replace(/^([1-3])([A-Za-z])/, '$1 $2')
    .replace(/\s+/g, ' ');
  const match = cleaned.match(/^([1-3]?\s*[A-Za-z][A-Za-z\s]*?)\s+(\d+)(?::(\d+))?(?:\s*-\s*(?:(\d+):)?(\d+))?$/);
  if (!match) return null;

  const bookKey = match[1].trim().toLowerCase().replace(/\s+/g, ' ');
  const bookCode = BOOK_TO_USFM[bookKey];
  if (!bookCode) return null;

  const startChap = match[2];
  const startVerse = match[3];
  const endChap = match[4] ?? startChap;
  const endVerse = match[5];

  if (!startVerse) {
    return `${bookCode}.${startChap}`;
  }
  const startId = `${bookCode}.${startChap}.${startVerse}`;
  if (!endVerse) return startId;
  return `${startId}-${bookCode}.${endChap}.${endVerse}`;
}

export function toUsfmPassageIds(rawRef: string): string[] {
  const single = toUsfmPassageId(rawRef);
  if (single) return [single];

  const cleaned = rawRef
    .trim()
    .replace(/[–—]/g, '-')
    .replace(/\.(\s)/g, '$1')
    .replace(/^([1-3])([A-Za-z])/, '$1 $2')
    .replace(/\s+/g, ' ');
  const headerMatch = cleaned.match(/^([1-3]?\s*[A-Za-z][A-Za-z\s]*?)\s+(\d+):(.+)$/);
  if (!headerMatch) return [];

  const bookName = headerMatch[1].trim();
  const baseChapter = headerMatch[2];
  const segments = headerMatch[3].split(',').map((s) => s.trim()).filter(Boolean);
  if (segments.length <= 1 || segments.length > 6) return [];

  const ids: string[] = [];
  for (const seg of segments) {
    const segRef = seg.includes(':')
      ? `${bookName} ${seg}`
      : `${bookName} ${baseChapter}:${seg}`;
    const usfm = toUsfmPassageId(segRef);
    if (!usfm) return [];
    ids.push(usfm);
  }
  return ids;
}

function cleanApiBibleText(raw: string): string {
  return raw
    .replace(/\[\d+\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface BibleMeta {
  id: string;
  copyright: string;
}

const BIBLE_LIST_TTL_MS = 24 * 60 * 60 * 1000;
const PASSAGE_TTL_MS = 24 * 60 * 60 * 1000;

let bibleMetaCache: Record<ApiBibleVersion, BibleMeta | null> | null = null;
let bibleMetaCachedAt = 0;

const versionPassagesCache = new Map<
  ApiBibleVersion,
  { passages: Record<string, string>; copyright: string; cachedAt: number }
>();

const lookupCache = new Map<
  string,
  { reference: string; text: string; copyright: string; cachedAt: number }
>();
const MAX_LOOKUP_CACHE = 60;

export interface ApiBibleIdOverrides {
  NASB?: string;
  NKJV?: string;
  NIV?: string;
}

function matchBibleForVersion(
  list: Array<{ id?: string; abbreviation?: string; abbreviationLocal?: string; name?: string; copyright?: string }>,
  version: ApiBibleVersion,
  overrideId?: string,
): BibleMeta | null {
  if (overrideId && overrideId.trim()) {
    const found = list.find((b) => b.id === overrideId.trim());
    return {
      id: overrideId.trim(),
      copyright: (found?.copyright ?? `${version} via API.Bible`).trim(),
    };
  }

  const normalized = list.filter((b) => typeof b.id === 'string' && b.id.trim().length > 0);
  const candidates = normalized.filter((b) => {
    const abbr = `${b.abbreviation ?? ''} ${b.abbreviationLocal ?? ''}`.toUpperCase();
    const name = (b.name ?? '').toUpperCase();
    if (version === 'NASB') {
      return abbr.includes('NASB') || name.includes('NEW AMERICAN STANDARD');
    }
    if (version === 'NKJV') {
      return abbr.includes('NKJV') || name.includes('NEW KING JAMES');
    }
    return /\bNIV\b/.test(abbr) || name.includes('NEW INTERNATIONAL VERSION');
  });

  if (candidates.length === 0) return null;
  const preferred =
    candidates.find((b) => {
      const abbr = (b.abbreviationLocal ?? b.abbreviation ?? '').toUpperCase();
      return abbr === version;
    }) ?? candidates[0];

  return {
    id: (preferred.id as string).trim(),
    copyright: (preferred.copyright ?? `${preferred.name ?? version} via API.Bible`).trim(),
  };
}

async function resolveBibleMeta(
  apiKey: string,
  version: ApiBibleVersion,
  overrides: ApiBibleIdOverrides,
): Promise<{ ok: true; meta: BibleMeta } | { ok: false; status: number; error: string }> {
  const overrideId = overrides[version]?.trim();
  const now = Date.now();

  if (overrideId) {
    if (bibleMetaCache && bibleMetaCache[version]?.id === overrideId && now - bibleMetaCachedAt < BIBLE_LIST_TTL_MS) {
      return { ok: true, meta: bibleMetaCache[version] as BibleMeta };
    }
  } else if (bibleMetaCache && now - bibleMetaCachedAt < BIBLE_LIST_TTL_MS) {
    const cached = bibleMetaCache[version];
    if (cached) return { ok: true, meta: cached };
    return {
      ok: false,
      status: 503,
      error: `${version} is not enabled on your API.Bible key yet. Add ${version} in your API.Bible dashboard.`,
    };
  }

  let response: Response;
  try {
    response = await fetch(`${API_BIBLE_BASE}/bibles?language=eng`, {
      method: 'GET',
      headers: {
        'api-key': apiKey.trim(),
        Accept: 'application/json',
      },
    });
  } catch {
    return { ok: false, status: 502, error: 'Could not reach API.Bible right now.' };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      ok: false,
      status: 502,
      error: 'The API_BIBLE_KEY secret on seven-times-push-worker was rejected by API.Bible.',
    };
  }

  if (response.status === 429) {
    return {
      ok: false,
      status: 429,
      error: 'API.Bible rate limit reached. Please try again shortly.',
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 502,
      error: `API.Bible returned status ${response.status}.`,
    };
  }

  let payload: { data?: unknown };
  try {
    payload = (await response.json()) as { data?: unknown };
  } catch {
    return { ok: false, status: 502, error: 'Unexpected response format from API.Bible.' };
  }

  const list = Array.isArray(payload.data)
    ? (payload.data as Array<{
        id?: string;
        abbreviation?: string;
        abbreviationLocal?: string;
        name?: string;
        copyright?: string;
      }>)
    : [];

  bibleMetaCache = {
    NASB: matchBibleForVersion(list, 'NASB', overrides.NASB),
    NKJV: matchBibleForVersion(list, 'NKJV', overrides.NKJV),
    NIV: matchBibleForVersion(list, 'NIV', overrides.NIV),
  };
  bibleMetaCachedAt = now;

  const meta = bibleMetaCache[version];
  if (!meta) {
    return {
      ok: false,
      status: 503,
      error: `${version} is not enabled on your API.Bible key yet. Enable ${version} in your API.Bible dashboard.`,
    };
  }

  return { ok: true, meta };
}

async function fetchSingleUsfmPassage(
  apiKey: string,
  bibleId: string,
  passageId: string,
): Promise<{ ok: true; reference: string; text: string; copyright: string } | { ok: false; status: number; error: string }> {
  const url = new URL(`${API_BIBLE_BASE}/bibles/${encodeURIComponent(bibleId)}/passages/${encodeURIComponent(passageId)}`);
  url.searchParams.set('content-type', 'text');
  url.searchParams.set('include-notes', 'false');
  url.searchParams.set('include-titles', 'false');
  url.searchParams.set('include-chapter-numbers', 'false');
  url.searchParams.set('include-verse-numbers', 'false');
  url.searchParams.set('include-verse-spans', 'false');

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'api-key': apiKey.trim(),
        Accept: 'application/json',
      },
    });
  } catch {
    return { ok: false, status: 502, error: 'Could not reach API.Bible right now.' };
  }

  if (response.status === 404) {
    return { ok: false, status: 404, error: 'Passage not found in API.Bible.' };
  }
  if (response.status === 401 || response.status === 403) {
    return { ok: false, status: 502, error: 'API.Bible rejected access to this translation.' };
  }
  if (response.status === 429) {
    return { ok: false, status: 429, error: 'API.Bible rate limit reached. Please try again shortly.' };
  }
  if (!response.ok) {
    return { ok: false, status: 502, error: `API.Bible returned status ${response.status}.` };
  }

  let payload: { data?: { reference?: unknown; content?: unknown; copyright?: unknown } };
  try {
    payload = (await response.json()) as {
      data?: { reference?: unknown; content?: unknown; copyright?: unknown };
    };
  } catch {
    return { ok: false, status: 502, error: 'Unexpected response format from API.Bible.' };
  }

  const rawText = typeof payload.data?.content === 'string' ? cleanApiBibleText(payload.data.content) : '';
  if (!rawText) {
    return { ok: false, status: 404, error: 'No text returned for this passage.' };
  }

  const reference =
    typeof payload.data?.reference === 'string' && payload.data.reference.trim().length > 0
      ? payload.data.reference.trim()
      : passageId;
  const copyright =
    typeof payload.data?.copyright === 'string' && payload.data.copyright.trim().length > 0
      ? payload.data.copyright.trim()
      : '';

  return { ok: true, reference, text: rawText, copyright };
}

export async function fetchApiBiblePassages(
  apiKey: string,
  version: ApiBibleVersion,
  overrides: ApiBibleIdOverrides,
): Promise<
  | { ok: true; passages: Record<string, string>; copyright: string }
  | { ok: false; status: number; error: string }
> {
  const now = Date.now();
  const cached = versionPassagesCache.get(version);
  if (cached && now - cached.cachedAt < PASSAGE_TTL_MS) {
    return { ok: true, passages: cached.passages, copyright: cached.copyright };
  }

  const metaRes = await resolveBibleMeta(apiKey, version, overrides);
  if (!metaRes.ok) return metaRes;

  const { id: bibleId, copyright: defaultCopyright } = metaRes.meta;
  const passages: Record<string, string> = {};
  let copyright = defaultCopyright;

  // Bounded concurrency to stay gentle on API.Bible rate limits
  const batchSize = 6;
  for (let i = 0; i < API_BIBLE_PASSAGE_ALLOWLIST.length; i += batchSize) {
    const slice = API_BIBLE_PASSAGE_ALLOWLIST.slice(i, i + batchSize);
    const results = await Promise.all(
      slice.map(async (entry) => {
        const parts: string[] = [];
        for (const q of entry.queries) {
          const usfm = toUsfmPassageId(q);
          if (!usfm) continue;
          const res = await fetchSingleUsfmPassage(apiKey, bibleId, usfm);
          if (res.ok) {
            parts.push(res.text);
            if (!copyright && res.copyright) copyright = res.copyright;
          }
        }
        return { id: entry.id, text: parts.join(' ... ') };
      }),
    );

    for (const item of results) {
      if (item.text) passages[item.id] = item.text;
    }
  }

  if (Object.keys(passages).length === 0) {
    return {
      ok: false,
      status: 502,
      error: `Unable to load live ${version} passages from API.Bible right now.`,
    };
  }

  versionPassagesCache.set(version, { passages, copyright, cachedAt: now });
  return { ok: true, passages, copyright };
}

export async function lookupApiBiblePassage(
  apiKey: string,
  version: ApiBibleVersion,
  reference: string,
  overrides: ApiBibleIdOverrides,
): Promise<
  | { ok: true; reference: string; text: string; copyright: string }
  | { ok: false; status: number; error: string }
> {
  const usfmIds = toUsfmPassageIds(reference);
  if (usfmIds.length === 0) {
    return {
      ok: false,
      status: 400,
      error: 'Please enter a valid Scripture reference (e.g., Psalm 23:1-2 or Romans 8:28).',
    };
  }

  const cacheKey = `${version}:${usfmIds.join(',')}`;
  const now = Date.now();
  const cached = lookupCache.get(cacheKey);
  if (cached && now - cached.cachedAt < PASSAGE_TTL_MS) {
    return {
      ok: true,
      reference: cached.reference,
      text: cached.text,
      copyright: cached.copyright,
    };
  }

  const metaRes = await resolveBibleMeta(apiKey, version, overrides);
  if (!metaRes.ok) return metaRes;

  const texts: string[] = [];
  let canonicalRef = reference.trim();
  let copyright = metaRes.meta.copyright;

  for (let i = 0; i < usfmIds.length; i++) {
    const result = await fetchSingleUsfmPassage(apiKey, metaRes.meta.id, usfmIds[i]);
    if (!result.ok) return result;
    texts.push(result.text);
    if (i === 0 && usfmIds.length === 1) {
      canonicalRef = result.reference;
    }
    if (result.copyright) {
      copyright = result.copyright;
    }
  }

  const combinedText = texts.join(' ... ');
  if (combinedText.length > 1800) {
    return {
      ok: false,
      status: 400,
      error: 'Please choose a shorter passage (a few verses) for your praise library.',
    };
  }

  if (lookupCache.size >= MAX_LOOKUP_CACHE) {
    const oldestKey = lookupCache.keys().next().value;
    if (oldestKey !== undefined) lookupCache.delete(oldestKey);
  }
  lookupCache.set(cacheKey, {
    reference: canonicalRef,
    text: combinedText,
    copyright,
    cachedAt: now,
  });

  return { ok: true, reference: canonicalRef, text: combinedText, copyright };
}
