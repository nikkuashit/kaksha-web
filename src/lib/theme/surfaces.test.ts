import { describe, it, expect, afterEach } from 'vitest'
import { applyThemeToCSS, getDefaultTheme, mergeThemes, withoutSurfaces } from './utils'
import { themePresets } from './presets'
import type { CustomTheme } from './types'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(__dirname, '..', '..', 'index.css'), 'utf8')

/** A theme saved in a browser is partial, not a full CustomTheme. */
const partial = (colors: Record<string, string>) => ({ colors }) as unknown as Partial<CustomTheme>

/** Relative luminance of a #rrggbb colour (WCAG). */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}
/** Cards must be visibly different from the page: white on white made every card vanish. */
const MIN_CARD_ON_PAGE = 1.05

/** The page tint lives in index.css as --color-page (the theme system never overrides it). */
const PAGE = /--color-page:\s*(#[0-9a-fA-F]{6})/.exec(css)?.[1] ?? ''

describe('page and card surfaces', () => {
  it('the app page is a tint, and every shell and the body use it', () => {
    expect(PAGE).toMatch(/^#[0-9a-f]{6}$/i)
    expect(contrast('#ffffff', PAGE)).toBeGreaterThanOrEqual(MIN_CARD_ON_PAGE)
    expect(css).toMatch(/body\s*{[^}]*background-color:\s*var\(--color-page\)/)
  })

  const themes = [{ id: 'default theme', colors: getDefaultTheme().colors }, ...themePresets.map((p) => ({ id: p.id, colors: p.theme.colors }))]

  it.each(themes.map((t) => [t.id, t.colors] as const))('%s: cards are white, fields and dialogs stay white', (_id, colors) => {
    expect(colors?.card).toBe('#ffffff')
    expect(colors?.background).toBe('#ffffff')
  })

  it.each(themes.map((t) => [t.id, t.colors] as const))('%s: grey panels and borders stay visible on cards and on the page', (_id, colors) => {
    expect(luminance(colors!.muted!)).toBeLessThan(luminance(PAGE))
    expect(luminance(colors!.border!)).toBeLessThan(luminance(PAGE))
  })

  it('text stays readable on the page tint', () => {
    const c = getDefaultTheme().colors
    expect(contrast(c.foreground!, PAGE)).toBeGreaterThan(12)
  })
})

describe('saved themes cannot bring the white page back', () => {
  afterEach(() => { document.documentElement.removeAttribute('style') })

  it('strips surface colours but keeps brand colours', () => {
    const saved = withoutSurfaces(partial({ primary: '#123456', background: '#ffffff', card: '#ffffff', muted: '#f1f5f9', border: '#e2e8f0' }))
    expect(saved.colors).toEqual({ primary: '#123456' })
  })

  it('an old saved all-white theme leaves the new page tint in place', () => {
    const old = partial({ primary: '#0a7a3f', background: '#ffffff', card: '#ffffff' })
    applyThemeToCSS(mergeThemes(getDefaultTheme(), withoutSurfaces(old)))
    const root = document.documentElement.style
    expect(root.getPropertyValue('--color-background')).toBe('#ffffff')
    expect(root.getPropertyValue('--color-card')).toBe('#ffffff')
    expect(root.getPropertyValue('--color-primary')).toBe('#0a7a3f')
  })
})
