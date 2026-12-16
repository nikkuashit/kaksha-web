import { useTranslation } from 'react-i18next'

const languages = [
  { code: 'en', label: 'English', short: 'EN', lang: 'en' },
  { code: 'hi', label: 'हिंदी', short: 'हिं', lang: 'hi' },
] as const

interface LanguageSwitcherProps {
  /** "light" for white headers/pages, "dark" for coloured backgrounds. */
  variant?: 'light' | 'dark'
  className?: string
}

/**
 * Two-option language toggle. Both options are always visible (no hidden dropdown),
 * each has a 44px tap target and the choice is persisted by the i18n language detector
 * (localStorage "preferredLanguage").
 */
export function LanguageSwitcher({ variant = 'light', className = '' }: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation('common')
  const current = (i18n.resolvedLanguage ?? i18n.language ?? 'en').split('-')[0]

  const inactive =
    variant === 'dark' ? 'text-white/80 hover:bg-white/20' : 'text-muted-foreground hover:bg-muted'
  const active = variant === 'dark' ? 'bg-white text-gray-900' : 'bg-primary text-primary-foreground'

  return (
    <div
      role="group"
      aria-label={t('language')}
      className={`inline-flex items-center gap-1 rounded-lg border border-border/60 p-0.5 ${className}`}
    >
      {languages.map((lang) => {
        const isActive = current === lang.code
        return (
          <button
            key={lang.code}
            type="button"
            lang={lang.lang}
            aria-pressed={isActive}
            onClick={() => {
              void i18n.changeLanguage(lang.code)
            }}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
              isActive ? active : inactive
            }`}
          >
            <span className="sm:hidden">{lang.short}</span>
            <span className="hidden sm:inline">{lang.label}</span>
          </button>
        )
      })}
    </div>
  )
}
