import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="text-sm text-[#5A655E]">
          Installed on your Home Screen. Gentle notifications can be enabled in Schedule.
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  const guideModal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1C2420]/45 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-3xl bg-white border border-[#E3E6E0] p-6 shadow-xl pb-safe">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-xs text-[#5A655E] mb-1">iPhone Setup</p>
                  <h3
                    id="ios-install-title"
                    className="font-scripture text-2xl font-semibold text-[#1C2420]"
                  >
                    Add to your iPhone Home Screen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close guide"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A655E] hover:bg-[#EFF2ED] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-[#1C2420] leading-relaxed mb-6">
                <li className="flex items-start gap-3">
                  <span className="tabular-nums font-semibold text-[#3D5A4C] mt-0.5">
                    1.
                  </span>
                  <span>
                    Open this page in <strong>Safari</strong> on your iPhone and tap
                    the <Share className="inline w-4 h-4 mx-0.5 text-[#3D5A4C]" />{' '}
                    <strong>Share</strong> button in the bottom toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="tabular-nums font-semibold text-[#3D5A4C] mt-0.5">
                    2.
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                    <strong>Add</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="tabular-nums font-semibold text-[#3D5A4C] mt-0.5">
                    3.
                  </span>
                  <span>
                    Launch the app from your Home Screen icon to enable gentle iOS
                    notifications and full-screen quiet reflection.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[48px] rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] transition-colors"
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          variant === 'card'
            ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3D5A4C] text-white text-sm font-medium hover:bg-[#2F483C] transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE0D8] bg-white text-[#1C2420] text-xs font-medium hover:bg-[#EFF2ED] transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="w-4 h-4 text-[#3D5A4C]" />
        {isIOS ? 'Add to iPhone' : 'iPhone Install Guide'}
      </button>

      {guideModal}
    </>
  );
};
