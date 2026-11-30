import { translations, type Language } from '@/lib/translations';
import { format } from 'date-fns';
import { Clock } from 'lucide-react';

interface TimestampDisplayProps {
  date: Date | string | number;
  language?: Language;
  showLabel?: boolean;
  showIcon?: boolean;
  formatString?: string;
  className?: string;
}

export function TimestampDisplay({
  date,
  language = 'en',
  showLabel = false,
  showIcon = true,
  formatString = 'h:mm:ss a',
  className = '',
}: TimestampDisplayProps) {
  const t = translations[language];

  const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  const formattedTime = format(dateObj, formatString);

  return (
    <div className={`inline-flex items-center gap-2 text-sm text-gray-600 ${className}`}>
      {showIcon && <Clock className="h-4 w-4" aria-hidden="true" />}
      {showLabel && <span className="font-medium">{t.timestamp}:</span>}
      <time dateTime={dateObj.toISOString()} className="font-mono">
        {formattedTime}
      </time>
    </div>
  );
}

interface PreciseTimestampProps extends Omit<TimestampDisplayProps, 'formatString'> {
  includeDate?: boolean;
}

/**
 * Displays a precise timestamp with both date and time
 * Example: "Mar 15, 2026 7:23:45 AM"
 */
export function PreciseTimestamp({
  date,
  language = 'en',
  showLabel = false,
  showIcon = true,
  includeDate = true,
  className = '',
}: PreciseTimestampProps) {
  const formatString = includeDate ? 'MMM dd, yyyy h:mm:ss a' : 'h:mm:ss a';

  return (
    <TimestampDisplay
      date={date}
      language={language}
      showLabel={showLabel}
      showIcon={showIcon}
      formatString={formatString}
      className={className}
    />
  );
}
