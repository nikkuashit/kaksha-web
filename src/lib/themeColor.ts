/**
 * Colour maths for the school theme colour (WCAG 2.x relative luminance and contrast).
 *
 * The rules in `themeColorProblem` mirror the API (kaksha-api validates the same way, so the
 * client can show the message before sending): the colour must be #RRGGBB, its luminance must
 * be between 0.01 and 0.85, and the better of white / near-black text on it must reach a
 * contrast of at least 3:1.
 */

export type Rgb = [number, number, number]

/** The two text colours the server hands out as `theme_foreground`. */
export const LIGHT_FOREGROUND = '#ffffff'
export const DARK_FOREGROUND = '#0f172a'

export const MAX_THEME_LUMINANCE = 0.85
export const MIN_THEME_LUMINANCE = 0.01
export const MIN_THEME_CONTRAST = 3.0

export type ThemeColorProblem = 'invalid' | 'tooLight' | 'tooDark' | 'lowContrast'

const HEX6 = /^#[0-9a-f]{6}$/i

export function isHexColor(value: string): boolean {
  return HEX6.test(value)
}

/**
 * Normalises what an admin typed to lowercase '#rrggbb'. A missing leading '#' is added.
 * Returns null when it is not a six digit hex colour.
 */
export function normalizeHex(value: string): string | null {
  const trimmed = value.trim()
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  return HEX6.test(withHash) ? withHash.toLowerCase() : null
}

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16)) as Rgb
}

export function rgbToHex([r, g, b]: Rgb): string {
  const part = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, 1 (identical) to 21 (black on white). Order does not matter. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** White or near-black, whichever reads better on `background`. */
export function bestForeground(background: string): string {
  return contrastRatio(background, LIGHT_FOREGROUND) >= contrastRatio(background, DARK_FOREGROUND)
    ? LIGHT_FOREGROUND
    : DARK_FOREGROUND
}

function mix(hex: string, target: Rgb, amount: number): string {
  const t = Math.min(1, Math.max(0, amount))
  const [r, g, b] = hexToRgb(hex)
  return rgbToHex([r + (target[0] - r) * t, g + (target[1] - g) * t, b + (target[2] - b) * t])
}

/** Mixes the colour towards white by `amount` (0 = unchanged, 1 = white). */
export function tint(hex: string, amount: number): string {
  return mix(hex, [255, 255, 255], amount)
}

/** Mixes the colour towards black by `amount` (0 = unchanged, 1 = black). */
export function shade(hex: string, amount: number): string {
  return mix(hex, [0, 0, 0], amount)
}

/** Why a colour cannot be used as the school theme, or null when it is fine. */
export function themeColorProblem(hex: string): ThemeColorProblem | null {
  if (!isHexColor(hex)) {
    return 'invalid'
  }
  const luminance = relativeLuminance(hex)
  if (luminance > MAX_THEME_LUMINANCE) {
    return 'tooLight'
  }
  if (luminance < MIN_THEME_LUMINANCE) {
    return 'tooDark'
  }
  if (contrastRatio(hex, bestForeground(hex)) < MIN_THEME_CONTRAST) {
    return 'lowContrast'
  }
  return null
}

export function isUsableThemeColor(hex: string): boolean {
  return themeColorProblem(hex) === null
}

/** Twelve ready-made choices, each readable with its own text colour. `name` is an i18n key suffix. */
export const THEME_PRESETS: readonly { id: string; hex: string }[] = [
  { id: 'navy', hex: '#1e3a8a' },
  { id: 'blue', hex: '#1d4ed8' },
  { id: 'sky', hex: '#0369a1' },
  { id: 'teal', hex: '#0f766e' },
  { id: 'green', hex: '#15803d' },
  { id: 'olive', hex: '#4d7c0f' },
  { id: 'amber', hex: '#b45309' },
  { id: 'orange', hex: '#c2410c' },
  { id: 'red', hex: '#b91c1c' },
  { id: 'maroon', hex: '#7f1d1d' },
  { id: 'purple', hex: '#6d28d9' },
  { id: 'slate', hex: '#334155' },
]
