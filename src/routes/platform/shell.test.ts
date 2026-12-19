import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? files(p) : [p]
  })
}

describe('company console shell', () => {
  it('is mounted once, by the /platform layout route, so moving between screens only swaps the page', () => {
    const offenders = files(__dirname).filter((f) => /\.tsx$/.test(f) && !f.endsWith('route.tsx') && readFileSync(f, 'utf8').includes('PlatformLayout'))
    expect(offenders).toEqual([])
    expect(readFileSync(join(__dirname, 'route.tsx'), 'utf8')).toMatch(/<Outlet \/>/)
  })
})
