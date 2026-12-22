import type { PraiseVerse, UserSettings } from '../types';

export interface SerializedPushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export function getPushApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_PUSH_API_URL as string | undefined) ?? '';
  return raw.trim().replace(/\/+$/, '');
}

export function getConfiguredVapidPublicKey(): string {
  const raw = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) ?? '';
  return raw.trim();
}

export function isPushBackendConfigured(): boolean {
  return getPushApiBaseUrl().length > 0;
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function serializePushSubscription(
  sub: PushSubscription,
): SerializedPushSubscription | null {
  const json = sub.toJSON();
  const endpoint = json.endpoint ?? '';
  const p256dh = json.keys?.p256dh ?? '';
  const auth = json.keys?.auth ?? '';
  if (!endpoint || !p256dh || !auth) return null;
  return { endpoint, p256dh, auth };
}

export async function fetchVapidPublicKey(): Promise<string> {
  const fromEnv = getConfiguredVapidPublicKey();
  if (fromEnv) return fromEnv;

  const base = getPushApiBaseUrl();
  if (!base) {
    throw new Error('Cloudflare Push Worker URL is not configured yet.');
  }

  const resp = await fetch(`${base}/api/vapid-public-key`);
  if (!resp.ok) {
    throw new Error('Could not load push notification key from your Cloudflare Worker.');
  }
  const data = (await resp.json()) as { publicKey?: string };
  if (!data.publicKey) {
    throw new Error('Cloudflare Worker did not return a VAPID public key.');
  }
  return data.publicKey;
}

function serializeCustomVersesForPush(customVerses: PraiseVerse[]) {
  return customVerses.slice(0, 50).map((v) => ({
    id: v.id,
    reference: v.reference.slice(0, 80),
    text: v.text.slice(0, 600),
    kjvText: (v.kjvText ?? '').slice(0, 600),
    timeOfDay: v.timeOfDay,
  }));
}

export async function registerPushWithWorker(
  sub: SerializedPushSubscription,
  settings: UserSettings,
  customVerses: PraiseVerse[] = [],
): Promise<void> {
  const base = getPushApiBaseUrl();
  const resp = await fetch(`${base}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      endpoint: sub.endpoint,
      p256dh: sub.p256dh,
      auth: sub.auth,
      timezone: getDeviceTimeZone(),
      times: settings.times,
      enabledSlots: settings.enabledSlots,
      bibleVersion: settings.bibleVersion ?? 'WEB',
      hiddenVerseIds: settings.hiddenVerseIds ?? [],
      customVerses: serializeCustomVersesForPush(customVerses),
    }),
  });
  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Could not register this device for push alerts.');
  }
}

export async function syncPushScheduleWithWorker(
  sub: SerializedPushSubscription,
  settings: UserSettings,
  customVerses: PraiseVerse[] = [],
): Promise<boolean> {
  const base = getPushApiBaseUrl();
  const resp = await fetch(`${base}/api/subscription`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      endpoint: sub.endpoint,
      auth: sub.auth,
      timezone: getDeviceTimeZone(),
      times: settings.times,
      enabledSlots: settings.enabledSlots,
      bibleVersion: settings.bibleVersion ?? 'WEB',
      hiddenVerseIds: settings.hiddenVerseIds ?? [],
      customVerses: serializeCustomVersesForPush(customVerses),
    }),
  });
  if (resp.status === 404) {
    await registerPushWithWorker(sub, settings, customVerses);
    return true;
  }
  if (!resp.ok) {
    return false;
  }
  return true;
}

export async function removePushFromWorker(
  sub: SerializedPushSubscription,
): Promise<void> {
  const base = getPushApiBaseUrl();
  if (!base) return;
  await fetch(`${base}/api/subscription`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      endpoint: sub.endpoint,
      auth: sub.auth,
    }),
  });
}

export async function sendTestPushViaWorker(
  sub: SerializedPushSubscription,
): Promise<void> {
  const base = getPushApiBaseUrl();
  const resp = await fetch(`${base}/api/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      endpoint: sub.endpoint,
      auth: sub.auth,
    }),
  });
  if (!resp.ok) {
    const data = (await resp.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Could not send test push alert.');
  }
}
