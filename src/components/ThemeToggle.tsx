import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '../hooks/useTheme';

interface ThemeToggleButtonProps {
  preference: ThemePreference;
  onCycle: () => void;
}

const THEME_LABELS: Record<ThemePreference, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  preference,
  onCycle,
}) => {
  const Icon =
    preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor;
  const label = THEME_LABELS[preference];

  return (
    <button
      type="button"
      onClick={onCycle}
      aria-label={`Appearance: ${label}. Click to switch theme.`}
      title={`Appearance: ${label}`}
      className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl border border-[#DCE0D8] dark:border-[#2C3630] bg-white dark:bg-[#1A211D] text-[#5A655E] dark:text-[#A4B2A9] hover:text-[#1C2420] dark:hover:text-[#ECEFE9] hover:bg-[#EFF2ED] dark:hover:bg-[#222B26] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D5A4C]/35 dark:focus-visible:ring-[#6F9E86]/45"
    >
      <Icon className="w-4 h-4" />
    </button>
  );
};

interface ThemeSegmentedControlProps {
  preference: ThemePreference;
  onChange: (next: ThemePreference) => void;
}

export const ThemeSegmentedControl: React.FC<ThemeSegmentedControlProps> = ({
  preference,
  onChange,
}) => {
  const options: { id: ThemePreference; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div
      className="inline-flex items-center rounded-xl bg-[#F1F3EE] dark:bg-[#121714] border border-transparent dark:border-[#2C3630] p-1 gap-0.5"
      role="group"
      aria-label="Appearance preference"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const isActive = preference === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-white dark:bg-[#222B26] text-[#1C2420] dark:text-[#ECEFE9] shadow-xs'
                : 'text-[#5A655E] dark:text-[#9BA89F] hover:text-[#1C2420] dark:hover:text-[#ECEFE9]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
