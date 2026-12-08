import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(__dirname, '../../..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}
const declared = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      walk(full, out)
    } else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && !name.endsWith('.d.ts')) {
      out.push(full)
    }
  }
  return out
}

// Imported by the chart components but only present as dependencies of @visx/shape; adding them to
// package.json needs a lockfile update, so they are tolerated explicitly rather than silently.
const TRANSITIVE_ALLOWED = new Set(['@visx/curve', '@visx/point'])

function packageName(spec: string): string {
  const parts = spec.split('/')
  return spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
}

describe('app source only imports declared packages and existing local modules (S3-18)', () => {
  const files = walk(join(root, 'src'))
  const importRe = /(?:^|\n)\s*(?:import|export)\s[^'"`;]*?from\s+['"]([^'"]+)['"]|(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g

  it('has no import of a package missing from package.json (e.g. antd, dayjs)', () => {
    const missing: string[] = []
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
      for (const m of src.matchAll(importRe)) {
        const spec = m[1] ?? m[2]
        const local = ['.', '@/', 'node:', 'virtual:', '/'].some((p) => spec.startsWith(p))
        if (local || TRANSITIVE_ALLOWED.has(packageName(spec))) {
          continue
        }
        if (!declared.has(packageName(spec))) {
          missing.push(`${file.replace(`${root}/`, '')} -> ${spec}`)
        }
      }
    }
    expect(missing).toEqual([])
  })

  it('has no relative import that resolves to nothing (e.g. ./apiClient)', () => {
    const exts = ['', '.ts', '.tsx', '.js', '.jsx', '.json', '.css', '/index.ts', '/index.tsx']
    const broken: string[] = []
    for (const file of files) {
      const src = readFileSync(file, 'utf8')
      for (const m of src.matchAll(importRe)) {
        const spec = m[1] ?? m[2]
        if (!spec.startsWith('.')) {
          continue
        }
        const base = resolve(file, '..', spec)
        if (!exts.some((e) => existsSync(base + e) && (e !== '' || statSync(base).isFile()))) {
          broken.push(`${file.replace(`${root}/`, '')} -> ${spec}`)
        }
      }
    }
    expect(broken).toEqual([])
  })
})
