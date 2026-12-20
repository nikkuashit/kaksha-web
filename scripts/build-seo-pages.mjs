// Writes the public product pages (public/software/**) and the sitemap from scripts/seo-content.mjs.
// Plain HTML with no JavaScript, so search engines read them without running anything. Run: npm run seo:pages
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LASTMOD, PAGES, SITE } from './seo-content.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const url = (slug) => (slug ? `${SITE}/software/${slug}/` : `${SITE}/software/`)

const HUB = {
  slug: '',
  nav: 'All modules',
  title: 'School Management Software Modules for Indian Schools | Kaksha',
  description: 'Fees, attendance, exams and report cards, parent communication and transport in one school management system. Free pilot for your school.',
  h1: 'School management software: everything your school runs on',
  intro: 'Kaksha is one connected system for the whole school. Pick the part you need first and add the rest when you are ready: your data is entered once and used everywhere.',
  sections: [],
  faq: [
    { q: 'What is Kaksha?', a: 'Kaksha is school management software for attendance, fees, exams and report cards, timetables, transport, ID cards, certificates and parent communication, on the web and on mobile.' },
    { q: 'How much does Kaksha cost?', a: 'Kaksha is free for a limited time with every module included. Nothing is charged automatically.' },
    { q: 'How do we start?', a: 'Create your school on the sign-up page or ask for a free pilot. We help you set up classes, fees and your student list.' },
  ],
  related: [],
}

const header = `<header class="top"><div class="wrap bar"><a class="brand" href="/">Kaksha</a><nav aria-label="Main"><a href="/software/">Modules</a><a href="/#pricing">Pricing</a><a class="btn" href="/#pilot">Free pilot</a></nav></div></header>`
const footer = `<footer><div class="wrap"><p>${PAGES.map((p) => `<a href="/software/${p.slug}/">${esc(p.nav)}</a>`).join(' · ')}</p><p>© 2026 Kaksha. School management software. · <a href="/">Home</a> · <a href="tel:+919424144355">Call 94241 44355</a> · <a href="/auth">Sign in</a></p></div></footer>`

function page(p) {
  const canonical = url(p.slug)
  const faqLd = p.faq.length ? { '@type': 'FAQPage', mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) } : null
  const crumbs = { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Kaksha', item: `${SITE}/` },
    { '@type': 'ListItem', position: 2, name: 'Modules', item: url('') },
    ...(p.slug ? [{ '@type': 'ListItem', position: 3, name: p.nav, item: canonical }] : []),
  ] }
  const ld = { '@context': 'https://schema.org', '@graph': [crumbs, ...(faqLd ? [faqLd] : []),
    { '@type': 'WebPage', '@id': canonical, url: canonical, name: p.title, description: p.description, isPartOf: { '@id': `${SITE}/#site` }, inLanguage: 'en' }] }
  const body = p.slug
    ? p.sections.map((s) => `<section><h2>${esc(s.h2)}</h2>${(s.p ?? []).map((t) => `<p>${esc(t)}</p>`).join('')}${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}</section>`).join('\n')
    : `<section><h2>Modules</h2><ul class="cards">${PAGES.map((m) => `<li><a href="/software/${m.slug}/"><strong>${esc(m.nav)}</strong><span>${esc(m.description)}</span></a></li>`).join('')}</ul></section>`
  const related = p.related.length ? `<section><h2>Related</h2><ul>${p.related.map((r) => { const m = PAGES.find((x) => x.slug === r); return `<li><a href="/software/${m.slug}/">${esc(m.nav)}</a>: ${esc(m.description)}</li>` }).join('')}</ul></section>` : ''
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#0f1a2e">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/seo.css">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kaksha">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
${JSON.stringify(ld, null, 2)}
</script>
</head>
<body>
${header}
<main class="wrap">
<h1>${esc(p.h1)}</h1>
<p class="lead">${esc(p.intro)}</p>
<p class="cta"><a class="btn" href="/#pilot">Ask for a free pilot</a> <a class="ghost" href="/demo?role=principal">Try the live demo</a></p>
${body}
${p.faq.length ? `<section><h2>Questions schools ask</h2>${p.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>` : ''}
${related}
<p class="cta end"><strong>Free for a limited time, every module included.</strong> <a class="btn" href="/signup">Create your school</a> <a class="ghost" href="tel:+919424144355">Call 94241 44355</a></p>
</main>
${footer}
</body>
</html>
`
}

for (const p of [HUB, ...PAGES]) {
  if (p.title.length > 65) throw new Error(`${p.slug || 'hub'}: title is ${p.title.length} characters (max 65)`)
  if (p.description.length < 110 || p.description.length > 160) throw new Error(`${p.slug || 'hub'}: description is ${p.description.length} characters (110 to 160)`)
  const dir = resolve(root, 'software', p.slug)
  mkdirSync(dir, { recursive: true })
  writeFileSync(resolve(dir, 'index.html'), page(p))
}

// The sitemap: the landing page plus every product page.
const entry = (loc, priority) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n  </url>`
writeFileSync(resolve(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[entry(`${SITE}/`, '1.0'), entry(url(''), '0.8'), ...PAGES.map((p) => entry(url(p.slug), '0.7'))].join('\n')}\n</urlset>\n`)
console.log(`wrote ${PAGES.length + 1} pages and the sitemap`)
void readFileSync
