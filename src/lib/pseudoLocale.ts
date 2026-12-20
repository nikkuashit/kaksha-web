/**
 * Pseudo-locale "en-XA": every translated string is accented and padded ~30%, so on screen
 *  - text that is still hard-coded stays plain English and is easy to spot,
 *  - layouts that can't take longer languages (German, Portuguese, Arabic) break visibly.
 * Try it on any page with ?lng=en-XA. It is a post-processor, so it needs no JSON files.
 */
import type { PostProcessorModule } from 'i18next'

export const PSEUDO_LANGUAGE = 'en-XA'

const MAP: Record<string, string> = {
  a: 'á', b: 'ƀ', c: 'ç', d: 'ď', e: 'é', f: 'ƒ', g: 'ğ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ł', m: 'ḿ',
  n: 'ñ', o: 'ó', p: 'ƥ', q: 'ɋ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ú', v: 'ṽ', w: 'ŵ', x: 'ẋ', y: 'ý', z: 'ž',
  A: 'Á', B: 'Ɓ', C: 'Ç', D: 'Ď', E: 'É', F: 'Ƒ', G: 'Ğ', H: 'Ĥ', I: 'Í', J: 'Ĵ', K: 'Ķ', L: 'Ł', M: 'Ḿ',
  N: 'Ñ', O: 'Ó', P: 'Ƥ', Q: 'Ɋ', R: 'Ŕ', S: 'Š', T: 'Ţ', U: 'Ú', V: 'Ṽ', W: 'Ŵ', X: 'Ẋ', Y: 'Ý', Z: 'Ž',
}
const PADDING_RATIO = 0.3
// Parts that must stay as they are: {{placeholders}}, $t(nesting), <tags>, &entities;
const KEEP = /(\{\{[^}]*\}\}|\$t\([^)]*\)|<[^>]+>|&[a-z#0-9]+;)/gi

export function pseudoize(text: string): string {
  const body = text
    .split(KEEP)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/[A-Za-z]/g, (ch) => MAP[ch] ?? ch)))
    .join('')
  return `[${body}${'·'.repeat(Math.ceil(text.length * PADDING_RATIO))}]`
}

export const pseudoPostProcessor: PostProcessorModule = {
  type: 'postProcessor',
  name: 'pseudo',
  process(value: string, _key: string | string[], options: { lng?: string }, translator: { language?: string }) {
    const lng = options.lng ?? translator.language
    return lng === PSEUDO_LANGUAGE ? pseudoize(value) : value
  },
}
