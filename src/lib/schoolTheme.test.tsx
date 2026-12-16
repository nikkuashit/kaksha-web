import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { resetBrandingCache, useRefreshBranding, type Branding } from './branding'
import {
  DARK_SURFACE,
  SCHOOL_THEME_CACHE_KEY,
  SCHOOL_THEME_VARS,
  applyCachedSchoolTheme,
  applySchoolTheme,
  cacheSchoolTheme,
  clearSchoolTheme,
  colorForDarkSurface,
  computeSchoolTheme,
  readCachedSchoolTheme,
  resetSchoolTheme,
  useSchoolTheme,
} from './schoolTheme'
import { bestForeground, contrastRatio } from './themeColor'

const get = vi.hoisted(() => vi.fn())
vi.mock('axios', () => ({ default: { get, defaults: { headers: { common: {} } } } }))

const root = () => document.documentElement
const v = (name: string) => root().style.getPropertyValue(name)

describe('applySchoolTheme', () => {
  beforeEach(() => {
    clearSchoolTheme()
    localStorage.clear()
  })

  it('sets the four school variables on <html>', () => {
    const applied = applySchoolTheme('#1D4ED8', '#ffffff')
    expect(applied).not.toBeNull()
    expect(v('--school-primary')).toBe('#1d4ed8')
    expect(v('--school-primary-foreground')).toBe('#ffffff')
    expect(v('--school-primary-dark')).toMatch(/^#[0-9a-f]{6}$/)
    expect(v('--school-primary-dark-foreground')).toMatch(/^#(ffffff|0f172a)$/)
  })

  it('clears every variable for null / undefined', () => {
    applySchoolTheme('#1d4ed8', '#ffffff')
    expect(applySchoolTheme(null)).toBeNull()
    SCHOOL_THEME_VARS.forEach((name) => expect(v(name), name).toBe(''))
    applySchoolTheme('#1d4ed8')
    applySchoolTheme(undefined)
    SCHOOL_THEME_VARS.forEach((name) => expect(v(name), name).toBe(''))
  })

  it('falls back to the default for a colour that is not usable', () => {
    applySchoolTheme('#1d4ed8')
    expect(applySchoolTheme('#fafafa')).toBeNull()
    expect(v('--school-primary')).toBe('')
    expect(applySchoolTheme('not a colour')).toBeNull()
    expect(v('--school-primary')).toBe('')
  })

  it('computes the text colour itself when the server value is missing or unexpected', () => {
    applySchoolTheme('#facc15')
    expect(v('--school-primary-foreground')).toBe('#0f172a')
    applySchoolTheme('#1d4ed8', 'red')
    expect(v('--school-primary-foreground')).toBe('#ffffff')
  })

  it('never touches the status colour variables', () => {
    root().style.setProperty('--color-success', '#10b981')
    applySchoolTheme('#b91c1c', '#ffffff')
    expect(v('--color-success')).toBe('#10b981')
    expect(v('--color-destructive')).toBe('')
    expect(v('--color-warning')).toBe('')
    root().style.removeProperty('--color-success')
  })
})

describe('dark mode', () => {
  it('leaves a colour that already reads on a dark surface unchanged', () => {
    expect(colorForDarkSurface('#60a5fa')).toBe('#60a5fa')
  })

  it('lightens a dark colour until it has contrast 3 against the dark surface, keeping its hue direction', () => {
    const navy = '#1e3a8a'
    expect(contrastRatio(navy, DARK_SURFACE)).toBeLessThan(3)
    const lighter = colorForDarkSurface(navy)
    expect(lighter).not.toBe(navy)
    expect(contrastRatio(lighter, DARK_SURFACE)).toBeGreaterThanOrEqual(3)
  })

  it('works for every dark preset and the darkest allowed colour', () => {
    for (const hex of ['#1e3a8a', '#7f1d1d', '#334155', '#1a1a1a', '#0f766e']) {
      expect(contrastRatio(colorForDarkSurface(hex), DARK_SURFACE), hex).toBeGreaterThanOrEqual(3)
    }
  })

  it('computeSchoolTheme gives the dark variant its own readable text colour', () => {
    const theme = computeSchoolTheme('#1e3a8a', '#ffffff')!
    expect(theme.light).toEqual({ color: '#1e3a8a', foreground: '#ffffff' })
    expect(theme.dark.color).not.toBe('#1e3a8a')
    expect(theme.dark.foreground).toBe(bestForeground(theme.dark.color))
    expect(contrastRatio(theme.dark.color, theme.dark.foreground)).toBeGreaterThanOrEqual(3)
  })

  it('computeSchoolTheme returns null for no or unusable colours', () => {
    expect(computeSchoolTheme(null)).toBeNull()
    expect(computeSchoolTheme('#ffffff')).toBeNull()
    expect(computeSchoolTheme('#000000')).toBeNull()
  })
})

describe('cache', () => {
  beforeEach(() => {
    clearSchoolTheme()
    localStorage.clear()
  })

  it('stores the colour with the school slug', () => {
    cacheSchoolTheme('sunrise', '#1D4ED8', '#ffffff')
    expect(readCachedSchoolTheme()).toEqual({ slug: 'sunrise', color: '#1d4ed8', foreground: '#ffffff' })
  })

  it('a null colour removes the cache', () => {
    cacheSchoolTheme('sunrise', '#1d4ed8')
    cacheSchoolTheme('sunrise', null)
    expect(localStorage.getItem(SCHOOL_THEME_CACHE_KEY)).toBeNull()
  })

  it('ignores corrupt cache values', () => {
    localStorage.setItem(SCHOOL_THEME_CACHE_KEY, '{nope')
    expect(readCachedSchoolTheme()).toBeNull()
    localStorage.setItem(SCHOOL_THEME_CACHE_KEY, JSON.stringify({ color: 5 }))
    expect(readCachedSchoolTheme()).toBeNull()
  })

  it('applies the cached theme on first paint only for the same school', () => {
    cacheSchoolTheme('sunrise', '#15803d', '#ffffff')
    expect(applyCachedSchoolTheme('other-school')).toBe(false)
    expect(v('--school-primary')).toBe('')
    expect(applyCachedSchoolTheme(undefined)).toBe(false)
    expect(applyCachedSchoolTheme('sunrise')).toBe(true)
    expect(v('--school-primary')).toBe('#15803d')
  })

  it('resetSchoolTheme clears the cache and the variables', () => {
    cacheSchoolTheme('sunrise', '#15803d')
    applySchoolTheme('#15803d')
    resetSchoolTheme()
    expect(localStorage.getItem(SCHOOL_THEME_CACHE_KEY)).toBeNull()
    expect(v('--school-primary')).toBe('')
  })
})

describe('useSchoolTheme', () => {
  const branding = (themeColor: string | null, slug = 'sunrise'): Branding => ({
    product_name: 'Kaksha',
    organization: { slug, name: 'Sunrise', location: 'Pune', theme_color: themeColor, theme_foreground: themeColor ? '#ffffff' : null },
  })

  function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    return renderHook(
      () => {
        useSchoolTheme()
        return useRefreshBranding()
      },
      { wrapper },
    )
  }

  beforeEach(() => {
    vi.resetAllMocks()
    resetBrandingCache()
    clearSchoolTheme()
    localStorage.clear()
  })
  afterEach(() => clearSchoolTheme())

  it('themes the page from the public branding and caches it for the school', async () => {
    get.mockResolvedValue({ data: branding('#1d4ed8') })
    setup()
    await waitFor(() => expect(v('--school-primary')).toBe('#1d4ed8'))
    expect(readCachedSchoolTheme()).toMatchObject({ slug: 'sunrise', color: '#1d4ed8' })
  })

  it('re-applies when the branding changes (no reload) and clears when the colour is reset', async () => {
    get.mockResolvedValueOnce({ data: branding('#1d4ed8') }).mockResolvedValueOnce({ data: branding('#b91c1c') }).mockResolvedValueOnce({ data: branding(null) })
    const { result } = setup()
    await waitFor(() => expect(v('--school-primary')).toBe('#1d4ed8'))
    await act(async () => {
      await result.current()
    })
    await waitFor(() => expect(v('--school-primary')).toBe('#b91c1c'))
    await act(async () => {
      await result.current()
    })
    await waitFor(() => expect(v('--school-primary')).toBe(''))
    expect(localStorage.getItem(SCHOOL_THEME_CACHE_KEY)).toBeNull()
  })

  it('uses the default colours when no school resolves', async () => {
    applySchoolTheme('#1d4ed8')
    get.mockResolvedValue({ data: { product_name: 'Kaksha', organization: null } })
    setup()
    await waitFor(() => expect(v('--school-primary')).toBe(''))
  })

  it('keeps the first-paint theme while branding loads, then replaces it with the real one', async () => {
    cacheSchoolTheme('sunrise', '#15803d', '#ffffff')
    expect(applyCachedSchoolTheme('sunrise')).toBe(true)
    let resolve!: (value: { data: Branding }) => void
    get.mockReturnValue(new Promise((r) => (resolve = r)))
    setup()
    expect(v('--school-primary')).toBe('#15803d')
    resolve({ data: branding('#b91c1c') })
    await waitFor(() => expect(v('--school-primary')).toBe('#b91c1c'))
  })
})
