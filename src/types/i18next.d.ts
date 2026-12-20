import 'i18next'
import type enTranslation from '../locales/en/translation.json'
import type enCommon from '../locales/en/common.json'
import type enAuth from '../locales/en/auth.json'
import type enNav from '../locales/en/nav.json'
import type enParent from '../locales/en/parent.json'
import type enReportTools from '../locales/en/reportTools.json'
import type enCampus from '../locales/en/campus.json'
import type enOnboarding from '../locales/en/onboarding.json'
import type enGroups from '../locales/en/groups.json'
import type enIdentity from '../locales/en/identity.json'
import type enPricing from '../locales/en/pricing.json'
import type enHub from '../locales/en/hub.json'
import type enProfile from '../locales/en/profile.json'
import type enTemplates from '../locales/en/templates.json'
import type enPlatform from '../locales/en/platform.json'
import type enReceiptVerify from '../locales/en/receiptVerify.json'
import type enSupport from '../locales/en/support.json'
import type enStudentLeave from '../locales/en/studentLeave.json'

/** Typed keys: t('wrong.key') fails type-check. English JSON is the source of truth. */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: {
      translation: typeof enTranslation
      common: typeof enCommon
      auth: typeof enAuth
      nav: typeof enNav
      parent: typeof enParent
      reportTools: typeof enReportTools
      campus: typeof enCampus
      onboarding: typeof enOnboarding
      groups: typeof enGroups
      identity: typeof enIdentity
      pricing: typeof enPricing
      hub: typeof enHub
      profile: typeof enProfile
      templates: typeof enTemplates
      platform: typeof enPlatform
      receiptVerify: typeof enReceiptVerify
      support: typeof enSupport
      studentLeave: typeof enStudentLeave
    }
  }
}
