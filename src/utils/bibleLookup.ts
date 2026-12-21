// Looks up public-domain Scripture text (WEB & KJV) automatically from a reference
// using bible-api.com (no API key required, CORS-enabled).

const REF_RE = /^[1-3]?\s*[A-Za-z][A-Za-z\s]{0,24}\d+(?::\d+)?(?:\s*[-–—,]\s*\d+(?::\d+)?)*$/;

function cleanVerseText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function normalizeReference(raw: string): string {
  return raw
    .trim()
    .replace(/^Psalms\s+/i, 'Psalm ')
    .replace(/\s*-\s*/g, '–')
    .replace(/\s+/g, ' ');
}

export function isValidReferenceInput(raw: string): boolean {
  const trimmed = raw.trim();
  return trimmed.length >= 3 && trimmed.length <= 80 && REF_RE.test(trimmed);
}

async function fetchFromBibleApi(
  reference: string,
  translation: 'web' | 'kjv',
): Promise<{ ok: true; reference: string; text: string } | { ok: false; error: string }> {
  const encoded = encodeURIComponent(reference.trim());
  let response: Response;
  try {
    response = await fetch(`https://bible-api.com/${encoded}?translation=${translation}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  } catch {
    return { ok: false, error: 'Could not reach the Scripture lookup service. Check your connection.' };
  }

  if (response.status === 404) {
    return {
      ok: false,
      error: `We couldn't find "${reference.trim()}". Try a format like "Psalm 23:1-2" or "Romans 8:28".`,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: `Scripture lookup returned status ${response.status}. Please try again.`,
    };
  }

  let data: { reference?: unknown; text?: unknown };
  try {
    data = (await response.json()) as { reference?: unknown; text?: unknown };
  } catch {
    return { ok: false, error: 'Unexpected response from the Scripture lookup service.' };
  }

  const text = typeof data.text === 'string' ? cleanVerseText(data.text) : '';
  if (!text) {
    return {
      ok: false,
      error: `No verse text found for "${reference.trim()}".`,
    };
  }

  if (text.length > 1500) {
    return {
      ok: false,
      error: 'Please choose a shorter passage (a few verses) so it fits cleanly on praise cards.',
    };
  }

  const ref =
    typeof data.reference === 'string' && data.reference.trim().length > 0
      ? normalizeReference(data.reference)
      : normalizeReference(reference);

  return { ok: true, reference: ref, text };
}

export async function lookupPublicDomainVerse(reference: string): Promise<
  | { ok: true; reference: string; webText: string; kjvText: string }
  | { ok: false; error: string }
> {
  const trimmed = reference.trim();
  if (!isValidReferenceInput(trimmed)) {
    return {
      ok: false,
      error: 'Enter a Scripture reference like "Psalm 23:1-2", "John 3:16", or "Romans 8:28".',
    };
  }

  const [webResult, kjvResult] = await Promise.all([
    fetchFromBibleApi(trimmed, 'web'),
    fetchFromBibleApi(trimmed, 'kjv'),
  ]);

  if (!webResult.ok && !kjvResult.ok) {
    return { ok: false, error: webResult.error };
  }

  const canonical = webResult.ok ? webResult.reference : kjvResult.ok ? kjvResult.reference : normalizeReference(trimmed);
  const webText = webResult.ok ? webResult.text : kjvResult.ok ? kjvResult.text : '';
  const kjvText = kjvResult.ok ? kjvResult.text : webText;

  return {
    ok: true,
    reference: canonical,
    webText,
    kjvText,
  };
}
