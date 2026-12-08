import { describe, it, expect } from 'vitest'
import en from '../locales/en/groups.json'
import hi from '../locales/hi/groups.json'
import i18n from './i18n'

const flatten = (o: Record<string, unknown>, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? flatten(v as Record<string, unknown>, `${prefix}${k}.`) : [`${prefix}${k}`],
  )

describe('groups i18n namespace', () => {
  it('is registered and has identical keys in English and Hindi', () => {
    expect(i18n.hasResourceBundle('en', 'groups')).toBe(true)
    expect(i18n.hasResourceBundle('hi', 'groups')).toBe(true)
    expect(flatten(hi).sort()).toEqual(flatten(en).sort())
  })

  it('has no empty strings and keeps every {{placeholder}} in the Hindi copy', () => {
    const enFlat = Object.fromEntries(flatten(en).map((k) => [k, k.split('.').reduce((a: any, p) => a[p], en) as string]))
    const hiFlat = Object.fromEntries(flatten(hi).map((k) => [k, k.split('.').reduce((a: any, p) => a[p], hi) as string]))
    for (const [k, v] of Object.entries(enFlat)) {
      expect(v.trim(), k).not.toBe('')
      expect(hiFlat[k].trim(), k).not.toBe('')
      const names = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort()
      expect(names(hiFlat[k]), k).toEqual(names(v))
    }
  })

  it('has the group_admin role label in nav', () => {
    expect(i18n.getResource('en', 'nav', 'roles.group_admin')).toBeTruthy()
    expect(i18n.getResource('hi', 'nav', 'roles.group_admin')).toBeTruthy()
  })
})
