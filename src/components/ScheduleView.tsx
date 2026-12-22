import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarPlus,
  Check,
  Copy,
  Download,
  Minus,
  Plus,
  RotateCcw,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { getVerseForSlot } from '../data/verses';
import type { NotificationSupportState } from '../hooks/useGentleNotifications';
import type { WebPushStatus } from '../hooks/useWebPush';
import type { PraiseVerse, UserSettings } from '../types';
import {
  computeEvenlySpacedTimes,
  createDefaultSettings,
  formatTime12h,
  generatePraiseScheduleIcs,
  getLocalDateKey,
  getWatchLabel,
} from '../utils/schedule';

interface ScheduleWebPushControl {
  status: WebPushStatus;
  isBusy: boolean;
  error: string | null;
  timezone: string;
  subscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<void>;
  sendTestPush: () => Promise<boolean>;
}

interface ScheduleViewProps {
  settings: UserSettings;
  esvPassages: Record<string, string>;
  libraryVerses: PraiseVerse[];
  notificationPermission: NotificationSupportState;
  onUpdateSettings: (next: UserSettings) => Promise<void>;
  onRequestNotificationPermission: () => Promise<NotificationSupportState>;
  webPush: ScheduleWebPushControl;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  settings,
  esvPassages,
  libraryVerses,
  notificationPermission,
  onUpdateSettings,
  onRequestNotificationPermission,
  webPush,
}) => {
  const [autoSpace, setAutoSpace] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCalendarHelp, setShowCalendarHelp] = useState(false);
  const [showPushSetupHint, setShowPushSetupHint] = useState(false);
  const [copiedSchedule, setCopiedSchedule] = useState(false);

  const enabledCount = settings.times.filter(
    (_, idx) => settings.enabledSlots[idx] ?? true,
  ).length;

  const isIOSDevice = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return (
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    );
  }, []);

  const isStandalone = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  }, []);

  const icsContent = useMemo(() => {
    const dateKey = getLocalDateKey();
    return generatePraiseScheduleIcs(settings, (idx) => {
      const v = getVerseForSlot(
        dateKey,
        idx,
        settings.times.length,
        0,
        settings.bibleVersion,
        esvPassages,
        libraryVerses,
      );
      const displayedVersion = v.version ?? 'WEB';
      return {
        reference: `${v.reference} (${displayedVersion})`,
        text: v.text,
        prompt: v.prompt,
      };
    });
  }, [esvPassages, libraryVerses, settings]);

  const [icsBlobUrl, setIcsBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (enabledCount === 0) {
      setIcsBlobUrl(null);
      return;
    }
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    setIcsBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [icsContent, enabledCount]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 4500);
  };

  const handleWakeOrBedChange = (field: 'wakeTime' | 'bedTime', value: string) => {
    if (!value) return;
    const nextWake = field === 'wakeTime' ? value : settings.wakeTime;
    const nextBed = field === 'bedTime' ? value : settings.bedTime;

    const nextTimes = autoSpace
      ? computeEvenlySpacedTimes(nextWake, nextBed, settings.dailyCount)
      : settings.times;

    void onUpdateSettings({
      ...settings,
      wakeTime: nextWake,
      bedTime: nextBed,
      times: nextTimes,
    });
  };

  const handleCountChange = (delta: number) => {
    const nextCount = Math.max(1, Math.min(12, settings.dailyCount + delta));
    if (nextCount === settings.dailyCount) return;

    const nextTimes = computeEvenlySpacedTimes(
      settings.wakeTime,
      settings.bedTime,
      nextCount,
    );
    const nextEnabled = Array.from({ length: nextCount }, (_, i) =>
      i < settings.enabledSlots.length ? settings.enabledSlots[i] : true,
    );

    void onUpdateSettings({
      ...settings,
      dailyCount: nextCount,
      times: nextTimes,
      enabledSlots: nextEnabled,
    });
  };

  const handleEvenlySpaceNow = () => {
    const spaced = computeEvenlySpacedTimes(
      settings.wakeTime,
      settings.bedTime,
      settings.dailyCount,
    );
    void onUpdateSettings({
      ...settings,
      times: spaced,
      enabledSlots: Array(settings.dailyCount).fill(true),
    });
    showToast(
      `${settings.dailyCount} moments evenly spaced between ${formatTime12h(
        settings.wakeTime,
      )} and ${formatTime12h(settings.bedTime)}.`,
    );
  };

  const handleResetSeven = () => {
    const defaults = createDefaultSettings();
    void onUpdateSettings({
      ...defaults,
      notificationsEnabled: settings.notificationsEnabled,
      chimeEnabled: settings.chimeEnabled,
      bibleVersion: settings.bibleVersion,
    });
    setAutoSpace(true);
    showToast('Restored default schedule: 7 times a day from 7:00 AM to 10:00 PM.');
  };

  const handleSlotTimeChange = (idx: number, newTime: string) => {
    if (!newTime) return;
    const nextTimes = [...settings.times];
    nextTimes[idx] = newTime;
    setAutoSpace(false);
    void onUpdateSettings({
      ...settings,
      times: nextTimes,
    });
  };

  const handleToggleSlotEnabled = (idx: number) => {
    const nextEnabled = [...settings.enabledSlots];
    nextEnabled[idx] = !(nextEnabled[idx] ?? true);
    void onUpdateSettings({
      ...settings,
      enabledSlots: nextEnabled,
    });
  };

  const handleToggleNotifications = async () => {
    if (!settings.notificationsEnabled) {
      const perm =
        notificationPermission === 'granted'
          ? 'granted'
          : await onRequestNotificationPermission();
      if (perm === 'granted') {
        await onUpdateSettings({ ...settings, notificationsEnabled: true });
        showToast('Gentle praise notifications enabled.');
      } else if (perm === 'denied') {
        showToast(
          'Notifications are blocked in browser settings. You can still use iPhone Calendar alerts below.',
        );
      } else {
        await onUpdateSettings({ ...settings, notificationsEnabled: true });
        showToast(
          'On iPhone, add this app to your Home Screen via Safari Share to receive push banners.',
        );
      }
    } else {
      await onUpdateSettings({ ...settings, notificationsEnabled: false });
    }
  };

  const handleDownloadIcs = async () => {
    if (enabledCount === 0) {
      showToast('Enable at least one daily watch before adding reminders to Calendar.');
      return;
    }

    setShowCalendarHelp(true);

    const fileName = 'seven-times-praise-schedule.ics';
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });

    // On iPhone/iPad (especially installed Home Screen PWAs), window.location data: URLs
    // are blocked silently. The native Share Sheet lets users save or open the .ics file directly.
    if (isIOSDevice && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const file = new File([blob], fileName, { type: 'text/calendar' });
        const canShareFile =
          typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
        if (canShareFile) {
          await navigator.share({
            files: [file],
            title: 'Seven times a day praise schedule',
          });
          showToast(
            'Tap "Save to Files" (then open the file to tap "Add All" in Calendar).',
          );
          return;
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Fall through to Blob download below
      }
    }

    // Standard Blob download (works in desktop browsers and Safari tabs)
    const url = icsBlobUrl ?? URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (!icsBlobUrl) {
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }

    showToast(
      isIOSDevice
        ? 'Calendar file ready — tap Download below if Safari did not prompt you, then open it to add alerts.'
        : 'Calendar file downloaded — open it to add daily repeating alerts.',
    );
  };

  const handleCopyScheduleTimes = async () => {
    const summaryLines = settings.times
      .map((time, idx) => {
        if (!(settings.enabledSlots[idx] ?? true)) return null;
        const watch = getWatchLabel(idx, settings.times.length, time);
        return `${formatTime12h(time)} — ${watch}`;
      })
      .filter((line): line is string => Boolean(line));

    const text = `Seven times a day I will praise you\n${summaryLines.join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSchedule(true);
      window.setTimeout(() => setCopiedSchedule(false), 2500);
      showToast('Copied your daily praise times.');
    } catch {
      showToast('Unable to copy automatically on this browser.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left Column: Daily Rhythm & Notification Controls */}
      <div className="lg:col-span-5 space-y-6">
        <section className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-6 space-y-6">
          <div>
            <h1 className="font-scripture text-2xl font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
              Daily Rhythm
            </h1>
            <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] mt-1 leading-relaxed">
              Automatically space your moments of praise evenly between waking up
              and going to bed, or adjust each time below.
            </p>
          </div>

          {/* Wake & Bed inputs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="wake-time-input"
                className="block text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] mb-1.5"
              >
                Wake up
              </label>
              <input
                id="wake-time-input"
                type="time"
                value={settings.wakeTime}
                onChange={(e) => handleWakeOrBedChange('wakeTime', e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-3 py-2 text-sm tabular-nums text-[#1C2420] dark:text-[#ECEFE9] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
              />
            </div>

            <div>
              <label
                htmlFor="bed-time-input"
                className="block text-xs font-medium text-[#5A655E] dark:text-[#9BA89F] mb-1.5"
              >
                Bedtime
              </label>
              <input
                id="bed-time-input"
                type="time"
                value={settings.bedTime}
                onChange={(e) => handleWakeOrBedChange('bedTime', e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-3 py-2 text-sm tabular-nums text-[#1C2420] dark:text-[#ECEFE9] focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
              />
            </div>
          </div>

          {/* Daily Count Stepper */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div>
              <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                Times per day
              </p>
              <p className="text-xs text-[#5A655E] dark:text-[#9BA89F]">
                Default is seven times daily
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCountChange(-1)}
                disabled={settings.dailyCount <= 1}
                aria-label="Decrease daily times"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-[#1C2420] dark:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] disabled:opacity-40 transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-base font-semibold tabular-nums text-[#1C2420] dark:text-[#ECEFE9]">
                {settings.dailyCount}
              </span>
              <button
                type="button"
                onClick={() => handleCountChange(1)}
                disabled={settings.dailyCount >= 12}
                aria-label="Increase daily times"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-[#1C2420] dark:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] disabled:opacity-40 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleEvenlySpaceNow}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors whitespace-nowrap"
            >
              Evenly Space Times
            </button>
            <button
              type="button"
              onClick={handleResetSeven}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-[#1C2420] dark:text-[#ECEFE9] text-xs font-medium hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to 7
            </button>
          </div>
        </section>

        {/* Gentle Reminders & iPhone Calendar Card */}
        <section className="rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
              Gentle Reminders
            </h2>
            <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-1 leading-relaxed">
              Enable lock-screen push alerts via your free Cloudflare Worker, or
              use the iPhone Calendar export below.
            </p>
          </div>

          <div className="space-y-3">
            {/* iPhone Lock-Screen Web Push Toggle (Cloudflare Worker) */}
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EFF2ED] dark:bg-[#222B26] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-[#3D5A4C] dark:text-[#86B09A]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                    iPhone Lock-Screen Alerts
                  </p>
                  <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] truncate">
                    {webPush.status === 'subscribed'
                      ? `Active · ${webPush.timezone}`
                      : webPush.status === 'needs-homescreen'
                        ? 'Add to Home Screen in Safari first'
                        : webPush.status === 'unconfigured'
                          ? 'Cloudflare Worker setup needed'
                          : webPush.status === 'denied'
                            ? 'Blocked in iPhone Settings'
                            : webPush.status === 'unsupported'
                              ? 'Not supported in this browser'
                              : webPush.status === 'checking'
                                ? 'Checking device support...'
                                : 'Fires even when app is closed'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={webPush.status === 'subscribed'}
                aria-label="Toggle iPhone Lock-Screen Alerts"
                disabled={webPush.isBusy || webPush.status === 'checking'}
                onClick={async () => {
                  if (webPush.status === 'subscribed') {
                    await webPush.unsubscribe();
                    showToast('Lock-screen push alerts turned off on this device.');
                  } else if (webPush.status === 'unconfigured') {
                    setShowPushSetupHint((prev) => !prev);
                  } else if (webPush.status === 'needs-homescreen') {
                    setShowPushSetupHint(true);
                  } else {
                    const ok = await webPush.subscribe();
                    if (ok) {
                      showToast(
                        'Lock-screen alerts enabled! Schedule changes sync automatically.',
                      );
                    }
                  }
                }}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                  webPush.status === 'subscribed'
                    ? 'bg-[#3D5A4C] dark:bg-[#4E7461]'
                    : 'bg-[#D3D8D0] dark:bg-[#36423B]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                    webPush.status === 'subscribed' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {webPush.status === 'subscribed' && (
              <div className="pl-[52px]">
                <button
                  type="button"
                  disabled={webPush.isBusy}
                  onClick={async () => {
                    const ok = await webPush.sendTestPush();
                    if (ok) {
                      showToast('Test lock-screen alert sent — lock your phone to see it arrive.');
                    }
                  }}
                  className="text-xs font-medium text-[#3D5A4C] dark:text-[#86B09A] hover:underline disabled:opacity-50"
                >
                  Send test lock-screen alert
                </button>
              </div>
            )}

            {(showPushSetupHint || webPush.status === 'needs-homescreen') &&
              webPush.status !== 'subscribed' && (
                <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] bg-[#F7F8F6] dark:bg-[#141A16] border border-[#DCE0D8] dark:border-[#344039] rounded-xl px-4 py-2.5 leading-relaxed">
                  {webPush.status === 'needs-homescreen'
                    ? 'Apple requires adding this app to your Home Screen before enabling Web Push: tap Share in Safari → Add to Home Screen, then reopen the app from its icon and flip this switch.'
                    : 'Deploy the free worker in cloudflare/push-worker, then set VITE_PUSH_API_URL and VITE_VAPID_PUBLIC_KEY in Cloudflare Pages to activate automatic lock-screen alerts.'}
                </p>
              )}

            {webPush.error && (
              <p className="text-xs text-[#8E3B36] dark:text-[#E5A39E] bg-[#FAF4F3] dark:bg-[#2B1D1B] border border-[#E6CFCB] dark:border-[#523431] rounded-xl px-4 py-2.5">
                {webPush.error}
              </p>
            )}

            {/* Browser/PWA Notification Toggle */}
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EFF2ED] dark:bg-[#222B26] flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4 text-[#3D5A4C] dark:text-[#86B09A]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                    In-App Notifications
                  </p>
                  <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] truncate">
                    {notificationPermission === 'granted'
                      ? 'Active while app is open'
                      : notificationPermission === 'denied'
                        ? 'Blocked in browser settings'
                        : 'Fires while app is open'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.notificationsEnabled}
                onClick={() => void handleToggleNotifications()}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  settings.notificationsEnabled
                    ? 'bg-[#3D5A4C] dark:bg-[#4E7461]'
                    : 'bg-[#D3D8D0] dark:bg-[#36423B]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                    settings.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Acoustic Chime Toggle */}
            <div className="flex items-center justify-between gap-4 py-1">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EFF2ED] dark:bg-[#222B26] flex items-center justify-center shrink-0">
                  <Volume2 className="w-4 h-4 text-[#3D5A4C] dark:text-[#86B09A]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                    Soft Acoustic Chime
                  </p>
                  <p className="text-xs text-[#5A655E] dark:text-[#9BA89F]">
                    Quiet bell tone when the app is open
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.chimeEnabled}
                onClick={() =>
                  void onUpdateSettings({
                    ...settings,
                    chimeEnabled: !settings.chimeEnabled,
                  })
                }
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  settings.chimeEnabled
                    ? 'bg-[#3D5A4C] dark:bg-[#4E7461]'
                    : 'bg-[#D3D8D0] dark:bg-[#36423B]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                    settings.chimeEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="pt-2 space-y-2.5 border-t border-[#ECEFE9] dark:border-[#26302A]">
            <button
              type="button"
              onClick={() => void handleDownloadIcs()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl bg-[#EFF2ED] dark:bg-[#222B26] text-[#1C2420] dark:text-[#ECEFE9] text-sm font-medium hover:bg-[#E3E8E1] dark:hover:bg-[#2B3630] transition-colors"
            >
              <CalendarPlus className="w-4 h-4 text-[#3D5A4C] dark:text-[#86B09A]" />
              Add Daily Reminders to iPhone Calendar (.ics)
            </button>

            {showCalendarHelp && (
              <div className="rounded-2xl bg-[#F7F8F6] dark:bg-[#141A16] border border-[#DCE0D8] dark:border-[#344039] p-4 space-y-3 text-xs text-[#5A655E] dark:text-[#9BA89F] leading-relaxed">
                <p className="font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                  How to add these alerts on iPhone
                </p>
                <ol className="space-y-1.5 list-decimal list-inside">
                  <li>
                    {isIOSDevice && isStandalone
                      ? 'From the share sheet, choose Save to Files, then open the saved file.'
                      : 'Tap Download .ics File below and choose Download in Safari.'}
                  </li>
                  <li>
                    Open <strong className="font-medium text-[#1C2420] dark:text-[#ECEFE9]">seven-times-praise-schedule.ics</strong> from Safari&apos;s downloads button or the Files app.
                  </li>
                  <li>
                    Tap <strong className="font-medium text-[#1C2420] dark:text-[#ECEFE9]">Add All</strong> to schedule all {enabledCount} daily repeating alerts.
                  </li>
                </ol>
                <div className="flex flex-wrap gap-2 pt-1">
                  {icsBlobUrl && (
                    <a
                      href={icsBlobUrl}
                      download="seven-times-praise-schedule.ics"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-xs font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download .ics File
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleCopyScheduleTimes()}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-white dark:bg-[#1A211D] text-[#1C2420] dark:text-[#ECEFE9] text-xs font-medium hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors"
                  >
                    {copiedSchedule ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#3D5A4C] dark:text-[#86B09A]" />
                        Copied Times
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#3D5A4C] dark:text-[#86B09A]" />
                        Copy Times
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {feedback && (
            <p className="text-xs text-[#3D5A4C] dark:text-[#A8C9B7] bg-[#EFF2ED] dark:bg-[#202B25] rounded-xl px-4 py-2.5">
              {feedback}
            </p>
          )}
        </section>
      </div>

      {/* Right Column: Individual Watch Time Slots */}
      <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] overflow-hidden">
        <div className="px-6 py-5 border-b border-[#ECEFE9] dark:border-[#26302A]">
          <h2 className="text-base font-semibold text-[#1C2420] dark:text-[#ECEFE9]">
            Customize Individual Times
          </h2>
          <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5">
            Fine-tune any watch or pause individual reminders without losing your
            rhythm.
          </p>
        </div>

        <div className="divide-y divide-[#ECEFE9] dark:divide-[#26302A]">
          {settings.times.map((time, idx) => {
            const enabled = settings.enabledSlots[idx] ?? true;
            const label = getWatchLabel(idx, settings.times.length, time);

            return (
              <div
                key={`slot-editor-${idx}`}
                className="flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1C2420] dark:text-[#ECEFE9]">
                    <span className="tabular-nums text-[#5A655E] dark:text-[#8E9B92] mr-2">
                      0{idx + 1}.
                    </span>
                    {label}
                  </p>
                  <p className="text-xs text-[#5A655E] dark:text-[#9BA89F] mt-0.5 tabular-nums">
                    {enabled ? formatTime12h(time) : 'Paused'}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <input
                    type="time"
                    aria-label={`${label} time`}
                    value={time}
                    onChange={(e) => handleSlotTimeChange(idx, e.target.value)}
                    disabled={!enabled}
                    className="min-h-[44px] rounded-xl border border-[#DCE0D8] dark:border-[#344039] bg-[#F7F8F6] dark:bg-[#141A16] px-3 py-1.5 text-sm tabular-nums text-[#1C2420] dark:text-[#ECEFE9] disabled:opacity-45 focus:outline-none focus:ring-2 focus:ring-[#3D5A4C]/30 dark:focus:ring-[#6F9E86]/45 focus:border-[#3D5A4C] dark:focus:border-[#6F9E86]"
                  />

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`Toggle ${label}`}
                    onClick={() => handleToggleSlotEnabled(idx)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      enabled
                        ? 'bg-[#3D5A4C] dark:bg-[#4E7461]'
                        : 'bg-[#D3D8D0] dark:bg-[#36423B]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                        enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
