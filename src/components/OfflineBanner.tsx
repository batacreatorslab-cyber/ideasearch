import React from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#1A1A1A] border border-[#D4AF37]/60 px-4 py-2 text-xs font-medium text-[#F5E09B] shadow-lg backdrop-blur-md whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4AF37]" />
      <span>{t('offline.banner')}</span>
    </div>
  );
};
