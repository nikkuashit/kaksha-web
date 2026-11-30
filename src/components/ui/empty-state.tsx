import { translations, type Language } from '@/lib/translations';
import { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  language?: Language;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  language = 'en',
  className = '',
}: EmptyStateProps) {
  const t = translations[language];

  return (
    <div className={`flex flex-col items-center justify-center py-12 px-4 ${className}`}>
      {Icon && (
        <div className="mb-4 p-4 bg-gray-100 rounded-full">
          <Icon className="h-12 w-12 text-gray-400" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      {description && <p className="text-sm text-gray-500 text-center max-w-md mb-6">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}

interface EmptyStateSimpleProps {
  message?: string;
  language?: Language;
  className?: string;
}

export function EmptyStateSimple({
  message,
  language = 'en',
  className = '',
}: EmptyStateSimpleProps) {
  const t = translations[language];
  const displayMessage = message || t.noDataAvailable;

  return (
    <div className={`text-center py-8 px-4 text-gray-500 ${className}`}>
      <p className="text-sm">{displayMessage}</p>
    </div>
  );
}
