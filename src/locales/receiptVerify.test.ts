import { describe, it, expect } from 'vitest'
import en from './en/receiptVerify.json'
import hi from './hi/receiptVerify.json'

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

describe('receiptVerify locale', () => {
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
})
