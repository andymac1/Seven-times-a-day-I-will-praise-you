import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-6 left-4 z-40 flex items-center gap-2 rounded-xl bg-[#1C2420] px-3.5 py-2 text-xs font-medium text-[#F7F8F6] shadow-md">
      <WifiOff className="w-3.5 h-3.5 text-[#D9C7A3]" />
      <span>Offline — saved verses &amp; journal remain available</span>
    </div>
  );
};
