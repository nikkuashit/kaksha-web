import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@/lib/i18n'
import { SectionTabs } from './SectionTabs'
import { buildPlatformSections, resolvePlatformNav } from '../platformNav'
import { routerState } from '../../../test/routerMock'

vi.mock('@tanstack/react-router', async () => (await import('../../../test/routerMock')).routerMock)

const OWNER = buildPlatformSections({ everything: true, capabilities: [] })
const tabs = (sections = OWNER) => <SectionTabs sections={sections} resolve={resolvePlatformNav} ns="platform" navLabel="Section pages" pinning={false} />

describe('SectionTabs used by the company console', () => {
  beforeEach(() => { routerState.pathname = '/platform/invoices/7' })

  it('shows the pages of the active section with the console wording and the page you are on marked', () => {
    render(tabs())
    const nav = screen.getByRole('navigation', { name: 'Section pages' })
    expect(Array.from(nav.querySelectorAll('a')).map((a) => a.textContent)).toEqual(['Subscriptions', 'Invoices', 'Revenue', 'Message cost'])
    expect(Array.from(nav.querySelectorAll('a')).filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent)).toEqual(['Invoices'])
  })

  it('has no pin star (pinned pages are a school-shell feature)', () => {
    render(tabs())
    expect(screen.queryByRole('button', { name: /pin/i })).toBeNull()
  })

  it('shows nothing for a section with a single page, or a page outside every section', () => {
    routerState.pathname = '/platform'
    const { unmount } = render(tabs(buildPlatformSections({ everything: false, capabilities: [] })))
    expect(screen.queryByRole('navigation')).toBeNull()
    unmount()
    routerState.pathname = '/platform/profile'
    render(tabs())
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('the school shell still shows its pin star by default', () => {
    routerState.pathname = '/platform/invoices/7'
    render(<SectionTabs sections={OWNER} resolve={resolvePlatformNav} ns="platform" />)
    expect(screen.getByRole('button', { name: /pin invoices/i })).toBeTruthy()
  })
})
