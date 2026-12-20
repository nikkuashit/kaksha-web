import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../../lib/languages'

/** Up to this many languages we show buttons; beyond it a dropdown keeps the header tidy. */
const MAX_BUTTONS = 3

interface LanguageSwitcherProps {
  /** "light" for white headers/pages, "dark" for coloured backgrounds. */
  variant?: 'light' | 'dark'
  className?: string
}

/**
 * Language picker driven by the registry (lib/languages.ts). With a few languages every option is a visible
 * 44px button; with more it becomes a dropdown. The choice is persisted by the i18n detector
 * (localStorage "preferredLanguage").
 */
export function LanguageSwitcher({ variant = 'light', className = '' }: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation('common')
  const current = (i18n.resolvedLanguage ?? i18n.language ?? 'en').split('-')[0]

  if (LANGUAGES.length > MAX_BUTTONS) {
    return (
      <select
        aria-label={t('language')}
        value={current}
        onChange={(e) => { void i18n.changeLanguage(e.target.value) }}
        className={`min-h-[44px] rounded-lg border border-border/60 bg-transparent px-2 text-sm ${className}`}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} lang={lang.code}>{lang.nativeName}</option>
        ))}
      </select>
    )
  }

  const inactive =
    variant === 'dark' ? 'text-white/80 hover:bg-white/20' : 'text-muted-foreground hover:bg-muted'
  const active = variant === 'dark' ? 'bg-white text-gray-900' : 'bg-primary text-primary-foreground'

  return (
    <div
      role="group"
      aria-label={t('language')}
      className={`inline-flex items-center gap-1 rounded-lg border border-border/60 p-0.5 ${className}`}
    >
      {LANGUAGES.map((lang) => {
        const isActive = current === lang.code
        return (
          <button
            key={lang.code}
            type="button"
            lang={lang.code}
            aria-pressed={isActive}
            onClick={() => {
              void i18n.changeLanguage(lang.code)
            }}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
              isActive ? active : inactive
            }`}
          >
            <span className="sm:hidden">{lang.short}</span>
            <span className="hidden sm:inline">{lang.nativeName}</span>
          </button>
        )
      })}
    </div>
  )
}
