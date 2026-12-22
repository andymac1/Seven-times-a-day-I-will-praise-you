import React from 'react';
import { LogIn, UserPlus } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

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
    <div className="min-h-[100dvh] bg-[#F7F8F6] text-[#1C2420] flex flex-col pt-safe pb-safe">
      {/* Quiet Single-Row Header */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8 border-b border-[#E3E6E0]/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size={30} />
          <span className="font-scripture text-xl font-semibold tracking-tight text-[#1C2420] whitespace-nowrap truncate">
            Seven times a day I will praise you
          </span>
        </div>

        <button
          type="button"
          disabled={isSigningIn}
          onClick={() => void onSignIn()}
          className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl border border-[#DCE0D8] bg-white text-xs font-medium text-[#1C2420] hover:bg-[#EFF2ED] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D5A4C]/35"
        >
          {isSigningIn ? 'Signing in...' : 'Sign In'}
        </button>
      </header>

      {/* Main Editorial Welcome */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 lg:py-16 flex flex-col justify-center gap-12 lg:gap-16">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Invitation Column */}
          <div className="lg:col-span-6 flex flex-col justify-center gap-8 order-2 lg:order-1">
            <div className="space-y-4">
              <p className="text-xs font-medium text-[#5A655E]">
                Psalm 119:164
              </p>
              <h1
                className="font-scripture text-[clamp(2.5rem,4.4vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-[#1C2420]"
                style={{ textWrap: 'balance' }}
              >
                Make room for praise in the quiet moments of your day
              </h1>
              <p className="text-[16px] leading-[1.65] text-[#5A655E] max-w-[46ch]">
                A peaceful space centered on Scripture, reflection, and gratitude. Sign in or create your personal account to step inside.
              </p>
            </div>

            <div className="space-y-3.5 max-w-md">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void onSignIn()}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] active:scale-[0.99] disabled:opacity-50 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D5A4C]/40"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  {isSigningIn ? 'Signing in...' : 'Sign In'}
                </button>

                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void onSignIn()}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl border border-[#DCE0D8] bg-white text-[#1C2420] text-sm font-medium hover:bg-[#EFF2ED] disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D5A4C]/35"
                >
                  <UserPlus className="w-4 h-4 text-[#3D5A4C] shrink-0" />
                  {isSigningIn ? 'Please wait...' : 'Create Account'}
                </button>
              </div>

              <p className="text-xs text-[#6A756E]">
                Continue securely with Google · Your account stays private
              </p>

              {authError && (
                <p
                  role="alert"
                  className="text-xs text-[#8E3B36] bg-[#FAF4F3] border border-[#E6CFCB] rounded-xl px-4 py-2.5 leading-relaxed"
                >
                  {authError}
                </p>
              )}
            </div>
          </div>

          {/* Right Photographic Anchor */}
          <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[380px] lg:min-h-[500px] rounded-3xl overflow-hidden bg-[#3D5A4C] order-1 lg:order-2">
            <img
              src="/src/assets/images/sanctuary_morning_light_1797254979880.jpg"
              alt="Morning sunlight casting soft olive branch shadows across pale limestone"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1C2420]/82 via-[#1C2420]/25 to-transparent" />

            <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-9 text-white">
              <blockquote
                className="font-scripture text-2xl sm:text-[32px] font-medium leading-[1.24] tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                &ldquo;Seven times a day, I praise you, because of your righteous ordinances.&rdquo;
              </blockquote>
              <p className="text-xs text-white/80 mt-3">
                Psalm 119:164 · World English Bible
              </p>
            </div>
          </div>
        </section>

        {/* Quiet Scripture Closing Band */}
        <section className="border-t border-[#E3E6E0] pt-8 sm:pt-10 text-center">
          <p
            className="font-scripture italic text-xl sm:text-2xl text-[#3F4A44] max-w-2xl mx-auto leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            &ldquo;From the rising of the sun to its going down, Yahweh&rsquo;s name is to be praised.&rdquo;
          </p>
          <p className="text-xs text-[#6A756E] mt-2">
            Psalm 113:3 · World English Bible
          </p>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 border-t border-[#E3E6E0]/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5A655E]">
        <div className="flex items-center gap-2">
          <BrandLogo size={20} />
          <span>Psalm 119:164</span>
        </div>
        <div className="flex items-center gap-5">
          <button
            type="button"
            disabled={isSigningIn}
            onClick={() => void onSignIn()}
            className="hover:text-[#1C2420] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            Sign In
          </button>
          <span aria-hidden="true" className="text-[#C9D0C6]">·</span>
          <button
            type="button"
            disabled={isSigningIn}
            onClick={() => void onSignIn()}
            className="hover:text-[#1C2420] disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            Create Account
          </button>
        </div>
      </footer>
    </div>
  );
};
