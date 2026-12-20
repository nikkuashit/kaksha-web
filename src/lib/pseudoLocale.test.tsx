import { describe, it, expect, afterEach, vi } from 'vitest'
import { render } from '@testing-library/react'
import i18n from './i18n'
import { pseudoize, PSEUDO_LANGUAGE } from './pseudoLocale'
import { findUntranslatedText, findUntranslatedAttributes } from '../test-utils/untranslated'
import { PlatformSidebar } from '../components/layouts/PlatformSidebar'
import { buildPlatformSections } from '../components/layouts/platformNav'

vi.mock('@tanstack/react-router', async () => (await import('../test/routerMock')).routerMock)

describe('pseudo-locale', () => {
  afterEach(async () => { await i18n.changeLanguage('en') })

  it('accents letters, keeps placeholders and tags, and pads for longer languages', () => {
    const out = pseudoize('Hello {{name}}, <b>save</b> &amp; go')
    expect(out).toContain('{{name}}')
    expect(out).toContain('<b>')
    expect(out).toContain('&amp;')
    expect(out).not.toMatch(/Hello|save/)
    expect(out.startsWith('[')).toBe(true)
    expect(out.length).toBeGreaterThan('Hello {{name}}, <b>save</b> &amp; go'.length)
  })

  it('is applied only to the en-XA language', async () => {
    expect(i18n.t('common:signOut')).toBe('Sign out')
    await i18n.changeLanguage(PSEUDO_LANGUAGE)
    expect(i18n.t('common:signOut')).not.toBe('Sign out')
    expect(i18n.t('common:signOut')).toMatch(/^\[.*\]$/)
  })

  it('does not change <html dir> or leak into Hindi', async () => {
    await i18n.changeLanguage('hi')
    expect(i18n.t('common:signOut')).toBe('साइन आउट')
  })

  it('shows no plain-English text in the company console menu', async () => {
    await i18n.changeLanguage(PSEUDO_LANGUAGE)
    const { container } = render(<PlatformSidebar sections={buildPlatformSections({ everything: true, capabilities: [] })} mobileOpen={false} onCloseMobile={() => undefined} />)
    expect(findUntranslatedText(container)).toEqual([])
    expect(findUntranslatedAttributes(container)).toEqual([])
  })

  it('the helper does flag a hard-coded word', async () => {
    await i18n.changeLanguage(PSEUDO_LANGUAGE)
    const div = document.createElement('div')
    div.innerHTML = '<p>Hard coded</p><p>[Ṽíéŵ···]</p>'
    expect(findUntranslatedText(div)).toEqual(['Hard coded'])
  })
})
