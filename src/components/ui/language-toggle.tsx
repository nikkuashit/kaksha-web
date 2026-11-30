import { translations, type Language } from '@/lib/translations';
import { Languages } from 'lucide-react';
import { useState } from 'react';

interface LanguageToggleProps {
  defaultLanguage?: Language;
  onChange?: (language: Language) => void;
  className?: string;
  variant?: 'button' | 'switch';
}

export function LanguageToggle({
  defaultLanguage = 'en',
  onChange,
  className = '',
  variant = 'button',
}: LanguageToggleProps) {
  const [currentLanguage, setCurrentLanguage] = useState<Language>(defaultLanguage);

  const handleToggle = () => {
    const newLanguage = currentLanguage === 'en' ? 'hi' : 'en';
    setCurrentLanguage(newLanguage);
    onChange?.(newLanguage);
  };

  const t = translations[currentLanguage];
  const buttonText = currentLanguage === 'en' ? t.switchToHindi : t.switchToEnglish;

  if (variant === 'switch') {
    return (
      <button
        onClick={handleToggle}
        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors ${className}`}
        aria-label={buttonText}
      >
        <Languages className="h-4 w-4" aria-hidden="true" />
        <div className="flex items-center gap-1">
          <span
            className={`text-sm font-medium transition-colors ${
              currentLanguage === 'en' ? 'text-gray-900' : 'text-gray-500'
            }`}
          >
            EN
          </span>
          <span className="text-gray-400">|</span>
          <span
            className={`text-sm font-medium transition-colors ${
              currentLanguage === 'hi' ? 'text-gray-900' : 'text-gray-500'
            }`}
          >
            हिं
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      onClick={handleToggle}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors ${className}`}
      aria-label={buttonText}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span className="text-sm font-medium">{currentLanguage === 'en' ? 'हिंदी' : 'English'}</span>
    </button>
  );
}

/**
 * Hook to manage language state
 */
export function useLanguage(initialLanguage: Language = 'en') {
  const [language, setLanguage] = useState<Language>(initialLanguage);

  return {
    language,
    setLanguage,
    isEnglish: language === 'en',
    isHindi: language === 'hi',
    toggle: () => setLanguage((prev) => (prev === 'en' ? 'hi' : 'en')),
  };
}
