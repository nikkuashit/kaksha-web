import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'

/** Date and time in the user's language, e.g. "16 Dec, 3:05 pm". Empty or invalid input gives "-". */
export function useFormatDateTime() {
  const { i18n } = useTranslation()
  const locale = (i18n.resolvedLanguage ?? 'en').startsWith('hi') ? 'hi-IN' : 'en-IN'
  return (value: string | null | undefined) => {
    if (!value) {return '-'}
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) {return '-'}
    return d.toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
  }
}

export const buttonPrimary =
  'inline-flex items-center justify-center gap-2 px-4 min-h-[44px] sm:min-h-[36px] rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
export const buttonSecondary =
  'inline-flex items-center justify-center gap-2 px-4 min-h-[44px] sm:min-h-[36px] rounded-lg border border-border bg-white text-sm font-medium hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60'
export const inputClass =
  'w-full min-h-[44px] sm:min-h-[36px] rounded-lg border border-border bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:bg-muted'

/** The plain-language name of an alert type, e.g. "Fee overdue". Unknown types fall back to readable text. */
export function eventName(t: TFunction<'hub'>, type: string | null): string {
  if (!type) {return ''}
  return t(`eventName.${type}`, { defaultValue: type.replace(/_/g, ' ') })
}
