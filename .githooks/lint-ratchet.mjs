// Per-file ratchet for the staged files: lint errors and hard-coded UI texts may not increase vs HEAD.
// (The repo still carries old lint debt, so we compare against HEAD instead of demanding zero.)
import { ESLint } from 'eslint'
import { execFileSync } from 'node:child_process'

const files = process.argv.slice(2)
const show = (spec) => {
  try { return execFileSync('git', ['show', spec], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }) } catch { return null }
}
const eslint = new ESLint()
const count = async (text, filePath) => {
  const [r] = await eslint.lintText(text, { filePath })
  const literals = r.messages.filter((m) => m.ruleId === 'i18next/no-literal-string').length
  return { errors: r.errorCount, literals }
}
let failed = false
for (const f of files) {
  const now = show(`:${f}`)
  if (now === null) { continue }
  const before = show(`HEAD:${f}`)
  const a = await count(now, f)
  const b = before === null ? { errors: 0, literals: 0 } : await count(before, f)
  if (a.errors > b.errors) { console.error(`  ${f}: lint errors ${b.errors} -> ${a.errors}`); failed = true }
  if (a.literals > b.literals) { console.error(`  ${f}: hard-coded UI texts ${b.literals} -> ${a.literals} (use t('...') and add the key to every language in src/locales)`); failed = true }
}
process.exit(failed ? 1 : 0)
