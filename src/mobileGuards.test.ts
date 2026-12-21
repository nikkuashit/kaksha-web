/**
 * Source-level guards for what makes the app hard to use on a phone and for cards that vanish into the page.
 * They scan the code, so they run in a second with the unit tests; the real-screen check is e2e-features/25.
 */
import { describe, it, expect } from 'vitest'
import ts from 'typescript'

const sources = import.meta.glob('./**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const files = Object.entries(sources).filter(([path]) => !/\.test\.|\/test\/|\/test-utils\//.test(path))

const SCROLLS = /\boverflow-(x-)?(auto|scroll)\b/

function classNameOf(el: ts.JsxElement | ts.JsxSelfClosingElement, sf: ts.SourceFile): string {
  const open = ts.isJsxElement(el) ? el.openingElement : el
  const attr = open.attributes.properties.find((p) => ts.isJsxAttribute(p) && p.name.getText(sf) === 'className')
  return attr && ts.isJsxAttribute(attr) && attr.initializer ? attr.initializer.getText(sf) : ''
}

describe('tables', () => {
  it('every <table> sits inside an element that scrolls sideways, so a wide table never stretches the page', () => {
    const offenders: string[] = []
    for (const [path, text] of files) {
      if (!text.includes('<table')) { continue }
      const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
      const visit = (node: ts.Node) => {
        if (ts.isJsxElement(node) && node.openingElement.tagName.getText(sf) === 'table') {
          let scrolls = false
          for (let p: ts.Node | undefined = node.parent; p && !ts.isSourceFile(p); p = p.parent) {
            if (ts.isJsxElement(p) && SCROLLS.test(classNameOf(p, sf))) { scrolls = true; break }
            if (ts.isFunctionDeclaration(p)) { break }
          }
          if (!scrolls) { offenders.push(`${path}:${sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1}`) }
        }
        ts.forEachChild(node, visit)
      }
      visit(sf)
    }
    expect(offenders, 'wrap the table in <div className="overflow-x-auto">').toEqual([])
  })
})

describe('cards', () => {
  /** A box that looks like a card (rounded, bordered, padded) but sets no background of its own. */
  const CARD = /className="([^"]*\brounded-(?:lg|xl|2xl)\b[^"]*)"/g
  const looksLikeCard = (cls: string) => /\bborder\b/.test(cls) && /\bp-\d\b/.test(cls) && !/\bbg-/.test(cls)
    && !/\b(input|select|textarea)\b/.test(cls) && !/\bw-full\b.*\bfocus:/.test(cls) && !/\b(hover:|focus|cursor-pointer|animate-)/.test(cls) && !/\bborder-dashed\b/.test(cls)

  it('does not get worse: card-looking boxes without a background (they blend into the tinted page)', () => {
    const found: string[] = []
    for (const [path, text] of files) {
      for (const m of text.matchAll(CARD)) {
        if (looksLikeCard(m[1] ?? '')) { found.push(`${path}: ${m[1]}`) }
      }
    }
    // Ratchet: lower this number when you fix some (add bg-card), never raise it.
    const BASELINE = 0
    expect(found.length, `new card-looking boxes without bg-card:\n${found.slice(0, 15).join('\n')}`).toBeLessThanOrEqual(BASELINE)
  })
})
