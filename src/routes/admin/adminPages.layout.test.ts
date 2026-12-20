/**
 * Keeps the school dashboard consistent: AdminLayout supplies the page container (width, centring, spacing)
 * and the page title style, so a page must not add its own. Wide data screens use <AdminLayout width="wide">
 * and forms use width="narrow".
 */
import { describe, it, expect } from 'vitest'

const sources = import.meta.glob('./**/*.tsx', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>
const pages = Object.entries(sources).filter(([path]) => !path.includes('.test.'))

/** Files that legitimately differ (loading or guard states have their own small wrappers). */
const EXCEPTIONS: string[] = []

describe('admin pages use the shared container', () => {
  it('finds the admin pages', () => {
    expect(pages.length).toBeGreaterThan(50)
  })

  it('no page sets its own centred width cap (max-w-3xl to 7xl with mx-auto)', () => {
    const offenders = pages
      .filter(([path]) => !EXCEPTIONS.includes(path))
      .filter(([, text]) => /max-w-[3-7]xl[^"'`]*\bmx-auto|\bmx-auto[^"'`]*max-w-[3-7]xl/.test(text))
      .map(([path]) => path)
    expect(offenders, 'use <AdminLayout width="narrow"|"wide"> instead of a wrapper with max-w and mx-auto').toEqual([])
  })

  it('page titles use the standard heading style', () => {
    const offenders = pages
      .filter(([, text]) => /<h1 className="text-3xl/.test(text) || /<h1 className="text-2xl font/.test(text))
      .map(([path]) => path)
    expect(offenders, 'use "text-2xl sm:text-3xl font-bold text-foreground" or <AdminLayout title=...>').toEqual([])
  })

  it('wide and narrow are the only width options used', () => {
    const bad = pages.filter(([, text]) => /<AdminLayout[^>]*\swidth="(?!wide"|narrow"|default")/.test(text)).map(([p]) => p)
    expect(bad).toEqual([])
  })
})
