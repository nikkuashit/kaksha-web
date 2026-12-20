// Builds public/hi/index.html (the Hindi landing page) from public/landing.html and scripts/landing-hi.json.
// The structure, styles and links come from the English page, so the two never drift apart. Every visible text
// must have a Hindi pair in landing-hi.json: if the English page gets a new sentence, this script fails and says which.
//
// HINDI_REVIEWED: keep false until a native Hindi reader has checked scripts/landing-hi.json. While false the Hindi
// page is usable (the language link works) but marked noindex and left out of hreflang and the sitemap.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const HINDI_REVIEWED = false
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SITE = 'https://kaksha.curiositydesk.com'
const en = fs.readFileSync(path.join(root, 'public/landing.html'), 'utf8')
const dict = JSON.parse(fs.readFileSync(path.join(root, 'scripts/landing-hi.json'), 'utf8'))
const text = new Map(dict.text)
const attrs = new Map(dict.attrs)
const missing = new Set()
const norm = (s) => s.replace(/\s+/g, ' ').trim()
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const unescapeHtml = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')

const bodyStart = en.indexOf('<body')
let head = en.slice(0, bodyStart)
let body = en.slice(bodyStart)

// ---- body text nodes (skip scripts, styles and svg)
const protectedParts = []
body = body.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, (m) => { protectedParts.push(m); return `\u0000${protectedParts.length - 1}\u0000` })
body = body.replace(/>([^<>]+)</g, (whole, raw) => {
  const key = norm(unescapeHtml(raw))
  if (!/[A-Za-z]{2,}/.test(key)) { return whole }
  const hi = text.get(key)
  if (hi === undefined) { missing.add(key); return whole }
  const lead = /^\s/.test(raw) ? ' ' : '', trail = /\s$/.test(raw) ? ' ' : ''
  return `>${lead}${escapeHtml(hi)}${trail}<`
})
body = body.replace(/\b(alt|aria-label|placeholder|title)="([^"]+)"/g, (whole, name, value) => {
  const key = unescapeHtml(value)
  if (!/[A-Za-z]{2,}/.test(key)) { return whole }
  const hi = attrs.get(key)
  if (hi === undefined) { missing.add(`[${name}] ${key}`); return whole }
  return `${name}="${hi.replace(/"/g, '&quot;')}"`
})
body = body.replace(/\u0000(\d+)\u0000/g, (_, i) => protectedParts[Number(i)])

// ---- body: links and language switch
body = body.replace('<a class="logo" href="/"', '<a class="logo" href="/hi/"')
body = body.replace(/(<form id="call-form"[^>]*>)/, '$1\n            <input type="hidden" name="return" value="/hi/">')
body = body.replace(/<a class="lang"[^>]*>[^<]*<\/a>/g, '<a class="lang" href="/" hreflang="en" lang="en">English</a>')

// ---- JSON-LD (inside the head and body): FAQ text must equal the visible Hindi, language marked
const visibleAnswer = new Map([...en.matchAll(/<details><summary>([^<]+)<\/summary><p>([^<]+)<\/p>/g)].map((m) => [norm(unescapeHtml(m[1])), norm(unescapeHtml(m[2]))]))
const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
head = head.replace(ld, (_, json) => {
  const data = JSON.parse(json)
  for (const node of data['@graph']) {
    if (node['@type'] === 'FAQPage') {
      for (const q of node.mainEntity) {
        const name = text.get(norm(q.name)), answer = text.get(visibleAnswer.get(norm(q.name)) ?? norm(q.acceptedAnswer.text))
        if (!name) { missing.add(q.name) } else { q.name = name }
        if (!answer) { missing.add(q.acceptedAnswer.text) } else { q.acceptedAnswer.text = answer }
      }
    }
    if (node['@type'] === 'WebSite') { node.inLanguage = 'hi'; node.url = `${SITE}/hi/` }
    if (node['@type'] === 'SoftwareApplication') { node.description = dict.head.description; node.url = `${SITE}/hi/` }
    if (node['@type'] === 'Organization') { node.url = `${SITE}/hi/` }
  }
  return `<script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n</script>`
})

// ---- head
const set = (re, value) => { head = head.replace(re, value) }
set(/<html lang="en">/, '<html lang="hi">')
set(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(dict.head.title)}</title>`)
set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${dict.head.description}">`)
set(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}/hi/">`)
set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${escapeHtml(dict.head.title)}">`)
set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${dict.head.ogDescription}">`)
set(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}/hi/">`)
set(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${dict.head.ogImageAlt}">`)
set(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${dict.head.twitterTitle}">`)
set(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${dict.head.twitterDescription}">`)
set(/<meta property="og:type" content="website">/, '<meta property="og:type" content="website">\n<meta property="og:locale" content="hi_IN">')
if (!HINDI_REVIEWED) {
  set(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">')
} else {
  set(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}/hi/">\n<link rel="alternate" hreflang="en" href="${SITE}/">\n<link rel="alternate" hreflang="hi" href="${SITE}/hi/">\n<link rel="alternate" hreflang="x-default" href="${SITE}/">`)
}

if (missing.size) {
  console.error(`landing-hi.json is missing ${missing.size} text(s) from public/landing.html:\n- ${[...missing].join('\n- ')}`)
  process.exit(1)
}
const out = path.join(root, 'public/hi/index.html')
if (process.argv.includes('--check')) {
  // Used by the test: fails if the committed Hindi page is not what the English page would produce today.
  const current = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : ''
  if (current !== head + body) { console.error('public/hi/index.html is out of date: run npm run seo:pages'); process.exit(1) }
  process.exit(0)
}
fs.mkdirSync(path.join(root, 'public/hi'), { recursive: true })
fs.writeFileSync(out, head + body)
console.log(`wrote public/hi/index.html (${HINDI_REVIEWED ? 'indexable' : 'noindex until reviewed'})`)
