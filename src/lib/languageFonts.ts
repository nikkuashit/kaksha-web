/** Fonts that only some scripts need, loaded when that language is first used (keeps English pages light). */
import type { LanguageInfo } from './languages'

const loaders: Partial<Record<LanguageInfo['script'], () => Promise<unknown>>> = {
  Deva: () => Promise.all([
    import('@fontsource/noto-sans-devanagari/devanagari-400.css'),
    import('@fontsource/noto-sans-devanagari/devanagari-500.css'),
    import('@fontsource/noto-sans-devanagari/devanagari-600.css'),
    import('@fontsource/noto-sans-devanagari/devanagari-700.css'),
  ]),
}
const done = new Set<string>()

export function loadLanguageFonts(script: LanguageInfo['script']): void {
  const load = loaders[script]
  if (!load || done.has(script)) { return }
  done.add(script)
  void load().catch(() => { done.delete(script) })
}
