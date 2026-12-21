import React from 'react';
import { Bell, BookOpen, CalendarClock, LogIn, UserPlus } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SplashPageProps {
  isSigningIn: boolean;
  authError: string | null;
  onSignIn: () => Promise<void>;
}

export const SplashPage: React.FC<SplashPageProps> = ({
  isSigningIn,
  authError,
  onSignIn,
}) => {
  return (
    <div className="min-h-[100dvh] bg-[#F7F8F6] text-[#1C2420] flex flex-col justify-between pt-safe pb-safe">
      {/* Quiet Single-Line Top Header */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <span className="font-scripture text-xl font-semibold tracking-tight text-[#1C2420] whitespace-nowrap">
          Seven times a day I will praise you
        </span>
        <button
          type="button"
          disabled={isSigningIn}
          onClick={() => void onSignIn()}
          className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl border border-[#DCE0D8] bg-white text-xs font-medium text-[#1C2420] hover:bg-[#EFF2ED] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          {isSigningIn ? 'Signing in...' : 'Sign In'}
        </button>
      </header>

      {/* Main Split Sanctuary Welcome Card */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-6 sm:py-10">
        <div className="w-full max-w-5xl rounded-3xl bg-white border border-[#E3E6E0] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Visual Anchor */}
          <div className="lg:col-span-6 relative min-h-[240px] sm:min-h-[300px] lg:min-h-[540px] bg-[#3D5A4C]">
            <img
              src="/src/assets/images/sanctuary_morning_light_1797254979880.jpg"
              alt="Soft morning sunlight casting olive branch shadows on pale limestone"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover absolute inset-0"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C2420]/85 via-[#1C2420]/35 to-[#1C2420]/10" />

            <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-8 lg:p-10 text-white">
              <p className="text-xs text-white/85 mb-2">Psalm 119:164</p>
              <blockquote
                className="font-scripture text-3xl sm:text-4xl font-semibold leading-[1.18] tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                &ldquo;Seven times a day I praise you because of your righteous ordinances.&rdquo;
              </blockquote>
            </div>
          </div>

          {/* Right Login Panel */}
          <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center gap-8">
            <div className="space-y-3">
              <p className="text-xs text-[#5A655E]">
                Daily Scripture · Gentle alerts · Private journal
              </p>
              <h1
                className="font-scripture text-3xl sm:text-[38px] font-semibold leading-[1.15] tracking-tight text-[#1C2420]"
                style={{ textWrap: 'balance' }}
              >
                A quiet rhythm of praise throughout your day
              </h1>
              <p className="text-[15px] leading-relaxed text-[#5A655E]">
                Sign in to view your personalized praise schedule, receive gentle daily reminders, and keep your reflections private across devices.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onSignIn()}
                className="w-full inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-3 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] active:scale-[0.99] disabled:opacity-50 transition-all"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                {isSigningIn ? 'Signing in...' : 'Sign In with Google'}
              </button>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onSignIn()}
                className="w-full inline-flex items-center justify-center gap-2.5 min-h-[48px] px-5 py-3 rounded-xl border border-[#DCE0D8] bg-white text-[#1C2420] text-sm font-medium hover:bg-[#EFF2ED] disabled:opacity-50 transition-colors"
              >
                <UserPlus className="w-4 h-4 text-[#3D5A4C] shrink-0" />
                {isSigningIn ? 'Preparing account...' : 'Create Account with Google'}
              </button>

              {authError && (
                <p
                  role="alert"
                  className="text-xs text-[#8E3B36] bg-[#FAF4F3] border border-[#E6CFCB] rounded-xl px-4 py-2.5 leading-relaxed"
                >
                  {authError}
                </p>
              )}
            </div>

            <div className="pt-6 border-t border-[#ECEFE9] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#5A655E]">
                <div className="flex items-start gap-2.5 sm:block sm:space-y-1.5">
                  <CalendarClock className="w-4 h-4 text-[#3D5A4C] shrink-0 mt-0.5 sm:mt-0" />
                  <p className="leading-snug">Custom daily schedule tailored to your waking hours</p>
                </div>
                <div className="flex items-start gap-2.5 sm:block sm:space-y-1.5">
                  <Bell className="w-4 h-4 text-[#3D5A4C] shrink-0 mt-0.5 sm:mt-0" />
                  <p className="leading-snug">Gentle chimes and iPhone lock-screen reminders</p>
                </div>
                <div className="flex items-start gap-2.5 sm:block sm:space-y-1.5">
                  <BookOpen className="w-4 h-4 text-[#3D5A4C] shrink-0 mt-0.5 sm:mt-0" />
                  <p className="leading-snug">Searchable gratitude journal synced to your account</p>
                </div>
              </div>

              <div className="lg:hidden pt-1">
                <PWAInstallButton variant="compact" />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 text-center sm:text-left text-xs text-[#5A655E]">
        Psalm 119:164 · Personal schedules and journal reflections remain private to your account.
      </footer>
    </div>
  );
};
