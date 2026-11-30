import { translations, type Language } from '@/lib/translations';
import { Copy, FileText } from 'lucide-react';
import { useState } from 'react';

interface ReceiptIDProps {
  id: string;
  language?: Language;
  showLabel?: boolean;
  showIcon?: boolean;
  copyable?: boolean;
  className?: string;
}

export function ReceiptID({
  id,
  language = 'en',
  showLabel = true,
  showIcon = true,
  copyable = true,
  className = '',
}: ReceiptIDProps) {
  const [copied, setCopied] = useState(false);
  const t = translations[language];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {showIcon && <FileText className="h-4 w-4 text-gray-500" aria-hidden="true" />}
      <div className="flex items-center gap-2">
        {showLabel && <span className="text-sm font-medium text-gray-600">{t.receiptId}:</span>}
        <code className="px-2 py-1 bg-gray-100 text-gray-800 rounded font-mono text-sm">
          {id}
        </code>
      </div>
      {copyable && (
        <button
          onClick={handleCopy}
          className="p-1 hover:bg-gray-100 rounded transition-colors"
          title="Copy ID"
          aria-label="Copy receipt ID to clipboard"
        >
          <Copy
            className={`h-4 w-4 ${copied ? 'text-green-600' : 'text-gray-500'}`}
            aria-hidden="true"
          />
        </button>
      )}
      {copied && (
        <span className="text-xs text-green-600 font-medium" role="status" aria-live="polite">
          Copied!
        </span>
      )}
    </div>
  );
}
