/**
 * Language registry: the single source of truth for which languages the app offers.
 * Adding a language = add its JSON files under src/locales/<code>/ and ONE entry here.
 * The switcher, detection, <html lang/dir> and tests all read from this list.
 */
export interface LanguageInfo {
  /** i18next code (base language, e.g. "hi"). */
  code: string
  /** Name written in the language itself (shown in the switcher). */
  nativeName: string
  /** Very short label for tight spaces. */
  short: string
  /** Writing direction. */
  dir: 'ltr' | 'rtl'
  /** BCP-47 locale used by Intl formatting when no country is known. */
  locale: string
  /** Unicode script, used by tests to check translations are in the right script. */
  script: 'Latn' | 'Deva' | 'Arab'
}

export const LANGUAGES = [
  { code: 'en', nativeName: 'English', short: 'EN', dir: 'ltr', locale: 'en', script: 'Latn' },
  { code: 'hi', nativeName: 'हिंदी', short: 'हिं', dir: 'ltr', locale: 'hi-IN', script: 'Deva' },
] as const satisfies readonly LanguageInfo[]

export type AppLanguage = (typeof LANGUAGES)[number]['code']
export const SUPPORTED_LANGUAGES: readonly AppLanguage[] = LANGUAGES.map((l) => l.code)
export const DEFAULT_LANGUAGE: AppLanguage = 'en'
export const LANGUAGE_STORAGE_KEY = 'preferredLanguage'

export function languageInfo(code: string | undefined): LanguageInfo {
  const base = (code ?? DEFAULT_LANGUAGE).split('-')[0]
  return LANGUAGES.find((l) => l.code === base) ?? LANGUAGES[0]
}

export function languageDir(code: string | undefined): 'ltr' | 'rtl' {
  return languageInfo(code).dir
}

export function isSupported(code: string | undefined): boolean {
  return LANGUAGES.some((l) => l.code === (code ?? '').split('-')[0])
}
