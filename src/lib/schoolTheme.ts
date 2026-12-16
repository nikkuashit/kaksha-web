/**
 * Runtime school theme colour.
 *
 * A school picks one colour in Settings (School identity). It is applied by setting four CSS
 * variables on <html>; src/index.css maps them onto the --brand-primary pair that Tailwind's
 * `primary` and `ring` colours (bg-primary, text-primary, ring-ring, bg-primary/10 ...) read:
 *
 *   --school-primary                  colour on light surfaces
 *   --school-primary-foreground       text on that colour
 *   --school-primary-dark             the same colour, lightened where needed for dark surfaces
 *   --school-primary-dark-foreground  text on the dark-mode colour
 *
 * Both modes are written up front and the `.dark` class picks between them in CSS, so switching
 * light/dark needs no JavaScript. Status colours (success, warning, destructive) are untouched.
 *
 * The last theme is cached in localStorage next to the school's slug so the first paint can use
 * it before the branding request returns. The cache is dropped on logout and on every school
 * switch, and is only ever applied for the school it was saved for.
 */
import { useEffect } from 'react'
import { useBranding } from './branding'
import {
  DARK_FOREGROUND,
  LIGHT_FOREGROUND,
  MIN_THEME_CONTRAST,
  bestForeground,
  contrastRatio,
  isUsableThemeColor,
  normalizeHex,
  tint,
} from './themeColor'

export const SCHOOL_THEME_CACHE_KEY = 'kaksha.schoolTheme'

export const SCHOOL_THEME_VARS = [
  '--school-primary',
  '--school-primary-foreground',
  '--school-primary-dark',
  '--school-primary-dark-foreground',
] as const

/** A conservative stand-in for the dark UI surfaces (card / muted are about this bright). */
export const DARK_SURFACE = '#141c24'

export interface SchoolThemeColors {
  light: { color: string; foreground: string }
  dark: { color: string; foreground: string }
}

/**
 * Lightens `hex` (mixing towards white) until it reaches `minContrast` against `surface`.
 * Colours that already read well on the surface are returned unchanged.
 */
export function colorForDarkSurface(hex: string, surface: string = DARK_SURFACE, minContrast: number = MIN_THEME_CONTRAST): string {
  let color = hex
  for (let amount = 0.06; contrastRatio(color, surface) < minContrast && amount <= 1.0001; amount += 0.06) {
    color = tint(hex, amount)
  }
  return color
}

function pickForeground(color: string, preferred?: string | null): string {
  return preferred === LIGHT_FOREGROUND || preferred === DARK_FOREGROUND ? preferred : bestForeground(color)
}

/** The light and dark variants for a theme colour, or null when it is missing or not usable. */
export function computeSchoolTheme(themeColor: string | null | undefined, foreground?: string | null): SchoolThemeColors | null {
  const color = themeColor ? normalizeHex(themeColor) : null
  if (!color || !isUsableThemeColor(color)) {
    return null
  }
  const dark = colorForDarkSurface(color)
  return {
    light: { color, foreground: pickForeground(color, foreground) },
    // Recomputed: a lightened colour can need the other text colour.
    dark: { color: dark, foreground: dark === color ? pickForeground(color, foreground) : bestForeground(dark) },
  }
}

/** Removes the theme variables so the Kaksha default colours apply again. */
export function clearSchoolTheme(root: HTMLElement = document.documentElement): void {
  SCHOOL_THEME_VARS.forEach((name) => root.style.removeProperty(name))
}

/**
 * Applies the school theme colour, or clears it when `themeColor` is null/undefined or unusable.
 * Returns the colours that were applied (null when it fell back to the default).
 */
export function applySchoolTheme(
  themeColor: string | null | undefined,
  foreground?: string | null,
  root: HTMLElement = document.documentElement,
): SchoolThemeColors | null {
  const theme = computeSchoolTheme(themeColor, foreground)
  if (!theme) {
    clearSchoolTheme(root)
    return null
  }
  root.style.setProperty('--school-primary', theme.light.color)
  root.style.setProperty('--school-primary-foreground', theme.light.foreground)
  root.style.setProperty('--school-primary-dark', theme.dark.color)
  root.style.setProperty('--school-primary-dark-foreground', theme.dark.foreground)
  return theme
}

// --- localStorage cache ---------------------------------------------------------------------

interface CachedTheme {
  slug: string
  color: string
  foreground: string | null
}

export function cacheSchoolTheme(slug: string, themeColor: string | null | undefined, foreground?: string | null): void {
  try {
    const color = themeColor ? normalizeHex(themeColor) : null
    if (!color) {
      localStorage.removeItem(SCHOOL_THEME_CACHE_KEY)
      return
    }
    const value: CachedTheme = { slug, color, foreground: foreground ?? null }
    localStorage.setItem(SCHOOL_THEME_CACHE_KEY, JSON.stringify(value))
  } catch {
    // storage unavailable (private mode / quota): the theme is simply not cached
  }
}

export function readCachedSchoolTheme(): CachedTheme | null {
  try {
    const raw = localStorage.getItem(SCHOOL_THEME_CACHE_KEY)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as Partial<CachedTheme>
    if (typeof parsed.slug === 'string' && typeof parsed.color === 'string') {
      return { slug: parsed.slug, color: parsed.color, foreground: typeof parsed.foreground === 'string' ? parsed.foreground : null }
    }
  } catch {
    // corrupt value: ignore it
  }
  return null
}

export function clearSchoolThemeCache(): void {
  try {
    localStorage.removeItem(SCHOOL_THEME_CACHE_KEY)
  } catch {
    // ignore
  }
}

/** Forgets the cached theme and returns to the default colours (logout, school switch). */
export function resetSchoolTheme(root: HTMLElement = document.documentElement): void {
  clearSchoolThemeCache()
  clearSchoolTheme(root)
}

/**
 * First paint: applies the cached theme, but only when it was saved for the school this page
 * is for (`currentSlug`, from getCurrentOrgSlug()). Call before React renders. Returns true when something was applied.
 */
export function applyCachedSchoolTheme(currentSlug: string | undefined, root: HTMLElement = document.documentElement): boolean {
  const cached = readCachedSchoolTheme()
  const slug = currentSlug
  if (!cached || !slug || cached.slug !== slug) {
    return false
  }
  return applySchoolTheme(cached.color, cached.foreground, root) !== null
}

// --- React ----------------------------------------------------------------------------------

/**
 * Keeps the page in the current school's theme: applies it from the branding query (public, so
 * the login page is themed before sign-in) and again whenever that query changes (after the
 * admin saves a new colour, the branding is refreshed).
 */
export function useSchoolTheme(): void {
  const { organization, themeColor, themeForeground, isLoading } = useBranding()
  const slug = organization?.slug ?? null

  useEffect(() => {
    if (isLoading) {
      return
    }
    if (!slug) {
      // No school resolved (platform pages, or branding unavailable): default colours.
      clearSchoolTheme()
      return
    }
    const applied = applySchoolTheme(themeColor, themeForeground)
    cacheSchoolTheme(slug, applied?.light.color ?? null, applied?.light.foreground ?? null)
  }, [isLoading, slug, themeColor, themeForeground])
}
