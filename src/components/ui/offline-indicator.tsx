import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useTranslation } from 'react-i18next';
import { Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

interface OfflineIndicatorProps {
  /** @deprecated language now follows the app language (i18n). */
  language?: string;
  className?: string;
}

export function OfflineIndicator({ className = '' }: OfflineIndicatorProps) {
  const { isOffline, isOnline } = useNetworkStatus();
  const [showBanner, setShowBanner] = useState(false);
  const [justCameOnline, setJustCameOnline] = useState(false);

  useEffect(() => {
    if (isOffline) {
      setShowBanner(true);
      setJustCameOnline(false);
    } else if (showBanner && isOnline) {
      // User just came back online
      setJustCameOnline(true);
      // Hide the "back online" message after 3 seconds
      const timer = setTimeout(() => {
        setShowBanner(false);
        setJustCameOnline(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isOffline, isOnline, showBanner]);

  const { t } = useTranslation('common');

  // The live region stays mounted so screen readers announce text changes politely.
  // It sits in the normal document flow (not fixed) so it never covers the header.
  return (
    <div className={className} role="status" aria-live="polite" aria-atomic="true">
      {showBanner &&
        (justCameOnline ? (
          <div className="bg-green-600 text-white px-4 py-2 flex items-center justify-center gap-2 text-sm">
            <Wifi className="h-5 w-5 shrink-0" aria-hidden />
            <p className="font-medium">{t('backOnline')}</p>
          </div>
        ) : (
          <div className="bg-orange-600 text-white px-4 py-2 flex items-center justify-center gap-2 text-sm">
            <WifiOff className="h-5 w-5 shrink-0" aria-hidden />
            <p className="font-medium">{t('offlineBanner')}</p>
          </div>
        ))}
    </div>
  );
}
