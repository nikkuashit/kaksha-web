import { translations, type Language } from '@/lib/translations';
import type { SyncState } from '@/types/theme';
import { Check, Loader2, WifiOff } from 'lucide-react';

interface SyncStatusProps {
  state: SyncState;
  language?: Language;
  className?: string;
  showMessage?: boolean;
}

export function SyncStatus({
  state,
  language = 'en',
  className = '',
  showMessage = true,
}: SyncStatusProps) {
  const t = translations[language];

  const statusConfig: Record<
    SyncState,
    { icon: typeof Check; color: string; bgColor: string; message: string; label: string; animate?: boolean }
  > = {
    synced: {
      icon: Check,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      message: t.allChangesSaved,
      label: t.synced,
    },
    syncing: {
      icon: Loader2,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      message: t.savingChanges,
      label: t.syncing,
      animate: true,
    },
    offline: {
      icon: WifiOff,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      message: t.changesSavedLocally,
      label: t.offline,
    },
  };

  const config = statusConfig[state];
  const Icon = config.icon;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bgColor} ${className}`}
      role="status"
      aria-live="polite"
    >
      <Icon
        className={`h-4 w-4 ${config.color} ${config.animate ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span className={`text-sm font-medium ${config.color}`}>
        {showMessage ? config.message : config.label}
      </span>
    </div>
  );
}
