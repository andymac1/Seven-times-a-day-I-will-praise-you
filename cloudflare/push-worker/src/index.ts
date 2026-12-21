import {
  ESV_COPYRIGHT_NOTICE,
  fetchEsvPassages,
  isAllowedEsvPassageId,
  isValidBibleReference,
  lookupEsvPassage,
} from './esv';
import { getVerseForPush, getWatchLabel } from './verses';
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

      await env.DB.prepare(
        'UPDATE subscriptions SET timezone = ?, times_json = ?, enabled_json = ?, updated_at = ? WHERE endpoint_hash = ?',
      )
        .bind(
          timezone,
          JSON.stringify(schedule.times),
          JSON.stringify(schedule.enabledSlots),
          Date.now(),
          row.endpoint_hash,
        )
        .run();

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

      await env.DB.prepare('DELETE FROM subscriptions WHERE endpoint_hash = ?')
        .bind(row.endpoint_hash)
        .run();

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

      const { dateKey } = getLocalDateAndHHMM(new Date(), row.timezone);
      const verse = getVerseForPush(dateKey, 0);
      const resp = await sendWebPush(
        { endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth_key },
        {
          title: 'Pause to Praise · Test Alert',
          body: `"${verse.text}" (${verse.reference})`,
          tag: `seven-times-test-${Date.now()}`,
          url: '/',
        },
        getVapidConfig(env),
      );

      if (resp.status === 404 || resp.status === 410) {
        await env.DB.prepare('DELETE FROM subscriptions WHERE endpoint_hash = ?')
          .bind(row.endpoint_hash)
          .run();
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

      const watch = getWatchLabel(matchedIndex, times.length, hhmm);
      const verse = getVerseForPush(dateKey, matchedIndex);
      sentCount += 1;

      try {
        const resp = await sendWebPush(
          { endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth_key },
          {
            title: `Pause to Praise · ${watch}`,
            body: `"${verse.text}" (${verse.reference})`,
            tag: `seven-times-${dateKey}-${matchedIndex}`,
            url: '/',
          },
          vapid,
        );

        if (resp.status === 404 || resp.status === 410) {
          await env.DB.prepare('DELETE FROM subscriptions WHERE endpoint_hash = ?')
            .bind(row.endpoint_hash)
            .run();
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
