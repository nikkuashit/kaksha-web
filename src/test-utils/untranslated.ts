/**
 * Finds text on screen that did NOT go through i18n. Use together with the pseudo-locale (en-XA):
 * every translated string is accented and wrapped in [ ], so a word of plain ASCII letters is hard-coded.
 * Pass `allow` for real data shown on the page (names, numbers from mocks).
 */
const WORD = /[A-Za-z]{3,}/
/** Brand names are the same in every language. */
const BRANDS = ['Kaksha', 'Curiosity Desk']

export function findUntranslatedText(root: HTMLElement, allow: (string | RegExp)[] = []): string[] {
  allow = [...BRANDS, ...allow]
  const found: string[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = (node.textContent ?? '').trim()
    if (!WORD.test(text)) { continue }
    if (allow.some((a) => (typeof a === 'string' ? text.includes(a) : a.test(text)))) { continue }
    // Translated text is wrapped like "[Ñáṽ···]" and has no plain 3-letter ASCII word.
    const withoutWrapper = text.replace(/^\[|\]$/g, '')
    if (text.startsWith('[') && !WORD.test(withoutWrapper)) { continue }
    found.push(text)
  }
  return found
}

/** Same check for accessible names set through attributes (aria-label, title, placeholder). */
export function findUntranslatedAttributes(root: HTMLElement, allow: (string | RegExp)[] = []): string[] {
  const found: string[] = []
  root.querySelectorAll('[aria-label],[title],[placeholder]').forEach((el) => {
    for (const attr of ['aria-label', 'title', 'placeholder']) {
      const v = el.getAttribute(attr)
      if (v && WORD.test(v.replace(/^\[|\]$/g, '')) && !allow.some((a) => (typeof a === 'string' ? v.includes(a) : a.test(v)))) { found.push(`${attr}="${v}"`) }
    }
  })
  return found
}
