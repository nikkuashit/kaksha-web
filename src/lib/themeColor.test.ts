import { describe, it, expect } from 'vitest'
import {
  THEME_PRESETS,
  bestForeground,
  contrastRatio,
  hexToRgb,
  isUsableThemeColor,
  normalizeHex,
  relativeLuminance,
  rgbToHex,
  shade,
  themeColorProblem,
  tint,
} from './themeColor'

describe('hexToRgb / rgbToHex', () => {
  it('parses upper and lower case', () => {
    expect(hexToRgb('#1D4ED8')).toEqual([29, 78, 216])
    expect(hexToRgb('#1d4ed8')).toEqual([29, 78, 216])
  })
  it('round-trips and clamps', () => {
    expect(rgbToHex(hexToRgb('#0f172a'))).toBe('#0f172a')
    expect(rgbToHex([300, -5, 127.6])).toBe('#ff0080')
  })
})

describe('normalizeHex', () => {
  it('lower-cases, trims and adds a missing #', () => {
    expect(normalizeHex(' 1D4ED8 ')).toBe('#1d4ed8')
    expect(normalizeHex('#ABCDEF')).toBe('#abcdef')
  })
  it('rejects anything that is not six hex digits', () => {
    expect(normalizeHex('#abc')).toBeNull()
    expect(normalizeHex('#12345g')).toBeNull()
    expect(normalizeHex('')).toBeNull()
    expect(normalizeHex('#1234567')).toBeNull()
  })
})

describe('WCAG numbers', () => {
  it('luminance of black and white', () => {
    expect(relativeLuminance('#000000')).toBe(0)
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 6)
  })
  it('black on white is 21 in either order', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 6)
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 6)
  })
  it('same colour is 1', () => {
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 6)
  })
  it('#777777 on white is about 4.48 (just below AA)', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
  })
  it('#767676 on white is about 4.54 (the lightest grey that passes AA)', () => {
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2)
  })
})

describe('bestForeground', () => {
  it('white on dark colours, near-black on light colours', () => {
    expect(bestForeground('#1e3a8a')).toBe('#ffffff')
    expect(bestForeground('#facc15')).toBe('#0f172a')
    expect(bestForeground('#ffffff')).toBe('#0f172a')
    expect(bestForeground('#000000')).toBe('#ffffff')
  })
})

describe('tint and shade', () => {
  it('0 leaves the colour, 1 reaches white / black', () => {
    expect(tint('#1d4ed8', 0)).toBe('#1d4ed8')
    expect(tint('#1d4ed8', 1)).toBe('#ffffff')
    expect(shade('#1d4ed8', 0)).toBe('#1d4ed8')
    expect(shade('#1d4ed8', 1)).toBe('#000000')
  })
  it('tint mixes towards white', () => {
    expect(tint('#000000', 0.5)).toBe('#808080')
    expect(relativeLuminance(tint('#1d4ed8', 0.3))).toBeGreaterThan(relativeLuminance('#1d4ed8'))
  })
  it('shade mixes towards black', () => {
    expect(shade('#ffffff', 0.5)).toBe('#808080')
    expect(relativeLuminance(shade('#1d4ed8', 0.3))).toBeLessThan(relativeLuminance('#1d4ed8'))
  })
  it('clamps the amount', () => {
    expect(tint('#102030', 5)).toBe('#ffffff')
    expect(shade('#102030', -1)).toBe('#102030')
  })
})

describe('themeColorProblem / isUsableThemeColor', () => {
  it('accepts normal colours', () => {
    expect(themeColorProblem('#1d4ed8')).toBeNull()
    expect(isUsableThemeColor('#1E3A8A')).toBe(true)
    expect(isUsableThemeColor('#facc15')).toBe(true)
  })
  it('flags malformed values', () => {
    for (const bad of ['', '1d4ed8', '#abc', '#gggggg', 'red']) {
      expect(themeColorProblem(bad), bad).toBe('invalid')
    }
  })
  it('flags colours that are too light (luminance above 0.85)', () => {
    expect(themeColorProblem('#ffffff')).toBe('tooLight')
    expect(themeColorProblem('#fafafa')).toBe('tooLight')
    expect(relativeLuminance('#fafafa')).toBeGreaterThan(0.85)
  })
  it('flags colours that are too dark (luminance below 0.01)', () => {
    expect(themeColorProblem('#000000')).toBe('tooDark')
    expect(themeColorProblem('#050505')).toBe('tooDark')
  })
  it('accepts colours just inside the limits', () => {
    expect(themeColorProblem('#ececec')).toBeNull() // luminance about 0.84
    expect(themeColorProblem('#efefef')).toBe('tooLight') // luminance about 0.86
    expect(themeColorProblem('#1a1a1a')).toBeNull() // luminance about 0.0103
  })
  it('every preset is usable with enough contrast', () => {
    expect(THEME_PRESETS.length).toBeGreaterThanOrEqual(10)
    expect(THEME_PRESETS.length).toBeLessThanOrEqual(12)
    for (const p of THEME_PRESETS) {
      expect(themeColorProblem(p.hex), p.id).toBeNull()
      expect(contrastRatio(p.hex, bestForeground(p.hex)), p.id).toBeGreaterThanOrEqual(3)
    }
    expect(new Set(THEME_PRESETS.map((p) => p.hex)).size).toBe(THEME_PRESETS.length)
  })
})
