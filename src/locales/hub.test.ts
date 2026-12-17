import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import en from './en/hub.json'
import hi from './hi/hub.json'

interface Tree {
  [k: string]: string | Tree
}
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k
    return typeof v === 'string' ? { ...acc, [key]: v } : { ...acc, ...flatten(v, key) }
  }, {})
}
const placeholders = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort().join(',')

describe('hub locale', () => {
  const e = flatten(en as Tree)
  const h = flatten(hi as Tree)

  it('has the same keys in English and Hindi', () => {
    expect(Object.keys(h).sort()).toEqual(Object.keys(e).sort())
  })

  it('has no empty strings and the same {{placeholders}} in both languages', () => {
    for (const [key, value] of Object.entries(e)) {
      expect(value.trim().length, key).toBeGreaterThan(0)
      expect(h[key]?.trim().length, `hi ${key}`).toBeGreaterThan(0)
      expect(placeholders(h[key] ?? ''), key).toBe(placeholders(value))
    }
  })

  it('writes Hindi in Devanagari', () => {
    for (const key of ['title', 'ack.confirm', 'prefs.title', 'calls.title']) {
      expect(h[key], key).toMatch(/[ऀ-ॿ]/)
    }
  })

  it('every fixed key used by the hub components exists (plural keys count by their base name)', () => {
    const dir = path.resolve(__dirname, '../components/hub')
    const files = fs.readdirSync(dir).filter((f) => /\.(tsx|ts)$/.test(f) && !f.includes('.test.') && !f.includes('TestData'))
    files.push('../../lib/hubPolicyText.ts')
    const known = new Set(Object.keys(e).map((k) => k.replace(/_(one|other)$/, '')))
    const missing: string[] = []
    for (const f of files) {
      const src = fs.readFileSync(path.join(dir, f), 'utf8')
      for (const m of src.matchAll(/\bt\(\s*'([\w.]+)'/g)) {
        const key = m[1]
        if (!known.has(key)) {missing.push(`${f}: ${key}`)}
      }
    }
    expect(missing).toEqual([])
  })

  it('has a Hindi and English preview for every event type the screen knows', async () => {
    const { HUB_EVENT_TYPES } = await import('../lib/hubEvents')
    for (const type of HUB_EVENT_TYPES) {
      expect(e[`preview.${type}`], type).toBeTruthy()
      expect(h[`eventName.${type}`], type).toBeTruthy()
    }
  })
})
