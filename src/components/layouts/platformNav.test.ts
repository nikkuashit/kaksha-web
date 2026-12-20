import { readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import en from '../../locales/en/platform.json'
import hi from '../../locales/hi/platform.json'
import { PLATFORM_EXEMPT_PATHS, PLATFORM_SECTION_DEFS, buildPlatformSections, resolvePlatformNav } from './platformNav'

// What each role may do (mirror of kaksha-api/platform_ops/capabilities.py ROLE_CAPABILITIES + COMMON). If the API changes
// a role, change it here too: this table is what keeps the menu in step with what the server allows.
const COMMON = ['me.read', 'search.read']
const ROLES: Record<string, { capabilities: string[]; everything: boolean }> = {
  owner: { capabilities: [], everything: true },
  sales: { everything: false, capabilities: [...COMMON, 'schools.read_basic', 'leads.read', 'leads.write', 'demos.read', 'demos.write', 'funnel.read', 'campaigns.read', 'campaigns.write', 'content.write'] },
  accounts: { everything: false, capabilities: [...COMMON, 'schools.read_basic', 'subscriptions.read', 'subscriptions.write', 'invoices.read', 'invoices.write', 'payments.read', 'usage.read', 'reports.finance'] },
  support: { everything: false, capabilities: [...COMMON, 'schools.read_basic', 'schools.health', 'tickets.read', 'tickets.write', 'kb.write', 'users.reset_password', 'features.write', 'lookin.request'] },
  analyst: { everything: false, capabilities: [...COMMON, 'schools.read_basic', 'dashboards.read', 'funnel.read', 'usage.read', 'reports.finance'] },
}

const shape = (role: string) => Object.fromEntries(buildPlatformSections(ROLES[role]).map((s) => [s.id, s.items.map((i) => i.id)]))

describe('console sections per role', () => {
  it('owner sees every section and all 18 tabs', () => {
    const s = shape('owner')
    expect(Object.keys(s)).toEqual(['overview', 'customers', 'sales', 'accounts', 'company'])
    expect(Object.values(s).flat()).toHaveLength(18)
  })

  it('each team sees its own work and nothing of the others (every team may look up schools)', () => {
    expect(shape('support')).toEqual({ overview: ['home'], customers: ['schools', 'tickets', 'articles'] })
    expect(shape('accounts')).toEqual({ overview: ['home'], customers: ['schools'], accounts: ['subscriptions', 'invoices', 'revenue', 'usage'] })
    expect(shape('sales')).toEqual({ overview: ['home'], customers: ['schools'], sales: ['leads', 'trials', 'funnel', 'campaigns'] })
    expect(shape('analyst')).toEqual({ overview: ['home', 'business'], customers: ['schools'], sales: ['funnel'], accounts: ['revenue', 'usage'] })
  })

  it('only the owner reaches the Company section', () => {
    for (const role of ['sales', 'accounts', 'support', 'analyst']) {
      expect(shape(role).company, role).toBeUndefined()
    }
  })

  it('while the profile is loading only Home shows, and a section with no tab left disappears', () => {
    expect(buildPlatformSections(undefined).map((s) => [s.id, s.items.map((i) => i.id)])).toEqual([['overview', ['home']]])
    const onlyInvoices = buildPlatformSections({ everything: false, capabilities: ['invoices.read'] })
    expect(onlyInvoices.map((s) => s.id)).toEqual(['overview', 'accounts'])
  })

  it('a section opens its first tab the person may open', () => {
    const by = (role: string) => Object.fromEntries(buildPlatformSections(ROLES[role]).map((s) => [s.id, s.href]))
    expect(by('owner')).toMatchObject({ overview: '/platform', customers: '/platform/schools', company: '/platform/team' })
    expect(by('analyst')).toMatchObject({ accounts: '/platform/revenue', sales: '/platform/funnel' })
    const onlyInvoices = buildPlatformSections({ everything: false, capabilities: ['invoices.read'] }).find((s) => s.id === 'accounts')
    expect(onlyInvoices?.href).toBe('/platform/invoices')
  })

  it('every tab has an icon and a unique id and address', () => {
    const tabs = PLATFORM_SECTION_DEFS.flatMap((s) => s.tabs)
    tabs.forEach((t) => expect(t.icon, t.id).toBeTruthy())
    expect(new Set(tabs.map((t) => t.id)).size).toBe(tabs.length)
    expect(new Set(tabs.map((t) => t.href)).size).toBe(tabs.length)
  })
})

describe('which tab owns a page', () => {
  const owner = buildPlatformSections(ROLES.owner)
  const at = (path: string) => { const r = resolvePlatformNav(owner, path); return r ? `${r.section.id}/${r.item.id}` : null }

  it('Home matches the console root only, so it never swallows other pages', () => {
    expect(at('/platform')).toBe('overview/home')
    expect(at('/platform/')).toBe('overview/home')
    expect(at('/platform/business')).toBe('overview/business')
  })

  it('detail pages keep their tab', () => {
    expect(at('/platform/schools/abc-123')).toBe('customers/schools')
    expect(at('/platform/tickets/9')).toBe('customers/tickets')
    expect(at('/platform/leads/4')).toBe('sales/leads')
    expect(at('/platform/invoices/7')).toBe('accounts/invoices')
  })

  it('knows the address that is not the tab name, and ignores a query string or trailing slash', () => {
    expect(at('/platform/message-templates')).toBe('company/templates')
    expect(at('/platform/usage/?period=2026-12')).toBe('accounts/usage')
    expect(at('/platform/revenue?year=2026-27')).toBe('accounts/revenue')
  })

  it('the profile page belongs to no section (it is in the user menu)', () => {
    expect(at('/platform/profile')).toBeNull()
    expect([...PLATFORM_EXEMPT_PATHS]).toEqual(['/platform/profile'])
  })
})

describe('every console page is reachable from a section (guard)', () => {
  const routes = resolve(__dirname, '..', '..', 'routes', 'platform')
  const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]))
  const urls = files(routes)
    .filter((f) => /\.tsx$/.test(f) && !/(\.test\.|route\.tsx$)/.test(f))
    .map((f) => `/platform${f.slice(routes.length).replace(/\.tsx$/, '').replace(/\/index$/, '').replace(/\$\w+/g, 'x')}`)
  const owner = buildPlatformSections(ROLES.owner)

  it('finds the console route files', () => {
    expect(urls.length).toBeGreaterThanOrEqual(18)
  })

  it('each belongs to a tab or is deliberately outside the sections', () => {
    for (const url of urls) {
      const ok = resolvePlatformNav(owner, url) !== null || (PLATFORM_EXEMPT_PATHS as readonly string[]).includes(url)
      expect(ok, `${url} is in no section: add it to platformNav.ts (or to PLATFORM_EXEMPT_PATHS)`).toBe(true)
    }
  })

  it('every exempt path still has a route', () => {
    for (const path of PLATFORM_EXEMPT_PATHS) {
      expect(urls, path).toContain(path)
    }
  })
})

describe('labels exist in both languages', () => {
  it('every section and tab has an English and a Hindi name', () => {
    for (const lang of [en, hi] as { layout: { groups: Record<string, string>; nav: Record<string, string> } }[]) {
      for (const s of PLATFORM_SECTION_DEFS) {
        expect(lang.layout.groups[s.id], `section ${s.id}`).toBeTruthy()
        for (const t of s.tabs) {
          expect(lang.layout.nav[t.id], `tab ${t.id}`).toBeTruthy()
        }
      }
    }
  })
})
