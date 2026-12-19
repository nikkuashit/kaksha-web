import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

// School-website strings (default namespace, kept as-is)
import enTranslations from '../locales/en/translation.json'
import hiTranslations from '../locales/hi/translation.json'
// App namespaces: one small file per namespace so a native speaker can review them easily
import enCommon from '../locales/en/common.json'
import hiCommon from '../locales/hi/common.json'
import enAuth from '../locales/en/auth.json'
import hiAuth from '../locales/hi/auth.json'
import enNav from '../locales/en/nav.json'
import hiNav from '../locales/hi/nav.json'
import enParent from '../locales/en/parent.json'
import hiParent from '../locales/hi/parent.json'
import enReportTools from '../locales/en/reportTools.json'
import hiReportTools from '../locales/hi/reportTools.json'
import enCampus from '../locales/en/campus.json'
import hiCampus from '../locales/hi/campus.json'
import enOnboarding from '../locales/en/onboarding.json'
import hiOnboarding from '../locales/hi/onboarding.json'
import enGroups from '../locales/en/groups.json'
import hiGroups from '../locales/hi/groups.json'
import enIdentity from '../locales/en/identity.json'
import hiIdentity from '../locales/hi/identity.json'
import enPricing from '../locales/en/pricing.json'
import hiPricing from '../locales/hi/pricing.json'
import enHub from '../locales/en/hub.json'
import hiHub from '../locales/hi/hub.json'
import enProfile from '../locales/en/profile.json'
import hiProfile from '../locales/hi/profile.json'
import enTemplates from '../locales/en/templates.json'
import hiTemplates from '../locales/hi/templates.json'
import enPlatform from '../locales/en/platform.json'
import hiPlatform from '../locales/hi/platform.json'
import enReceiptVerify from '../locales/en/receiptVerify.json'
import hiReceiptVerify from '../locales/hi/receiptVerify.json'
import enSupport from '../locales/en/support.json'
import hiSupport from '../locales/hi/support.json'
import enStudentLeave from '../locales/en/studentLeave.json'
import hiStudentLeave from '../locales/hi/studentLeave.json'

export const SUPPORTED_LANGUAGES = ['en', 'hi'] as const
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number]
export const LANGUAGE_STORAGE_KEY = 'preferredLanguage'

const resources = {
  en: { translation: enTranslations, common: enCommon, auth: enAuth, nav: enNav, parent: enParent, reportTools: enReportTools, campus: enCampus, onboarding: enOnboarding, groups: enGroups, identity: enIdentity, pricing: enPricing, studentLeave: enStudentLeave, hub: enHub, profile: enProfile, templates: enTemplates, platform: enPlatform, receiptVerify: enReceiptVerify, support: enSupport },
  hi: { translation: hiTranslations, common: hiCommon, auth: hiAuth, nav: hiNav, parent: hiParent, reportTools: hiReportTools, campus: hiCampus, onboarding: hiOnboarding, groups: hiGroups, identity: hiIdentity, pricing: hiPricing, studentLeave: hiStudentLeave, hub: hiHub, profile: hiProfile, templates: hiTemplates, platform: hiPlatform, receiptVerify: hiReceiptVerify, support: hiSupport },
}

/** Keep <html lang> in sync with the active language (screen readers, fonts, hyphenation). */
function syncHtmlLang(lng: string | undefined) {
  if (typeof document === 'undefined') {return}
  const base = (lng ?? 'en').split('-')[0] ?? 'en'
  document.documentElement.lang = base
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    ns: ['translation', 'common', 'auth', 'nav', 'parent', 'reportTools', 'campus', 'onboarding', 'groups', 'identity', 'pricing', 'studentLeave', 'hub', 'profile', 'templates', 'platform', 'receiptVerify', 'support'],
    defaultNS: 'translation',
    supportedLngs: [...SUPPORTED_LANGUAGES],
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    fallbackLng: 'en',
    debug: false,
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    detection: {
      // A saved choice wins; otherwise follow the phone's language (hi-IN -> hi), else English.
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
  })

syncHtmlLang(i18n.resolvedLanguage ?? i18n.language)
i18n.on('languageChanged', syncHtmlLang)

export default i18n
