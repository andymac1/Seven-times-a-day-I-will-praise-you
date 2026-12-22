import {
  fetchApiBiblePassages,
  isAllowedApiBiblePassageId,
  isApiBibleVersion,
  lookupApiBiblePassage,
  type ApiBibleIdOverrides,
} from './apiBible';
import {
  ESV_COPYRIGHT_NOTICE,
  fetchEsvPassages,
  isAllowedEsvPassageId,
  isValidBibleReference,
  lookupEsvPassage,
} from './esv';
import {
  getVerseForPush,
  getWatchLabel,
  type BibleVersion,
  type CatalogVerse,
  type PushVerse,
  type TimeOfDayBucket,
} from './verses';
import {
  isAllowedPushEndpoint,
  sendWebPush,
  sha256Hex,
  timingSafeEqualHex,
  type VapidConfig,
} from './webpush';

interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
  ESV_API_KEY?: string;
  API_BIBLE_KEY?: string;
  API_BIBLE_ID_NASB?: string;
  API_BIBLE_ID_NKJV?: string;
  API_BIBLE_ID_NIV?: string;
}

interface SubscriptionRow {
  endpoint_hash: string;
  endpoint: string;
  p256dh: string;
  auth_key: string;
  auth_hash: string;
  timezone: string;
  times_json: string;
  enabled_json: string;
  last_sent_key: string | null;
}

interface SubscriptionPrefs {
  bibleVersion: BibleVersion;
  hiddenVerseIds: string[];
  customVerses: CatalogVerse[];
}

interface PrefsRow {
  endpoint_hash: string;
  bible_version: string;
  hidden_ids_json: string;
  custom_verses_json: string;
}

const VALID_BIBLE_VERSIONS: BibleVersion[] = ['WEB', 'KJV', 'ESV', 'NASB', 'NKJV', 'NIV'];
const VALID_BUCKETS: TimeOfDayBucket[] = ['morning', 'midday', 'evening', 'any'];
let prefsTableReady = false;

async function ensurePrefsTable(db: D1Database): Promise<void> {
  if (prefsTableReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS subscription_prefs (
        endpoint_hash TEXT PRIMARY KEY,
        bible_version TEXT NOT NULL DEFAULT 'WEB',
        hidden_ids_json TEXT NOT NULL DEFAULT '[]',
        custom_verses_json TEXT NOT NULL DEFAULT '[]',
        updated_at INTEGER NOT NULL
      )`,
    )
    .run();
  prefsTableReady = true;
}

function parsePrefsFromRow(row?: PrefsRow | null): SubscriptionPrefs {
  if (!row) {
    return { bibleVersion: 'WEB', hiddenVerseIds: [], customVerses: [] };
  }
  const bibleVersion: BibleVersion = VALID_BIBLE_VERSIONS.includes(
    row.bible_version as BibleVersion,
  )
    ? (row.bible_version as BibleVersion)
    : 'WEB';
  let hiddenVerseIds: string[] = [];
  let customVerses: CatalogVerse[] = [];
  try {
    const parsedHidden = JSON.parse(row.hidden_ids_json);
    if (Array.isArray(parsedHidden)) {
      hiddenVerseIds = parsedHidden.filter((x): x is string => typeof x === 'string').slice(0, 40);
    }
  } catch {
    hiddenVerseIds = [];
  }
  try {
    const parsedCustom = JSON.parse(row.custom_verses_json);
    if (Array.isArray(parsedCustom)) {
      customVerses = parsedCustom.slice(0, 50) as CatalogVerse[];
    }
  } catch {
    customVerses = [];
  }
  return { bibleVersion, hiddenVerseIds, customVerses };
}

function normalizePrefs(body: Record<string, unknown>): SubscriptionPrefs | null {
  const hasPrefs =
    'bibleVersion' in body || 'hiddenVerseIds' in body || 'customVerses' in body;
  if (!hasPrefs) return null;

  const rawVersion = typeof body.bibleVersion === 'string' ? body.bibleVersion.trim() : 'WEB';
  const bibleVersion: BibleVersion = VALID_BIBLE_VERSIONS.includes(rawVersion as BibleVersion)
    ? (rawVersion as BibleVersion)
    : 'WEB';

  const hiddenVerseIds: string[] = [];
  if (Array.isArray(body.hiddenVerseIds)) {
    const seen = new Set<string>();
    for (const item of body.hiddenVerseIds) {
      if (typeof item === 'string') {
        const cleaned = item.trim().slice(0, 64);
        if (cleaned && !seen.has(cleaned)) {
          seen.add(cleaned);
          hiddenVerseIds.push(cleaned);
        }
      }
      if (hiddenVerseIds.length >= 40) break;
    }
  }

  const customVerses: CatalogVerse[] = [];
  if (Array.isArray(body.customVerses)) {
    for (const raw of body.customVerses) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      const id = typeof item.id === 'string' ? item.id.trim().slice(0, 128) : '';
      const reference = typeof item.reference === 'string' ? item.reference.trim().slice(0, 80) : '';
      const text = typeof item.text === 'string' ? item.text.trim().slice(0, 600) : '';
      const kjvText = typeof item.kjvText === 'string' ? item.kjvText.trim().slice(0, 600) : '';
      const bucketRaw = typeof item.timeOfDay === 'string' ? item.timeOfDay.trim() : 'any';
      const timeOfDay: TimeOfDayBucket = VALID_BUCKETS.includes(bucketRaw as TimeOfDayBucket)
        ? (bucketRaw as TimeOfDayBucket)
        : 'any';
      if (!id || !reference || !text) continue;
      customVerses.push({
        id,
        reference,
        text,
        kjvText,
        timeOfDay,
        isCustom: true,
      });
      if (customVerses.length >= 50) break;
    }
  }

  return { bibleVersion, hiddenVerseIds, customVerses };
}

async function upsertPrefs(
  db: D1Database,
  endpointHash: string,
  prefs: SubscriptionPrefs,
  now: number,
): Promise<void> {
  await ensurePrefsTable(db);
  await db
    .prepare(
      `INSERT INTO subscription_prefs (endpoint_hash, bible_version, hidden_ids_json, custom_verses_json, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(endpoint_hash) DO UPDATE SET
         bible_version = excluded.bible_version,
         hidden_ids_json = excluded.hidden_ids_json,
         custom_verses_json = excluded.custom_verses_json,
         updated_at = excluded.updated_at`,
    )
    .bind(
      endpointHash,
      prefs.bibleVersion,
      JSON.stringify(prefs.hiddenVerseIds),
      JSON.stringify(prefs.customVerses),
      now,
    )
    .run();
}

async function deleteSubscriptionRecord(db: D1Database, endpointHash: string): Promise<void> {
  await ensurePrefsTable(db);
  await db.prepare('DELETE FROM subscriptions WHERE endpoint_hash = ?').bind(endpointHash).run();
  await db.prepare('DELETE FROM subscription_prefs WHERE endpoint_hash = ?').bind(endpointHash).run();
}

function formatPushBody(verse: PushVerse): string {
  const maxTextLen = 280;
  const cleanText =
    verse.text.length > maxTextLen ? `${verse.text.slice(0, maxTextLen - 1).trim()}…` : verse.text;
  return `"${cleanText}" (${verse.reference} · ${verse.version})`;
}

function getApiBibleOverrides(env: Env): ApiBibleIdOverrides {
  return {
    NASB: env.API_BIBLE_ID_NASB?.trim() || undefined,
    NKJV: env.API_BIBLE_ID_NKJV?.trim() || undefined,
    NIV: env.API_BIBLE_ID_NIV?.trim() || undefined,
  };
}

async function resolveVerseForNotification(
  env: Env,
  dateKey: string,
  slotIndex: number,
  totalSlots: number,
  prefs: SubscriptionPrefs,
): Promise<PushVerse> {
  const base = getVerseForPush(
    dateKey,
    slotIndex,
    totalSlots,
    prefs.bibleVersion,
    prefs.hiddenVerseIds,
    prefs.customVerses,
  );

  if (prefs.bibleVersion === 'ESV' && env.ESV_API_KEY?.trim()) {
    try {
      if (base.isCustom) {
        const lookup = await lookupEsvPassage(env.ESV_API_KEY, base.reference);
        if (lookup.ok && lookup.text.trim()) {
          return { ...base, text: lookup.text.trim(), version: 'ESV' };
        }
      } else if (isAllowedEsvPassageId(base.id)) {
        const esv = await fetchEsvPassages(env.ESV_API_KEY);
        if (esv.ok) {
          const liveText = esv.passages[base.id]?.trim();
          if (liveText) {
            return { ...base, text: liveText, version: 'ESV' };
          }
        }
      }
    } catch {
      // Fall back cleanly to WEB text without mislabeling
    }
  }

  if (isApiBibleVersion(prefs.bibleVersion) && env.API_BIBLE_KEY?.trim()) {
    const overrides = getApiBibleOverrides(env);
    try {
      if (base.isCustom) {
        const lookup = await lookupApiBiblePassage(
          env.API_BIBLE_KEY,
          prefs.bibleVersion,
          base.reference,
          overrides,
        );
        if (lookup.ok && lookup.text.trim()) {
          return { ...base, text: lookup.text.trim(), version: prefs.bibleVersion };
        }
      } else if (isAllowedApiBiblePassageId(base.id)) {
        const bible = await fetchApiBiblePassages(
          env.API_BIBLE_KEY,
          prefs.bibleVersion,
          overrides,
        );
        if (bible.ok) {
          const liveText = bible.passages[base.id]?.trim();
          if (liveText) {
            return { ...base, text: liveText, version: prefs.bibleVersion };
          }
        }
      }
    } catch {
      // Fall back cleanly to WEB text without mislabeling
    }
  }

  return base;
}

function findCurrentSlotIndex(
  times: string[],
  enabledSlots: boolean[],
  hhmm: string,
): number {
  const parseMins = (t: string) => {
    const [h, m] = t.split(':').map((n) => Number.parseInt(n, 10) || 0);
    return h * 60 + m;
  };
  const nowMins = parseMins(hhmm);
  const active = times
    .map((time, index) => ({
      index,
      mins: parseMins(time),
      enabled: enabledSlots[index] ?? true,
    }))
    .filter((s) => s.enabled)
    .sort((a, b) => a.mins - b.mins);

  if (active.length === 0) return 0;

  const recentPast = [...active]
    .reverse()
    .find((s) => s.mins <= nowMins && nowMins - s.mins <= 30);
  if (recentPast) return recentPast.index;

  const upcoming = active.find((s) => s.mins >= nowMins);
  return upcoming ? upcoming.index : active[0].index;
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function getCorsHeaders(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get('Origin') ?? '';
  const allowedList = (env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const isAllowed = origin.length > 0 && allowedList.includes(origin);
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
  if (isAllowed) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(
  data: unknown,
  status: number,
  request: Request,
  env: Env,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...getCorsHeaders(request, env),
    },
  });
}

function getVapidConfig(env: Env): VapidConfig {
  return {
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT || 'mailto:notifications@example.com',
  };
}

function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function normalizeSchedule(
  timesRaw: unknown,
  enabledRaw: unknown,
): { times: string[]; enabledSlots: boolean[] } | null {
  if (!Array.isArray(timesRaw) || timesRaw.length < 1 || timesRaw.length > 12) {
    return null;
  }
  const times: string[] = [];
  for (const item of timesRaw) {
    if (typeof item !== 'string' || !TIME_RE.test(item)) {
      return null;
    }
    times.push(item);
  }
  const enabledSlots = times.map((_, idx) =>
    Array.isArray(enabledRaw) ? Boolean(enabledRaw[idx] ?? true) : true,
  );
  return { times, enabledSlots };
}

function getLocalDateAndHHMM(date: Date, timeZone: string): { dateKey: string; hhmm: string } {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const getPart = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  let hour = getPart('hour');
  if (hour === '24') hour = '00';
  const dateKey = `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
  const hhmm = `${hour}:${getPart('minute')}`;
  return { dateKey, hhmm };
}

async function verifyOwnership(
  env: Env,
  endpoint: string,
  authKey: string,
): Promise<SubscriptionRow | null> {
  const endpointHash = await sha256Hex(endpoint);
  const authHash = await sha256Hex(authKey);
  const row = await env.DB.prepare(
    'SELECT endpoint_hash, endpoint, p256dh, auth_key, auth_hash, timezone, times_json, enabled_json, last_sent_key FROM subscriptions WHERE endpoint_hash = ?',
  )
    .bind(endpointHash)
    .first<SubscriptionRow>();

  if (!row) return null;
  if (!timingSafeEqualHex(row.auth_hash, authHash)) return null;
  return row;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: getCorsHeaders(request, env) });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/vapid-public-key' && request.method === 'GET') {
      if (!env.VAPID_PUBLIC_KEY) {
        return jsonResponse({ error: 'VAPID public key is not configured.' }, 500, request, env);
      }
      return jsonResponse({ publicKey: env.VAPID_PUBLIC_KEY }, 200, request, env);
    }

    if (path === '/api/esv' && request.method === 'GET') {
      if (!env.ESV_API_KEY || !env.ESV_API_KEY.trim()) {
        return jsonResponse(
          { error: 'ESV_API_KEY is not configured on the Cloudflare Worker.' },
          503,
          request,
          env,
        );
      }

      const requestedId = url.searchParams.get('id')?.trim() ?? '';
      if (requestedId && !isAllowedEsvPassageId(requestedId)) {
        return jsonResponse({ error: 'Unsupported passage id.' }, 400, request, env);
      }

      const result = await fetchEsvPassages(env.ESV_API_KEY);
      if (!result.ok) {
        return jsonResponse({ error: result.error }, result.status, request, env);
      }

      const passages = requestedId
        ? { [requestedId]: result.passages[requestedId] ?? '' }
        : result.passages;

      return new Response(
        JSON.stringify({
          passages,
          copyright: ESV_COPYRIGHT_NOTICE,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'private, max-age=3600',
            ...getCorsHeaders(request, env),
          },
        },
      );
    }

    if (path === '/api/esv/lookup' && request.method === 'GET') {
      if (!env.ESV_API_KEY || !env.ESV_API_KEY.trim()) {
        return jsonResponse(
          { error: 'ESV_API_KEY is not configured on the Cloudflare Worker.' },
          503,
          request,
          env,
        );
      }

      const queryRef = url.searchParams.get('q')?.trim() ?? '';
      if (!isValidBibleReference(queryRef)) {
        return jsonResponse(
          { error: 'Please enter a valid Scripture reference (e.g., Psalm 23:1-2).' },
          400,
          request,
          env,
        );
      }

      const result = await lookupEsvPassage(env.ESV_API_KEY, queryRef);
      if (!result.ok) {
        return jsonResponse({ error: result.error }, result.status, request, env);
      }

      return new Response(
        JSON.stringify({
          reference: result.reference,
          text: result.text,
          copyright: ESV_COPYRIGHT_NOTICE,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'private, max-age=3600',
            ...getCorsHeaders(request, env),
          },
        },
      );
    }

    if (path === '/api/bible' && request.method === 'GET') {
      if (!env.API_BIBLE_KEY || !env.API_BIBLE_KEY.trim()) {
        return jsonResponse(
          {
            error:
              'API_BIBLE_KEY is not configured on seven-times-push-worker. Add it as a Secret in Cloudflare Workers settings.',
          },
          503,
          request,
          env,
        );
      }

      const rawVersion = (url.searchParams.get('version') ?? '').trim().toUpperCase();
      if (!isApiBibleVersion(rawVersion)) {
        return jsonResponse(
          { error: 'Unsupported version. Choose NASB, NKJV, or NIV.' },
          400,
          request,
          env,
        );
      }

      const requestedId = url.searchParams.get('id')?.trim() ?? '';
      if (requestedId && !isAllowedApiBiblePassageId(requestedId)) {
        return jsonResponse({ error: 'Unsupported passage id.' }, 400, request, env);
      }

      const result = await fetchApiBiblePassages(
        env.API_BIBLE_KEY,
        rawVersion,
        getApiBibleOverrides(env),
      );
      if (!result.ok) {
        return jsonResponse({ error: result.error }, result.status, request, env);
      }

      const passages = requestedId
        ? { [requestedId]: result.passages[requestedId] ?? '' }
        : result.passages;

      return new Response(
        JSON.stringify({
          version: rawVersion,
          passages,
          copyright: result.copyright,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'private, max-age=3600',
            ...getCorsHeaders(request, env),
          },
        },
      );
    }

    if (path === '/api/bible/lookup' && request.method === 'GET') {
      if (!env.API_BIBLE_KEY || !env.API_BIBLE_KEY.trim()) {
        return jsonResponse(
          {
            error:
              'API_BIBLE_KEY is not configured on seven-times-push-worker. Add it as a Secret in Cloudflare Workers settings.',
          },
          503,
          request,
          env,
        );
      }

      const rawVersion = (url.searchParams.get('version') ?? '').trim().toUpperCase();
      if (!isApiBibleVersion(rawVersion)) {
        return jsonResponse(
          { error: 'Unsupported version. Choose NASB, NKJV, or NIV.' },
          400,
          request,
          env,
        );
      }

      const queryRef = url.searchParams.get('q')?.trim() ?? '';
      if (!isValidBibleReference(queryRef)) {
        return jsonResponse(
          { error: 'Please enter a valid Scripture reference (e.g., Psalm 23:1-2).' },
          400,
          request,
          env,
        );
      }

      const result = await lookupApiBiblePassage(
        env.API_BIBLE_KEY,
        rawVersion,
        queryRef,
        getApiBibleOverrides(env),
      );
      if (!result.ok) {
        return jsonResponse({ error: result.error }, result.status, request, env);
      }

      return new Response(
        JSON.stringify({
          version: rawVersion,
          reference: result.reference,
          text: result.text,
          copyright: result.copyright,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'private, max-age=3600',
            ...getCorsHeaders(request, env),
          },
        },
      );
    }

    if (path === '/api/subscribe' && request.method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ error: 'Invalid JSON body.' }, 400, request, env);
      }

      const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
      const p256dh = typeof body.p256dh === 'string' ? body.p256dh.trim() : '';
      const auth = typeof body.auth === 'string' ? body.auth.trim() : '';
      const timezone = typeof body.timezone === 'string' ? body.timezone.trim() : 'UTC';
      const schedule = normalizeSchedule(body.times, body.enabledSlots);

      const base64UrlRe = /^[A-Za-z0-9_-]+$/;
      if (!isAllowedPushEndpoint(endpoint)) {
        return jsonResponse({ error: 'Unsupported push service endpoint.' }, 400, request, env);
      }
      if (
        p256dh.length < 80 ||
        p256dh.length > 100 ||
        !base64UrlRe.test(p256dh) ||
        auth.length < 20 ||
        auth.length > 40 ||
        !base64UrlRe.test(auth)
      ) {
        return jsonResponse({ error: 'Invalid subscription keys.' }, 400, request, env);
      }
      if (!isValidTimeZone(timezone) || !schedule) {
        return jsonResponse({ error: 'Invalid timezone or schedule times.' }, 400, request, env);
      }

      const endpointHash = await sha256Hex(endpoint);
      const authHash = await sha256Hex(auth);
      const now = Date.now();

      const existing = await env.DB.prepare(
        'SELECT auth_hash FROM subscriptions WHERE endpoint_hash = ?',
      )
        .bind(endpointHash)
        .first<{ auth_hash: string }>();

      if (existing) {
        if (!timingSafeEqualHex(existing.auth_hash, authHash)) {
          return jsonResponse({ error: 'Subscription key mismatch.' }, 409, request, env);
        }
        await env.DB.prepare(
          `UPDATE subscriptions SET
            p256dh = ?,
            auth_key = ?,
            timezone = ?,
            times_json = ?,
            enabled_json = ?,
            updated_at = ?
          WHERE endpoint_hash = ?`,
        )
          .bind(
            p256dh,
            auth,
            timezone,
            JSON.stringify(schedule.times),
            JSON.stringify(schedule.enabledSlots),
            now,
            endpointHash,
          )
          .run();
      } else {
        await env.DB.prepare(
          `INSERT INTO subscriptions (
            endpoint_hash, endpoint, p256dh, auth_key, auth_hash, timezone, times_json, enabled_json, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(
            endpointHash,
            endpoint,
            p256dh,
            auth,
            authHash,
            timezone,
            JSON.stringify(schedule.times),
            JSON.stringify(schedule.enabledSlots),
            now,
            now,
          )
          .run();
      }

      const prefs = normalizePrefs(body);
      if (prefs) {
        await upsertPrefs(env.DB, endpointHash, prefs, now);
      }

      return jsonResponse({ ok: true }, 200, request, env);
    }

    if (path === '/api/subscription' && request.method === 'PUT') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ error: 'Invalid JSON body.' }, 400, request, env);
      }

      const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
      const auth = typeof body.auth === 'string' ? body.auth.trim() : '';
      const timezone = typeof body.timezone === 'string' ? body.timezone.trim() : 'UTC';
      const schedule = normalizeSchedule(body.times, body.enabledSlots);

      if (!endpoint || !auth || !isValidTimeZone(timezone) || !schedule) {
        return jsonResponse({ error: 'Invalid request payload.' }, 400, request, env);
      }

      const row = await verifyOwnership(env, endpoint, auth);
      if (!row) {
        return jsonResponse({ error: 'Subscription not found or unauthorized.' }, 404, request, env);
      }

      const now = Date.now();
      await env.DB.prepare(
        'UPDATE subscriptions SET timezone = ?, times_json = ?, enabled_json = ?, updated_at = ? WHERE endpoint_hash = ?',
      )
        .bind(
          timezone,
          JSON.stringify(schedule.times),
          JSON.stringify(schedule.enabledSlots),
          now,
          row.endpoint_hash,
        )
        .run();

      const prefs = normalizePrefs(body);
      if (prefs) {
        await upsertPrefs(env.DB, row.endpoint_hash, prefs, now);
      }

      return jsonResponse({ ok: true }, 200, request, env);
    }

    if (path === '/api/subscription' && request.method === 'DELETE') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ error: 'Invalid JSON body.' }, 400, request, env);
      }

      const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
      const auth = typeof body.auth === 'string' ? body.auth.trim() : '';
      if (!endpoint || !auth) {
        return jsonResponse({ error: 'Invalid request payload.' }, 400, request, env);
      }

      const row = await verifyOwnership(env, endpoint, auth);
      if (!row) {
        return jsonResponse({ ok: true }, 200, request, env);
      }

      await deleteSubscriptionRecord(env.DB, row.endpoint_hash);

      return jsonResponse({ ok: true }, 200, request, env);
    }

    if (path === '/api/test' && request.method === 'POST') {
      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return jsonResponse({ error: 'Invalid JSON body.' }, 400, request, env);
      }

      const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
      const auth = typeof body.auth === 'string' ? body.auth.trim() : '';
      if (!endpoint || !auth) {
        return jsonResponse({ error: 'Invalid request payload.' }, 400, request, env);
      }

      const row = await verifyOwnership(env, endpoint, auth);
      if (!row) {
        return jsonResponse({ error: 'Subscription not found or unauthorized.' }, 404, request, env);
      }

      await ensurePrefsTable(env.DB);
      const prefsRow = await env.DB.prepare(
        'SELECT endpoint_hash, bible_version, hidden_ids_json, custom_verses_json FROM subscription_prefs WHERE endpoint_hash = ?',
      )
        .bind(row.endpoint_hash)
        .first<PrefsRow>();
      const prefs = parsePrefsFromRow(prefsRow);

      let times: string[] = [];
      let enabledSlots: boolean[] = [];
      try {
        times = JSON.parse(row.times_json) as string[];
        enabledSlots = JSON.parse(row.enabled_json) as boolean[];
      } catch {
        times = ['07:00'];
        enabledSlots = [true];
      }

      const { dateKey, hhmm } = getLocalDateAndHHMM(new Date(), row.timezone);
      const slotIndex = findCurrentSlotIndex(times, enabledSlots, hhmm);
      const watch = getWatchLabel(slotIndex, times.length, times[slotIndex] ?? hhmm);
      const verse = await resolveVerseForNotification(
        env,
        dateKey,
        slotIndex,
        times.length,
        prefs,
      );
      const resp = await sendWebPush(
        { endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth_key },
        {
          title: `Pause to Praise · ${watch}`,
          body: formatPushBody(verse),
          tag: `seven-times-test-${Date.now()}`,
          url: `/?watch=${slotIndex}&date=${dateKey}`,
        },
        getVapidConfig(env),
      );

      if (resp.status === 404 || resp.status === 410) {
        await deleteSubscriptionRecord(env.DB, row.endpoint_hash);
        return jsonResponse({ error: 'Subscription expired. Please re-enable alerts.' }, 410, request, env);
      }

      if (!resp.ok) {
        return jsonResponse({ error: `Push service returned ${resp.status}.` }, 502, request, env);
      }

      return jsonResponse({ ok: true }, 200, request, env);
    }

    return jsonResponse({ error: 'Not found.' }, 404, request, env);
  },

  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return;

    const now = new Date();
    const vapid = getVapidConfig(env);

    // Stay cleanly within Workers Free subrequest limits (50 per invocation)
    const result = await env.DB.prepare(
      'SELECT endpoint_hash, endpoint, p256dh, auth_key, auth_hash, timezone, times_json, enabled_json, last_sent_key FROM subscriptions ORDER BY updated_at DESC LIMIT 200',
    ).all<SubscriptionRow>();

    await ensurePrefsTable(env.DB);
    const prefsResult = await env.DB.prepare(
      'SELECT endpoint_hash, bible_version, hidden_ids_json, custom_verses_json FROM subscription_prefs',
    ).all<PrefsRow>();
    const prefsByHash = new Map<string, SubscriptionPrefs>();
    for (const pRow of prefsResult.results ?? []) {
      prefsByHash.set(pRow.endpoint_hash, parsePrefsFromRow(pRow));
    }

    const rows = result.results ?? [];
    let sentCount = 0;

    for (const row of rows) {
      if (sentCount >= 40) break;

      let times: string[] = [];
      let enabledSlots: boolean[] = [];
      try {
        times = JSON.parse(row.times_json) as string[];
        enabledSlots = JSON.parse(row.enabled_json) as boolean[];
      } catch {
        continue;
      }

      const { dateKey, hhmm } = getLocalDateAndHHMM(now, row.timezone);
      const sentKey = `${dateKey}_${hhmm}`;
      if (row.last_sent_key === sentKey) continue;

      const matchedIndex = times.findIndex(
        (t, idx) => t === hhmm && (enabledSlots[idx] ?? true),
      );
      if (matchedIndex === -1) continue;

      const prefs = prefsByHash.get(row.endpoint_hash) ?? {
        bibleVersion: 'WEB',
        hiddenVerseIds: [],
        customVerses: [],
      };
      const watch = getWatchLabel(matchedIndex, times.length, hhmm);
      const verse = await resolveVerseForNotification(
        env,
        dateKey,
        matchedIndex,
        times.length,
        prefs,
      );
      sentCount += 1;

      try {
        const resp = await sendWebPush(
          { endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth_key },
          {
            title: `Pause to Praise · ${watch}`,
            body: formatPushBody(verse),
            tag: `seven-times-${dateKey}-${matchedIndex}`,
            url: `/?watch=${matchedIndex}&date=${dateKey}`,
          },
          vapid,
        );

        if (resp.status === 404 || resp.status === 410) {
          await deleteSubscriptionRecord(env.DB, row.endpoint_hash);
        } else if (resp.ok) {
          await env.DB.prepare(
            'UPDATE subscriptions SET last_sent_key = ? WHERE endpoint_hash = ?',
          )
            .bind(sentKey, row.endpoint_hash)
            .run();
        }
      } catch {
        // Skip failed delivery cleanly so remaining subscribers still receive their alert
      }
    }
  },
};
