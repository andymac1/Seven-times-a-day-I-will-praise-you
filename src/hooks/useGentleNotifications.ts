import { useCallback, useEffect, useState } from 'react';
import { getVerseForSlot } from '../data/verses';
import type { PraiseVerse, UserSettings } from '../types';
import { getLocalDateKey, getWatchLabel, playGentleChime } from '../utils/schedule';

export type NotificationSupportState =
  | 'granted'
  | 'default'
  | 'denied'
  | 'unsupported';

function getPermissionState(): NotificationSupportState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission as NotificationSupportState;
}

async function dispatchSystemNotification(title: string, body: string, tag: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          silent: false,
        });
        return;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
    });
  } catch {
    // Some mobile contexts restrict Notification constructor without SW
  }
}

export function useGentleNotifications(
  settings: UserSettings,
  onTriggerMoment: (slotIndex: number, verse: PraiseVerse) => void,
  enabled = true,
  esvPassages?: Record<string, string>,
  libraryVerses?: PraiseVerse[],
) {
  const [permission, setPermission] = useState<NotificationSupportState>(() =>
    getPermissionState(),
  );

  useEffect(() => {
    setPermission(getPermissionState());
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported' as NotificationSupportState;
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result as NotificationSupportState);
      return result as NotificationSupportState;
    } catch {
      return permission;
    }
  }, [permission]);

  const sendTestNotification = useCallback(
    async (slotIndex = 0) => {
      const dateKey = getLocalDateKey();
      const verse = getVerseForSlot(
        dateKey,
        slotIndex,
        settings.times.length,
        0,
        settings.bibleVersion,
        esvPassages,
        libraryVerses,
      );
      const displayedVersion = verse.version ?? 'WEB';
      const watch = getWatchLabel(slotIndex, settings.times.length, settings.times[slotIndex] ?? '07:00');

      if (settings.chimeEnabled) {
        playGentleChime();
      }

      if (permission === 'granted') {
        await dispatchSystemNotification(
          `Pause to Praise · ${watch}`,
          `"${verse.text}" (${verse.reference} · ${displayedVersion}) — ${verse.prompt}`,
          `praise-test-${Date.now()}`,
        );
      }
    },
    [esvPassages, libraryVerses, permission, settings.bibleVersion, settings.chimeEnabled, settings.times],
  );

  // Check every 20s if a scheduled praise moment has arrived while the app is active
  useEffect(() => {
    if (!enabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const dateKey = getLocalDateKey(now);
      const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes(),
      ).padStart(2, '0')}`;

      const storageKey = `seven_times_fired_${dateKey}`;
      let fired: number[] = [];
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) fired = JSON.parse(raw) as number[];
      } catch {
        fired = [];
      }

      settings.times.forEach((time, idx) => {
        const enabledSlot = settings.enabledSlots[idx] ?? true;
        if (!enabledSlot) return;
        if (time === nowHHMM && !fired.includes(idx)) {
          fired.push(idx);
          try {
            localStorage.setItem(storageKey, JSON.stringify(fired));
          } catch {
            // Ignore
          }
          const verse = getVerseForSlot(
            dateKey,
            idx,
            settings.times.length,
            0,
            settings.bibleVersion,
            esvPassages,
            libraryVerses,
          );
          const displayedVersion = verse.version ?? 'WEB';
          const watch = getWatchLabel(idx, settings.times.length, time);

          if (settings.chimeEnabled) {
            playGentleChime();
          }
          if (settings.notificationsEnabled && permission === 'granted') {
            void dispatchSystemNotification(
              `Pause to Praise · ${watch}`,
              `"${verse.text}" (${verse.reference} · ${displayedVersion}) — ${verse.prompt}`,
              `praise-${dateKey}-${idx}`,
            );
          }
          onTriggerMoment(idx, verse);
        }
      });
    };

    const interval = window.setInterval(checkSchedule, 20_000);
    return () => window.clearInterval(interval);
  }, [enabled, esvPassages, libraryVerses, onTriggerMoment, permission, settings]);

  return {
    permission,
    requestPermission,
    sendTestNotification,
  };
}
