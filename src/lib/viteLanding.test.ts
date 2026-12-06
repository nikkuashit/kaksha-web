import { describe, expect, it } from 'vitest'
import { rewriteRootToLanding } from '../../vite.landing'

describe('local "/" opens the landing page like production does', () => {
  it('rewrites the site root, keeping any query', () => {
    expect(rewriteRootToLanding('/')).toBe('/landing.html')
    expect(rewriteRootToLanding('/?utm=x')).toBe('/landing.html?utm=x')
  })

  it('leaves every other address alone, so the app still works', () => {
    for (const url of ['/auth', '/demo?role=parent', '/admin', '/landing.html', '/assets/a.js', '/signup', undefined]) {
      expect(rewriteRootToLanding(url)).toBeUndefined()
    }
  })
})
