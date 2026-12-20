import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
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
    // The only outside address is the WhatsApp chat link: a plain link the visitor clicks, nothing is loaded from it.
    expect(html).not.toMatch(/(src|href)="https?:\/\/(?!kaksha\.curiositydesk\.com|wa\.me\/919424144355)/)
    expect(html).not.toMatch(/<(img|script|link|iframe)[^>]*(src|href)="https?:\/\/(?!kaksha\.curiositydesk\.com)/)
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

  it('shows pricing as free for a limited time with a phone and WhatsApp contact', () => {
    const pricing = /<section id="pricing"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    expect(pricing).toContain('Free for a limited time')
    expect(pricing).toContain('₹0')
    expect(pricing).not.toContain('<table')
    expect(pricing).toContain('href="tel:+919424144355"')
    expect(pricing).toContain('href="https://wa.me/919424144355')
    expect(pricing).toContain('94241 44355')
    expect(html).toContain('id="pricing"')
    // the structured data tells search engines the same thing
    const data = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}')
    const app = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'SoftwareApplication')
    expect(app.offers.price).toBe('0')
    const org = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'Organization')
    expect(org.contactPoint.telephone).toBe('+91-9424144355')
    const cost = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage').mainEntity
      .find((q: { name: string }) => q.name === 'How much does Kaksha cost?')
    expect(cost.acceptedAnswer.text).toContain('free for a limited time')
    expect(html).not.toContain('30 days')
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

  it('tells a 14-chapter journey in order, with phases, modules and a connection line', () => {
    const flow = /<ol class="flow[^"]*">([\s\S]*?)<\/ol>\s*<\/div>\s*<\/section>/.exec(html)?.[1] ?? ''
    const titles = [...flow.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1])
    expect(titles).toEqual([
      'The school is set up',
      'A student joins',
      'Class and teachers',
      'Identity',
      'Fees',
      'The timetable',
      'Every day',
      'Getting to school',
      'Exams',
      'Report cards',
      'Parents stay informed',
      'Paperwork',
      'Behind the scenes',
      'The big view',
    ])
    expect([...flow.matchAll(/<b>(\d+)<\/b>/g)].map((m) => m[1]).join(',')).toBe('1,2,3,4,5,6,7,8,9,10,11,12,13,14')
    expect(flow.match(/class="how"/g)).toHaveLength(14)
    expect(flow.match(/class="mods"/g)).toHaveLength(14)
    expect(flow).toContain('Set up and enrol')
    expect(flow).toContain('Run the school year')
    expect(flow).toContain('Results, reach and records')
  })

  it('does not claim things Kaksha does not do yet', () => {
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
    expect(text).not.toMatch(/automatically (?:message|notif)|attendance (?:alerts?|messages?) (?:are )?sent/i)
  })

  it('animates on scroll only where supported and never for reduced motion', () => {
    expect(html).toMatch(/@supports \(animation-timeline: view\(\)\)/)
    expect(html).toMatch(/prefers-reduced-motion:no-preference/)
    expect(html).toContain('class="phase a"')
    expect(html).toContain('class="phase b"')
    expect(html).toContain('class="phase c"')
  })

  it('offers the live demo for all four roles without sign-up', () => {
    const roles = ['principal', 'teacher', 'parent', 'student']
    for (const r of roles) {expect(html).toContain(`href="/demo?role=${r}"`)}
    const hero = /<section class="hero"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    expect(hero).toMatch(/href="\/demo\?role=principal">Try the live demo</)
    expect(hero).toMatch(/href="\/demo\?role=parent">See the parent view</)
    expect(hero).toMatch(/No sign-up needed/)
    const tryAs = /<p class="tryas"[\s\S]*?<\/p>/.exec(html)?.[0] ?? ''
    expect([...tryAs.matchAll(/href="\/demo\?role=([a-z]+)"/g)].map((m) => m[1]).sort()).toEqual([...roles].sort())
    const cards = html.split('<article class="role ').slice(1).map((v) => v.split('</article>')[0])
    expect(cards.map((c) => /href="\/demo\?role=([a-z]+)"/.exec(c)?.[1]).sort()).toEqual([...roles].sort())
    expect(html).toContain('href="/signup">Create your school')
  })

  it('keeps the demo visible: in the header on every screen size, and in its own section under the hero', () => {
    const header = /<header class="top"[\s\S]*?<\/header>/.exec(html)?.[0] ?? ''
    expect(header).toContain('href="#demo">Live demo<')
    expect(header).toMatch(/class="btn btn-demo btn-sm" href="\/demo\?role=principal">Try the demo</)
    // the small-screen rule hides only "Get started" and the menu, never the demo button
    expect(header).toMatch(/class="btn btn-primary btn-sm hide-sm" href="\/signup"/)
    expect(html).not.toMatch(/\.btn-demo\{[^}]*display:none/)
    const section = /<section id="demo"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    expect([...section.matchAll(/href="\/demo\?role=([a-z]+)"/g)].map((m) => m[1]).sort()).toEqual(['parent', 'principal', 'student', 'teacher'])
    expect(section).toMatch(/No sign-up needed/)
    expect(html.indexOf('id="demo"')).toBeLessThan(html.indexOf('id="features"'))
  })

  it('does not promise email or SMS to parents that the product only records, and names the company', () => {
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '')
    expect(text).not.toMatch(/SMS and email/i)
    expect(html).toContain('Curiosity Desk')
  })

  it('has a free pilot section before pricing with four steps and a mailto request', () => {
    const at = html.indexOf('id="pilot"')
    expect(at).toBeGreaterThan(0)
    expect(at).toBeLessThan(html.indexOf('id="pricing"'))
    const pilot = /<section id="pilot"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    expect(pilot).toContain('Free pilot for your school')
    expect(pilot).toContain('Free for one term')
    expect(pilot).toMatch(/₹10 per active student plus GST \(capped at ₹50\)/)
    for (const n of ['Fees paid on time', 'Office hours saved on attendance and fee follow-up', 'Parents signed in']) {expect(pilot).toContain(n)}
    const steps = /<ol class="steps pilotsteps">([\s\S]*?)<\/ol>/.exec(pilot)?.[1] ?? ''
    expect([...steps.matchAll(/<li><h3>([^<]+)<\/h3>/g)].map((m) => m[1])).toEqual([
      'Week 0: measure',
      'Week 1: import and training',
      'Weeks 2 to 8: daily use',
      'Week 9: review and decide',
    ])
    const mails = [...pilot.matchAll(/href="(mailto:[^"]+)"/g)].map((m) => m[1])
    expect(mails.length).toBeGreaterThan(0)
    for (const m of mails) {
      expect(m).toMatch(/^mailto:pilot@kaksha\.curiositydesk\.com\?subject=/)
      const body = decodeURIComponent(/body=(.*)$/.exec(m.replace(/&amp;/g, '&'))?.[1] ?? '')
      for (const k of ['School name', 'Number of students', 'City', 'Phone']) {expect(body).toContain(k)}
    }
    expect(pilot).toContain('Request a pilot')
  })

  it('has FAQ structured data that matches the visible questions exactly', () => {
    const data = JSON.parse(attr(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/))
    const faq = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage')
    const ld: string[] = faq.mainEntity.map((q: { name: string }) => q.name)
    const visible = [...html.matchAll(/<details><summary>([^<]+)<\/summary>/g)].map((m) => m[1].replace(/&#39;/g, "'"))
    expect(visible.length).toBe(ld.length)
    expect(visible).toEqual(ld)
    for (const q of ['How long does setup take?', 'Can we import our existing student list?', 'Is our data safe?', 'What if we want to stop?']) {
      expect(ld).toContain(q)
    }
    for (const q of faq.mainEntity) {expect(q.acceptedAnswer.text.length).toBeGreaterThan(20)}
  })

  it('makes no testimonial, customer-logo or statistic claims', () => {
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
    expect(text).not.toMatch(/trusted by|customers include|\d+\s?% of schools|testimonial|award-winning/i)
    expect(html).not.toMatch(/trusted by|customers include|% of schools/i)
  })
})

// ------------------------------------------------------------------ the product pages (/software/**), built by scripts/build-seo-pages.mjs
const SITE = 'https://kaksha.curiositydesk.com'
const softwareDir = resolve(root, 'software')
const pageFiles = [resolve(softwareDir, 'index.html'), ...readdirSync(softwareDir).map((d) => resolve(softwareDir, d)).filter((p) => statSync(p).isDirectory()).map((d) => resolve(d, 'index.html'))]
const urlOf = (file: string) => `${SITE}/software/${file.replace(softwareDir, '').replace(/index\.html$/, '').replace(/^\/|\/$/g, '')}${file === resolve(softwareDir, 'index.html') ? '' : '/'}`
const words = (h: string) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter((w) => /\w/.test(w)).length

describe('product pages', () => {
  it('there is a hub and at least six pages', () => {
    expect(pageFiles.length).toBeGreaterThanOrEqual(7)
    pageFiles.forEach((f) => expect(existsSync(f), f).toBe(true))
  })

  for (const file of pageFiles) {
    const page = readFileSync(file, 'utf8')
    const label = urlOf(file)
    const pick = (re: RegExp) => re.exec(page)?.[1] ?? ''

    describe(label, () => {
      it('has its own title and description of a good length', () => {
        const title = pick(/<title>([^<]+)<\/title>/).replace(/&amp;/g, '&')
        const description = pick(/<meta name="description" content="([^"]+)"/)
        expect(title.length).toBeGreaterThan(30)
        expect(title.length).toBeLessThanOrEqual(65)
        expect(description.length).toBeGreaterThanOrEqual(110)
        expect(description.length).toBeLessThanOrEqual(160)
        expect(html).not.toContain(title)                     // not a copy of the landing page title
      })

      it('has one h1, a canonical link to itself, and is indexable', () => {
        expect(page.match(/<h1[\s>]/g)).toHaveLength(1)
        expect(pick(/<link rel="canonical" href="([^"]+)"/)).toBe(label)
        expect(page).toMatch(/<meta name="robots" content="index, follow/)
        expect(page).toMatch(/<html lang="en">/)
      })

      it('has real content and a visible FAQ that matches its structured data', () => {
        expect(words(page)).toBeGreaterThanOrEqual(label.endsWith('/software/') ? 150 : 380)
        const ld = JSON.parse(pick(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/))
        const faq = ld['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage')
        expect(faq.mainEntity.length).toBe((page.match(/<details>/g) ?? []).length)
        expect(faq.mainEntity.length).toBeGreaterThanOrEqual(3)
        expect(ld['@graph'].map((n: { '@type': string }) => n['@type'])).toContain('BreadcrumbList')
      })

      it('needs no JavaScript and loads nothing from other sites', () => {
        expect(page).not.toMatch(/<script(?![^>]*ld\+json)[^>]*>/)
        expect(page).not.toMatch(/<(img|script|link|iframe)[^>]*(src|href)="https?:\/\/(?!kaksha\.curiositydesk\.com)/)
        expect(page).toContain('<link rel="stylesheet" href="/seo.css">')
      })

      it('only links to pages that exist', () => {
        for (const m of page.matchAll(/href="(\/software\/[^"#]*)"/g)) {
          const target = resolve(root, m[1].replace(/^\//, ''), 'index.html')
          expect(existsSync(target), `${m[1]} from ${label}`).toBe(true)
        }
      })
    })
  }

  it('the sitemap lists every page, and the landing page links to each one so crawlers find them', () => {
    const sitemap = readFileSync(resolve(root, 'sitemap.xml'), 'utf8')
    for (const file of pageFiles) {
      expect(sitemap).toContain(`<loc>${urlOf(file)}</loc>`)
      const path = urlOf(file).replace(SITE, '')
      expect(html, path).toContain(`href="${path}"`)
    }
    expect(existsSync(resolve(root, 'seo.css'))).toBe(true)
  })

  it('www goes to the one main address, and the product pages are not swallowed by the app fallback', () => {
    const htaccess = readFileSync(resolve(root, '.htaccess'), 'utf8')
    expect(htaccess).toMatch(/\^www\\\.kaksha\\\.curiositydesk\\\.com\$[\s\S]*?https:\/\/kaksha\.curiositydesk\.com%\{REQUEST_URI\} \[R=301,L\]/)
    // real folders are served as they are: the single-page-app rule only handles what is not a file or a folder
    expect(htaccess).toMatch(/RewriteCond %\{REQUEST_FILENAME\} !-d\s+RewriteRule \^ index\.html \[L\]/)
  })

  it('robots.txt does not block them', () => {
    expect(readFileSync(resolve(root, 'robots.txt'), 'utf8')).not.toMatch(/Disallow: \/software/)
  })
})

describe('Hindi landing page (/hi/)', () => {
  const hi = readFileSync(resolve(root, 'hi', 'index.html'), 'utf8')
  const hiAttr = (re: RegExp) => re.exec(hi)?.[1] ?? ''
  const reviewed = !/<meta name="robots" content="noindex/.test(hi)

  it('is generated from the English page: it fails when a sentence is added or changed there without a Hindi pair', () => {
    expect(() => execFileSync('node', [resolve(__dirname, '..', 'scripts', 'build-landing-hi.mjs'), '--check'], { stdio: 'pipe' })).not.toThrow()
  })

  it('is marked Hindi, with its own title, description, canonical and one h1', () => {
    expect(hi).toContain('<html lang="hi">')
    expect(hiAttr(/<link rel="canonical" href="([^"]+)"/)).toBe('https://kaksha.curiositydesk.com/hi/')
    expect(hiAttr(/<title>([^<]+)<\/title>/)).toMatch(/[ऀ-ॿ]/)
    expect(hiAttr(/<meta name="description" content="([^"]+)"/)).toMatch(/[ऀ-ॿ]/)
    expect(hi.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(hi).toContain('og:locale" content="hi_IN"')
  })

  it('stays out of search results until a Hindi reader has checked it; hreflang pairs appear only then', () => {
    if (reviewed) {
      expect(hi).toContain('hreflang="en" href="https://kaksha.curiositydesk.com/"')
      expect(hi).toContain('hreflang="hi" href="https://kaksha.curiositydesk.com/hi/"')
    } else {
      expect(hi).toContain('content="noindex, follow"')
      expect(hi).not.toContain('rel="alternate" hreflang')
    }
  })

  it('has no scripts, no outside resources and no English sentences left over', () => {
    expect(hi.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')).not.toMatch(/<script/i)
    expect(hi).not.toMatch(/(?:src|href)="https?:\/\/(?!kaksha\.curiositydesk\.com|api\.kaksha\.curiositydesk\.com|wa\.me)/)
    const text = hi.slice(hi.indexOf('<body')).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '')
    // Brand and technical names stay as they are in Hindi; any other Latin word is a sentence nobody translated.
    const keep = /\b(Kaksha|KAKSHA|WhatsApp|Curiosity|Desk|Excel|UDISE|English|GST|PDF|CSV|SMS|HR|QR|RTE|ERP)\b/g
    const english = [...text.matchAll(/>([^<>]+)</g)].map((m) => m[1].replace(keep, '').trim()).filter((t) => /\b[A-Za-z]{3,}\b/.test(t))
    expect(english).toEqual([])
  })

  it('keeps the demo, the call form and the language switch working in Hindi', () => {
    for (const r of ['principal', 'teacher', 'parent', 'student']) { expect(hi).toContain(`href="/demo?role=${r}"`) }
    expect(/<header class="top"[\s\S]*?<\/header>/.exec(hi)?.[0]).toMatch(/btn btn-demo btn-sm" href="\/demo\?role=principal"/)
    expect(hi).toMatch(/<form id="call-form"[^>]*>\s*<input type="hidden" name="return" value="\/hi\/">/)
    expect(hi).toContain('href="/" hreflang="en" lang="en">English</a>')
    expect(html).toContain('href="/hi/" hreflang="hi" lang="hi">हिन्दी</a>')
  })

  it('has FAQ structured data that equals the visible Hindi questions and answers', () => {
    const data = JSON.parse(hiAttr(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/))
    const faq = data['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage')
    const visible = [...hi.matchAll(/<details><summary>([^<]+)<\/summary><p>([^<]+)<\/p>/g)].map((m) => [m[1].replace(/&#39;/g, "'"), m[2].replace(/&#39;/g, "'")])
    expect(faq.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => [q.name, q.acceptedAnswer.text])).toEqual(visible)
    expect(data['@graph'].find((n: { '@type': string }) => n['@type'] === 'WebSite').inLanguage).toBe('hi')
  })
})
