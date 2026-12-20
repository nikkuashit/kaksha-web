import { describe, it, expect } from 'vitest'
import { LANGUAGES, languageDir } from '../lib/languages'

const files = import.meta.glob<Record<string, unknown>>('./*/*.json', { eager: true, import: 'default' })

function flatten(o: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'object' && v !== null) { Object.assign(out, flatten(v as Record<string, unknown>, `${prefix}${k}.`)) }
    else { out[`${prefix}${k}`] = String(v) }
  }
  return out
}

const byLang: Record<string, Record<string, Record<string, string>>> = {}
for (const [path, json] of Object.entries(files)) {
  const [, lang, file] = path.split('/')
  const ns = (file ?? '').replace('.json', '')
  ;(byLang[lang ?? ''] ??= {})[ns] = flatten(json)
}

/** At least half of the common strings must contain the language's own script. */
const MIN_SHARE = 0.5
const placeholders = (s: string) => (s.match(/\{\{\s*\w+\s*\}\}/g) ?? []).map((m) => m.replace(/\s/g, '')).sort()
const SCRIPT_RE: Record<string, RegExp> = { Deva: /[ऀ-ॿ]/, Arab: /[؀-ۿ]/ }

describe('locale parity (every registered language vs English)', () => {
  const en = byLang.en ?? {}
  for (const lang of LANGUAGES.filter((l) => l.code !== 'en')) {
    it(`${lang.code}: same namespaces, keys and placeholders as English`, () => {
      const other = byLang[lang.code] ?? {}
      expect(Object.keys(other).sort()).toEqual(Object.keys(en).sort())
      for (const ns of Object.keys(en)) {
        expect(Object.keys(other[ns] ?? {}).sort(), `${lang.code}/${ns} keys`).toEqual(Object.keys(en[ns] ?? {}).sort())
        for (const [key, value] of Object.entries(en[ns] ?? {})) {
          expect(placeholders(other[ns]?.[key] ?? ''), `${lang.code}/${ns}:${key} placeholders`).toEqual(placeholders(value))
        }
      }
    })
    const re = SCRIPT_RE[lang.script]
    if (re) {
      it(`${lang.code}: translations use the ${lang.script} script`, () => {
        const sample = Object.values(byLang[lang.code]?.common ?? {})
        expect(sample.filter((v) => re.test(v)).length / Math.max(sample.length, 1)).toBeGreaterThan(MIN_SHARE)
      })
    }
  }
  it('registry knows each language direction', () => {
    expect(languageDir('hi-IN')).toBe('ltr')
    expect(languageDir('xx')).toBe('ltr')
  })
})
