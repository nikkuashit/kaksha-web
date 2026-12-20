import { describe, it, expect, afterEach } from 'vitest'
import { dynamicKey } from './dynamicKey'
import i18n, { LANGUAGE_STORAGE_KEY } from './i18n'

describe('i18n foundation', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en')
  })

  it('has the same keys in English and Hindi for every app namespace', async () => {
    await i18n.loadLanguages('hi')
    const flatten = (o: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        typeof v === 'object' && v !== null
          ? flatten(v as Record<string, unknown>, `${prefix}${k}.`)
          : [`${prefix}${k}`]
      )
    for (const ns of ['common', 'auth', 'nav', 'parent']) {
      const en = flatten(i18n.getResourceBundle('en', ns)).sort()
      const hi = flatten(i18n.getResourceBundle('hi', ns)).sort()
      expect(hi, ns).toEqual(en)
    }
  })

  it('persists the chosen language and keeps <html lang> in sync', async () => {
    await i18n.changeLanguage('hi')
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('hi')
    expect(document.documentElement.lang).toBe('hi')
    expect(i18n.t('common:signOut')).toBe('साइन आउट')
    await i18n.changeLanguage('en')
    expect(document.documentElement.lang).toBe('en')
    expect(i18n.t('common:signOut')).toBe('Sign out')
  })

  it('falls back to English for untranslated keys', async () => {
    i18n.addResource('en', 'common', 'onlyEnglishKey', 'English only')
    await i18n.changeLanguage('hi')
    expect(i18n.t(dynamicKey('common:onlyEnglishKey'))).toBe('English only')
  })

  it('keeps the school-website strings in the default namespace', () => {
    expect(i18n.exists('common.home', { ns: 'translation' })).toBe(true)
  })

})
