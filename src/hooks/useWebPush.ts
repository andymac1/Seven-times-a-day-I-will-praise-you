import { useCallback, useEffect, useRef, useState } from 'react';
import type { PraiseVerse, UserSettings } from '../types';
import {
  fetchVapidPublicKey,
  getDeviceTimeZone,
  isIOSDevice,
  isPushBackendConfigured,
  isStandalonePWA,
  isWebPushSupported,
  registerPushWithWorker,
  removePushFromWorker,
  sendTestPushViaWorker,
  serializePushSubscription,
  syncPushScheduleWithWorker,
  urlBase64ToUint8Array,
} from '../utils/webPush';

export type WebPushStatus =
  | 'checking'
  | 'unconfigured'
  | 'needs-homescreen'
  | 'unsupported'
  | 'denied'
  | 'ready'
  | 'subscribed';

export function useWebPush(settings: UserSettings, customVerses: PraiseVerse[] = []) {
  const [status, setStatus] = useState<WebPushStatus>('checking');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSyncSignatureRef = useRef<string>('');
  const activeSubscriptionRef = useRef<PushSubscription | null>(null);

  const checkExisting = useCallback(async () => {
    if (isIOSDevice() && !isStandalonePWA()) {
      setStatus('needs-homescreen');
      return;
    }
    if (!isWebPushSupported()) {
      setStatus('unsupported');
      return;
    }
    if (Notification.permission === 'denied') {
      setStatus('denied');
      return;
    }
    if (!isPushBackendConfigured()) {
      setStatus('unconfigured');
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        setStatus('ready');
        return;
      }
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        activeSubscriptionRef.current = existing;
        setStatus('subscribed');
      } else {
        activeSubscriptionRef.current = null;
        setStatus('ready');
      }
    } catch {
      setStatus('ready');
    }
  }, []);

  useEffect(() => {
    void checkExisting();
  }, [checkExisting]);

  // Automatically sync updated praise times, toggles, or timezone to the Cloudflare Worker
  useEffect(() => {
    if (status !== 'subscribed' || !isPushBackendConfigured()) return;
    const sub = activeSubscriptionRef.current;
    if (!sub) return;

    const tz = getDeviceTimeZone();
    const signature = JSON.stringify({
      tz,
      times: settings.times,
      enabledSlots: settings.enabledSlots,
      bibleVersion: settings.bibleVersion ?? 'WEB',
      hiddenVerseIds: settings.hiddenVerseIds ?? [],
      customVerses: customVerses.map((v) => ({
        id: v.id,
        reference: v.reference,
        text: v.text,
        kjvText: v.kjvText ?? '',
        timeOfDay: v.timeOfDay,
      })),
    });
    if (lastSyncSignatureRef.current === signature) return;

    const timer = window.setTimeout(() => {
      const serialized = serializePushSubscription(sub);
      if (!serialized) return;
      void syncPushScheduleWithWorker(serialized, settings, customVerses)
        .then((ok) => {
          if (ok) lastSyncSignatureRef.current = signature;
        })
        .catch(() => {
          // Will retry on next change or open
        });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [customVerses, settings, status]);

  const subscribe = useCallback(async (): Promise<boolean> => {
    setError(null);
    if (isIOSDevice() && !isStandalonePWA()) {
      setStatus('needs-homescreen');
      return false;
    }
    if (!isWebPushSupported()) {
      setStatus('unsupported');
      return false;
    }
    if (!isPushBackendConfigured()) {
      setStatus('unconfigured');
      return false;
    }

    setIsBusy(true);
    try {
      const permission =
        Notification.permission === 'granted'
          ? 'granted'
          : await Notification.requestPermission();

      if (permission !== 'granted') {
        setStatus(permission === 'denied' ? 'denied' : 'ready');
        return false;
      }

      const registration = await navigator.serviceWorker.ready;
      const vapidPublicKey = await fetchVapidPublicKey();

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const serialized = serializePushSubscription(subscription);
      if (!serialized) {
        throw new Error('Browser did not return valid push encryption keys.');
      }

      await registerPushWithWorker(serialized, settings, customVerses);
      activeSubscriptionRef.current = subscription;
      lastSyncSignatureRef.current = JSON.stringify({
        tz: getDeviceTimeZone(),
        times: settings.times,
        enabledSlots: settings.enabledSlots,
        bibleVersion: settings.bibleVersion ?? 'WEB',
        hiddenVerseIds: settings.hiddenVerseIds ?? [],
        customVerses: customVerses.map((v) => ({
          id: v.id,
          reference: v.reference,
          text: v.text,
          kjvText: v.kjvText ?? '',
          timeOfDay: v.timeOfDay,
        })),
      });
      setStatus('subscribed');
      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to turn on push alerts right now.',
      );
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [customVerses, settings]);

  const unsubscribe = useCallback(async (): Promise<void> => {
    setError(null);
    setIsBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub =
        activeSubscriptionRef.current ??
        (reg ? await reg.pushManager.getSubscription() : null);

      if (sub) {
        const serialized = serializePushSubscription(sub);
        if (serialized) {
          await removePushFromWorker(serialized).catch(() => undefined);
        }
        await sub.unsubscribe().catch(() => undefined);
      }
      activeSubscriptionRef.current = null;
      lastSyncSignatureRef.current = '';
      setStatus(isPushBackendConfigured() ? 'ready' : 'unconfigured');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to turn off push alerts right now.',
      );
    } finally {
      setIsBusy(false);
    }
  }, []);

  const sendTestPush = useCallback(async (): Promise<boolean> => {
    setError(null);
    const sub = activeSubscriptionRef.current;
    if (!sub) return false;
    const serialized = serializePushSubscription(sub);
    if (!serialized) return false;

    setIsBusy(true);
    try {
      await sendTestPushViaWorker(serialized);
      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send a test lock-screen alert.',
      );
      return false;
    } finally {
      setIsBusy(false);
    }
  }, []);

  return {
    status,
    isBusy,
    error,
    timezone: getDeviceTimeZone(),
    subscribe,
    unsubscribe,
    sendTestPush,
  };
}
