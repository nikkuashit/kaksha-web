import i18n, { type BackendModule } from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

// English is bundled (it is the fallback for every language). Other languages load on demand below.
// School-website strings (default namespace, kept as-is)
import enTranslations from '../locales/en/translation.json'
// App namespaces: one small file per namespace so a native speaker can review them easily
import enCommon from '../locales/en/common.json'
import enAuth from '../locales/en/auth.json'
import enNav from '../locales/en/nav.json'
import enParent from '../locales/en/parent.json'
import enReportTools from '../locales/en/reportTools.json'
import enCampus from '../locales/en/campus.json'
import enOnboarding from '../locales/en/onboarding.json'
import enGroups from '../locales/en/groups.json'
import enIdentity from '../locales/en/identity.json'
import enPricing from '../locales/en/pricing.json'
import enHub from '../locales/en/hub.json'
import enProfile from '../locales/en/profile.json'
import enTemplates from '../locales/en/templates.json'
import enPlatform from '../locales/en/platform.json'
import enReceiptVerify from '../locales/en/receiptVerify.json'
import enSupport from '../locales/en/support.json'
import enStudentLeave from '../locales/en/studentLeave.json'

import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES, languageDir, languageInfo } from './languages'
import { loadLanguageFonts } from './languageFonts'
import { PSEUDO_LANGUAGE, pseudoPostProcessor } from './pseudoLocale'

export { LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES }
export type { AppLanguage } from './languages'

const resources = {
  en: { translation: enTranslations, common: enCommon, auth: enAuth, nav: enNav, parent: enParent, reportTools: enReportTools, campus: enCampus, onboarding: enOnboarding, groups: enGroups, identity: enIdentity, pricing: enPricing, studentLeave: enStudentLeave, hub: enHub, profile: enProfile, templates: enTemplates, platform: enPlatform, receiptVerify: enReceiptVerify, support: enSupport },
}

/** Loads a non-English namespace the first time its language is used (one small JSON chunk per namespace). */
const lazyLoaders = import.meta.glob<{ default: Record<string, unknown> }>(['../locales/*/*.json', '!../locales/en/*.json'])
const lazyBackend: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read(language, namespace, callback) {
    const load = lazyLoaders[`../locales/${language}/${namespace}.json`]
    if (!load) { callback(null, {}); return }
    load().then((m) => { callback(null, m.default) }).catch((err: unknown) => { callback(err as Error, null) })
  },
}

/** Keep <html lang> and <html dir> in sync with the active language (screen readers, fonts, right-to-left). */
function syncHtmlLang(lng: string | undefined) {
  if (typeof document === 'undefined') {return}
  const base = (lng ?? DEFAULT_LANGUAGE).split('-')[0] ?? DEFAULT_LANGUAGE
  document.documentElement.lang = base
  document.documentElement.dir = languageDir(base)
  loadLanguageFonts(languageInfo(base).script)
}

/** Resolves when the first language is loaded. main.tsx waits for it so Hindi users never see a flash of English. */
export const i18nReady = i18n
  .use(lazyBackend)
  .use(pseudoPostProcessor)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    partialBundledLanguages: true,
    postProcess: ['pseudo'],
    ns: ['translation', 'common', 'auth', 'nav', 'parent', 'reportTools', 'campus', 'onboarding', 'groups', 'identity', 'pricing', 'studentLeave', 'hub', 'profile', 'templates', 'platform', 'receiptVerify', 'support'],
    defaultNS: 'translation',
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    fallbackLng: DEFAULT_LANGUAGE,
    debug: false,
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    detection: {
      // A saved choice wins; otherwise follow the phone's language (hi-IN -> hi), else English.
      order: ['querystring', 'localStorage', 'navigator'],
      lookupQuerystring: 'lng',
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
      excludeCacheFor: ['cimode', PSEUDO_LANGUAGE],
    },
  })

syncHtmlLang(i18n.resolvedLanguage ?? i18n.language)
i18n.on('languageChanged', syncHtmlLang)

export default i18n
