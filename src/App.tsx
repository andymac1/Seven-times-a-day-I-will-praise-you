import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, Sun, User as UserIcon } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JournalView } from './components/JournalView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PraiseMomentSheet } from './components/PraiseMomentSheet';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScheduleView } from './components/ScheduleView';
import { SettingsView } from './components/SettingsView';
import { SplashPage } from './components/SplashPage';
import { TodayView } from './components/TodayView';
import { getVerseForSlot, PRAISE_VERSES } from './data/verses';
import { useApiBiblePassages } from './hooks/useApiBiblePassages';
import { useEsvPassages } from './hooks/useEsvPassages';
import { useGentleNotifications } from './hooks/useGentleNotifications';
import { useSanctuaryStore } from './hooks/useSanctuaryStore';
import { useWebPush } from './hooks/useWebPush';
import { ESV_COPYRIGHT_NOTICE, type AppTab, type PraiseVerse } from './types';
import { isApiBibleVersion } from './utils/apiBible';
import { getNextUpcomingSlot } from './utils/schedule';

function SanctuaryApp() {
  const {
    user,
    authReady,
    authError,
    isSigningIn,
    isNewUserOnboarding,
    dismissOnboarding,
    settings,
    entries,
    customVerses,
    versePrompts,
    todayKey,
    completedToday,
    updateSettings,
    toggleSlotCompleted,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    addCustomVerse,
    deleteCustomVerse,
    hideDefaultVerse,
    restoreDefaultVerses,
    updateVersePrompt,
    resetDefaultVersePrompt,
    signInWithGoogle,
    signOutUser,
  } = useSanctuaryStore();

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [sheetState, setSheetState] = useState<{
    isOpen: boolean;
    slotIndex: number;
    verse?: PraiseVerse;
  }>({
    isOpen: false,
    slotIndex: 0,
  });

  const handleOpenPraiseSheet = useCallback(
    (slotIndex: number, verse?: PraiseVerse) => {
      setSheetState({
        isOpen: true,
        slotIndex,
        verse,
      });
    },
    [],
  );

  const handleReminderTrigger = useCallback(
    (slotIndex: number, verse: PraiseVerse) => {
      setSheetState({
        isOpen: true,
        slotIndex,
        verse,
      });
    },
    [],
  );

  const hiddenCount = useMemo(() => {
    const defaultIds = new Set(PRAISE_VERSES.map((v) => v.id));
    return (settings.hiddenVerseIds ?? []).filter((id) => defaultIds.has(id)).length;
  }, [settings.hiddenVerseIds]);

  const libraryVerses = useMemo(() => {
    const hiddenSet = new Set(settings.hiddenVerseIds ?? []);
    const visibleDefaults = PRAISE_VERSES.filter((v) => !hiddenSet.has(v.id)).map((v) => {
      const override = versePrompts[v.id];
      return override
        ? { ...v, prompt: override, hasCustomPrompt: true }
        : v;
    });
    return [...customVerses, ...visibleDefaults];
  }, [customVerses, settings.hiddenVerseIds, versePrompts]);

  const esv = useEsvPassages(settings.bibleVersion, customVerses);
  const apiBible = useApiBiblePassages(settings.bibleVersion, customVerses);
  const activeLivePassages = isApiBibleVersion(settings.bibleVersion)
    ? apiBible.passages
    : esv.passages;
  const activeLiveCopyright =
    settings.bibleVersion === 'ESV'
      ? ESV_COPYRIGHT_NOTICE
      : isApiBibleVersion(settings.bibleVersion)
        ? apiBible.copyright
        : '';

  const { permission, requestPermission } = useGentleNotifications(
    settings,
    handleReminderTrigger,
    Boolean(user),
    activeLivePassages,
    libraryVerses,
  );

  const webPush = useWebPush(settings, customVerses);

  const openWatchFromUrl = useCallback(
    (rawUrl: string) => {
      try {
        const parsed = new URL(rawUrl, window.location.origin);
        const watchParam = parsed.searchParams.get('watch');
        const dateParam = parsed.searchParams.get('date');
        if (watchParam === null) return false;
        const watchIdx = Number.parseInt(watchParam, 10);
        if (Number.isNaN(watchIdx) || watchIdx < 0 || watchIdx >= settings.times.length) {
          return false;
        }
        const targetDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayKey;
        const verse = getVerseForSlot(
          targetDate,
          watchIdx,
          settings.times.length,
          0,
          settings.bibleVersion,
          activeLivePassages,
          libraryVerses,
        );
        setActiveTab('today');
        setSheetState({
          isOpen: true,
          slotIndex: watchIdx,
          verse,
        });
        return true;
      } catch {
        return false;
      }
    },
    [activeLivePassages, libraryVerses, settings.bibleVersion, settings.times.length, todayKey],
  );

  // Open the exact watch from a cold notification launch (?watch=N&date=YYYY-MM-DD)
  useEffect(() => {
    if (!authReady || !user) return;
    if (!window.location.search.includes('watch=')) return;
    const opened = openWatchFromUrl(window.location.href);
    if (opened) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [authReady, openWatchFromUrl, user]);

  // Open the exact watch when tapping a notification while the app is already open
  useEffect(() => {
    if (!authReady || !user || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    const handleMessage = (event: MessageEvent) => {
      const data = event.data as { type?: unknown; url?: unknown } | null;
      if (data?.type === 'OPEN_PRAISE_WATCH' && typeof data.url === 'string') {
        openWatchFromUrl(data.url);
      }
    };
    navigator.serviceWorker.addEventListener('message', handleMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleMessage);
    };
  }, [authReady, openWatchFromUrl, user]);

  const navItems: { id: AppTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'today', label: 'Today', icon: Sun },
    { id: 'journal', label: 'Journal', icon: BookOpen },
    { id: 'schedule', label: 'Schedule', icon: Clock },
    { id: 'settings', label: 'Account', icon: UserIcon },
  ];

  const activeSlotTime =
    sheetState.slotIndex >= 0
      ? (settings.times[sheetState.slotIndex] ?? settings.wakeTime)
      : settings.wakeTime;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8F6] flex flex-col items-center justify-center gap-4 p-6">
        <BrandLogo size={52} />
        <p className="font-scripture text-2xl text-[#5A655E]">
          Seven times a day I will praise you
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <SplashPage
          isSigningIn={isSigningIn}
          authError={authError}
          onSignIn={signInWithGoogle}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-[#1C2420] flex flex-col">
      {/* Desktop & Mobile Top Bar (Three-Zone Contract on desktop, compact 52px on mobile) */}
      <header className="sticky top-0 z-30 bg-[#F7F8F6]/90 backdrop-blur-md border-b border-[#E3E6E0] pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-[52px] lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="inline-flex items-center gap-2.5 min-w-0 font-scripture text-lg sm:text-xl font-semibold tracking-tight text-[#1C2420] whitespace-nowrap truncate text-left"
          >
            <BrandLogo size={28} />
            <span className="truncate">Seven times a day I will praise you</span>
          </button>

          {/* Zone 2: Clean Desktop Navigation Links */}
          <nav
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#1C2420] border-[#3D5A4C]'
                      : 'text-[#5A655E] border-transparent hover:text-[#1C2420]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="lg:hidden">
              <PWAInstallButton variant="compact" />
            </div>

            <button
              type="button"
              onClick={() => {
                const active = getNextUpcomingSlot(settings, completedToday);
                const idx = active ? active.index : 0;
                handleOpenPraiseSheet(
                  idx,
                  getVerseForSlot(
                    todayKey,
                    idx,
                    settings.times.length,
                    0,
                    settings.bibleVersion,
                    activeLivePassages,
                    libraryVerses,
                  ),
                );
              }}
              className="hidden lg:inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[#3D5A4C] text-white text-xs font-medium hover:bg-[#2F483C] transition-colors whitespace-nowrap shrink-0"
            >
              Pause &amp; Praise
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
        {activeTab === 'today' && (
          <TodayView
            user={user}
            authError={authError}
            isNewUserOnboarding={isNewUserOnboarding}
            todayKey={todayKey}
            settings={settings}
            esvPassages={activeLivePassages}
            liveCopyright={activeLiveCopyright}
            libraryVerses={libraryVerses}
            completedToday={completedToday}
            entries={entries}
            onDismissOnboarding={dismissOnboarding}
            onOpenPraiseSheet={(idx, verse) => handleOpenPraiseSheet(idx, verse)}
            onToggleSlotCompleted={(idx) => toggleSlotCompleted(idx)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'journal' && (
          <JournalView
            entries={entries}
            onOpenNewReflection={() =>
              handleOpenPraiseSheet(
                -1,
                getVerseForSlot(
                  todayKey,
                  0,
                  settings.times.length,
                  0,
                  settings.bibleVersion,
                  activeLivePassages,
                  libraryVerses,
                ),
              )
            }
            onUpdateEntry={updateJournalEntry}
            onDeleteEntry={deleteJournalEntry}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            settings={settings}
            esvPassages={activeLivePassages}
            libraryVerses={libraryVerses}
            notificationPermission={permission}
            onUpdateSettings={updateSettings}
            onRequestNotificationPermission={requestPermission}
            webPush={webPush}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            user={user}
            isSigningIn={isSigningIn}
            authError={authError}
            settings={settings}
            esv={esv}
            apiBible={apiBible}
            libraryVerses={libraryVerses}
            hiddenCount={hiddenCount}
            onUpdateSettings={updateSettings}
            onAddCustomVerse={addCustomVerse}
            onDeleteCustomVerse={deleteCustomVerse}
            onHideDefaultVerse={hideDefaultVerse}
            onRestoreDefaultVerses={restoreDefaultVerses}
            onUpdateVersePrompt={updateVersePrompt}
            onResetDefaultVersePrompt={resetDefaultVersePrompt}
            onSignIn={signInWithGoogle}
            onSignOut={async () => {
              await signOutUser();
              setActiveTab('today');
            }}
            onReflectOnVerse={(verse) => handleOpenPraiseSheet(-1, verse)}
            onOpenSchedule={() => setActiveTab('schedule')}
          />
        )}
      </main>

      {/* Desktop Quiet Footer */}
      <footer className="hidden lg:block border-t border-[#E3E6E0] py-6">
        <div className="max-w-6xl mx-auto px-8 flex items-center justify-between text-xs text-[#5A655E]">
          <span className="inline-flex items-center gap-2">
            <BrandLogo size={18} />
            <span>Psalm 119:164 · Seven times a day I will praise you</span>
          </span>
          <span>
            {user?.email
              ? `Signed in as ${user.email} · ${entries.length} reflections`
              : `${entries.length} journal reflections saved locally`}
          </span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb-Zone Tab Bar (<= 15% mobile height) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E3E6E0] pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  isActive ? 'text-[#3D5A4C]' : 'text-[#6A756E]'
                }`}
              >
                <Icon
                  className={`w-[22px] h-[22px] ${
                    isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'
                  }`}
                />
                <span className="text-[11px] font-medium tracking-tight mt-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Pause & Praise Reflection Sheet */}
      <PraiseMomentSheet
        isOpen={sheetState.isOpen}
        slotIndex={sheetState.slotIndex}
        slotTime={activeSlotTime}
        totalSlots={settings.times.length}
        bibleVersion={settings.bibleVersion}
        esvPassages={activeLivePassages}
        liveCopyright={activeLiveCopyright}
        libraryVerses={libraryVerses}
        initialVerse={sheetState.verse}
        isAlreadyCompleted={
          sheetState.slotIndex >= 0 &&
          completedToday.includes(sheetState.slotIndex)
        }
        onClose={() => setSheetState((prev) => ({ ...prev, isOpen: false }))}
        onMarkPraisedOnly={(idx) => toggleSlotCompleted(idx, true)}
        onSaveReflection={addJournalEntry}
        onUpdateVersePrompt={updateVersePrompt}
        onResetDefaultVersePrompt={resetDefaultVersePrompt}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SanctuaryApp />
    </ErrorBoundary>
  );
}
