import { describe, it, expect } from 'vitest'
import en from '../locales/en/studentLeave.json'
import hi from '../locales/hi/studentLeave.json'
import enNav from '../locales/en/nav.json'
import hiNav from '../locales/hi/nav.json'
import i18n from './i18n'

const flat = (o: Record<string, unknown>, prefix = ''): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    if (typeof v === 'object' && v !== null) {Object.assign(acc, flat(v as Record<string, unknown>, `${prefix}${k}.`))}
    else {acc[`${prefix}${k}`] = String(v)}
    return acc
  }, {})

describe('studentLeave i18n namespace', () => {
  it('is registered with the same keys in English and Hindi', () => {
    expect(i18n.hasResourceBundle('en', 'studentLeave')).toBe(true)
    expect(i18n.hasResourceBundle('hi', 'studentLeave')).toBe(true)
    expect(Object.keys(flat(hi)).sort()).toEqual(Object.keys(flat(en)).sort())
  })

  it('has no empty strings and keeps every placeholder in Hindi', () => {
    const e = flat(en)
    const h = flat(hi)
    const names = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort()
    for (const [k, v] of Object.entries(e)) {
      expect(v.trim(), k).not.toBe('')
      expect(h[k].trim(), k).not.toBe('')
      expect(names(h[k]), k).toEqual(names(v))
    }
  })

  it('has the nav labels in both languages', () => {
    for (const nav of [enNav, hiNav]) {
      expect(nav.parent.leave).toBeTruthy()
      expect(nav.staff.studentLeave).toBeTruthy()
      expect((nav.adminNav.item as Record<string, string>)['student-leave']).toBeTruthy()
    }
  })
})
