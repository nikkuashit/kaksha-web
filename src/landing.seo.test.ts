import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..', 'public')
const html = readFileSync(resolve(root, 'landing.html'), 'utf8')
const attr = (re: RegExp) => re.exec(html)?.[1] ?? ''

describe('landing page SEO basics', () => {
  it('has a title and description of a good length', () => {
    const title = attr(/<title>([^<]+)<\/title>/).replace(/&amp;/g, '&')
    const description = attr(/<meta name="description" content="([^"]+)"/)
    expect(title.length).toBeGreaterThan(30)
    expect(title.length).toBeLessThanOrEqual(65)
    expect(description.length).toBeGreaterThan(110)
    expect(description.length).toBeLessThanOrEqual(160)
  })

  it('has exactly one h1, a canonical link and is indexable', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(attr(/<link rel="canonical" href="([^"]+)"/)).toBe('https://kaksha.curiositydesk.com/')
    expect(html).toMatch(/<meta name="robots" content="index, follow/)
    expect(html).toMatch(/<html lang="en">/)
  })

  it('has social sharing tags that point to an image that exists', () => {
    expect(html).toMatch(/property="og:title"/)
    expect(html).toMatch(/name="twitter:card" content="summary_large_image"/)
    const image = attr(/property="og:image" content="https:\/\/kaksha\.curiositydesk\.com\/([^"]+)"/)
    expect(() => readFileSync(resolve(root, image))).not.toThrow()
  })

  it('has valid structured data including an FAQ', () => {
    const raw = attr(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
    const data = JSON.parse(raw)
    const types = data['@graph'].map((n: { '@type': string }) => n['@type'])
    expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage']))
  })

  it('needs no JavaScript and loads nothing from other sites', () => {
    expect(html).not.toMatch(/<script(?![^>]*ld\+json)[^>]*>/)
    expect(html).not.toMatch(/(src|href)="https?:\/\/(?!kaksha\.curiositydesk\.com)/)
  })

  it('ships robots.txt and a sitemap that list the landing page', () => {
    expect(readFileSync(resolve(root, 'robots.txt'), 'utf8')).toMatch(/Sitemap: https:\/\/kaksha\.curiositydesk\.com\/sitemap\.xml/)
    expect(readFileSync(resolve(root, 'sitemap.xml'), 'utf8')).toMatch(/<loc>https:\/\/kaksha\.curiositydesk\.com\/<\/loc>/)
  })

  it('every in-page link has a matching section', () => {
    const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((id) => id !== 'main')
    for (const id of new Set(anchors)) {expect(html).toContain(`id="${id}"`)}
    expect(html).toContain('id="main"')
  })

  it('uses icons, not emoji', () => {
    expect(html).not.toMatch(/(?![©®])\p{Extended_Pictographic}/u)
  })

  it('shows the same pricing as the sign-up page (Rs 10 per student, GST 18% capped at Rs 50)', () => {
    const expected = [50, 100, 300, 1000].map((n) => {
      const sub = n * 10
      return { n, sub, gst: Math.min(sub * 0.18, 50), total: sub + Math.min(sub * 0.18, 50) }
    })
    const fmt = (v: number) => `₹${  v.toLocaleString('en-IN')}`
    for (const e of expected) {
      expect(html).toContain(`<tr><td>${e.n.toLocaleString('en-IN')}</td><td>${fmt(e.sub)}</td><td>${fmt(e.gst)}</td><td>${fmt(e.total)}</td></tr>`)
    }
    expect(html).toContain('id="pricing"')
  })

  it('shows four role cards, each with a described photo that exists and six modules', () => {
    const cards = html.split('<article class="role ').slice(1).map((v) => v.split('</article>')[0])
    expect(cards).toHaveLength(4)
    for (const c of cards) {
      expect(c.match(/<li[ >]/g)).toHaveLength(6)
      const alt = /<img [^>]*alt="([^"]{30,})"/.exec(c)?.[1]
      expect(alt).toBeTruthy()
      expect(c).toMatch(/width="1200" height="805"/)
      for (const file of [...c.matchAll(/\/people\/([a-z-]+\d*\.webp)/g)].map((m) => m[1])) {
        expect(() => readFileSync(resolve(root, 'people', file))).not.toThrow()
      }
    }
  })

  it('keeps the photos small', () => {
    for (const f of ['parents', 'teachers', 'students', 'principal']) {
      expect(readFileSync(resolve(root, 'people', `${f}-1200.webp`)).length).toBeLessThan(150 * 1024)
    }
  })
})
