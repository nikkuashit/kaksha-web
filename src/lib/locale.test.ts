import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import i18n from './i18n'
import { LANGUAGE_STORAGE_KEY } from './languages'
import { DEFAULT_LOCALE, applySchoolLanguage, getLocale, intlLocale, loadLocale, setLocale } from './locale'

const branding = vi.hoisted(() => ({ fetchBranding: vi.fn() }))
vi.mock('./branding', () => branding)
vi.mock('./orgSlug', () => ({ getCurrentOrgSlug: () => 'sunrise' }))

beforeEach(() => { setLocale(DEFAULT_LOCALE); localStorage.clear(); branding.fetchBranding.mockReset() })
afterEach(async () => { await i18n.changeLanguage('en'); localStorage.clear() })

describe('loadLocale', () => {
  it('takes the school locale from the branding call and caches it per school', async () => {
    branding.fetchBranding.mockResolvedValue({ organization: { locale: { ...DEFAULT_LOCALE, country_code: 'AE', currency: 'AED' } } })
    await loadLocale()
    expect(getLocale().currency).toBe('AED')
    expect(JSON.parse(localStorage.getItem('kaksha.locale.sunrise') ?? '{}').currency).toBe('AED')
  })

  it('uses the cache straight away on the next visit without waiting for the network', async () => {
    localStorage.setItem('kaksha.locale.sunrise', JSON.stringify({ ...DEFAULT_LOCALE, currency: 'KES', country_code: 'KE' }))
    branding.fetchBranding.mockReturnValue(new Promise(() => undefined)) // never answers
    await loadLocale()
    expect(getLocale().currency).toBe('KES')
  })

  it('keeps the default when the API fails or the school has no locale', async () => {
    branding.fetchBranding.mockResolvedValue({ organization: null })
    await loadLocale()
    expect(getLocale()).toEqual(DEFAULT_LOCALE)
  })
})

describe('language', () => {
  it('builds the Intl tag from the language and the school country', async () => {
    setLocale({ country_code: 'AE' })
    expect(intlLocale()).toBe('en-AE')
    await i18n.changeLanguage('hi')
    expect(intlLocale()).toBe('hi-AE')
  })

  it('uses the school default language only when the person has not chosen one', async () => {
    setLocale({ language: 'hi' })
    await applySchoolLanguage()
    expect(i18n.resolvedLanguage).toBe('hi')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull() // still "not chosen"
    await i18n.changeLanguage('en') // the person picks English
    await applySchoolLanguage()
    expect(i18n.resolvedLanguage).toBe('en')
  })
})
