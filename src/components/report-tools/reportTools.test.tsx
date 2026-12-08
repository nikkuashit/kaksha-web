import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import i18n from '@/lib/i18n'
import type { CatalogEntity, ReportJob } from '@/services/api/reportToolsApi'
import { buildDefinition, filtersFromDefinition, toggleColumn } from './customListState'
import { DISMISS_KEY, fromLocalInput, readDismissed, toLocalInput, visibleBanners, writeDismissed } from './bannerState'
import { jobOutcome } from './exportJob'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 1, role: 'school_admin' } }) }))
const getActive = vi.fn()
const listJobs = vi.fn()
vi.mock('@/services/api/reportToolsApi', async (orig) => {
  const mod = await orig<typeof import('@/services/api/reportToolsApi')>()
  return { ...mod, reportToolsApi: { ...mod.reportToolsApi, getActiveBanners: () => getActive(), listJobs: () => listJobs() } }
})

import { SystemBannerStack } from './SystemBannerStack'
import { ReportQueue } from './ReportQueue'
import { ChronicAbsenceBanner } from './ChronicAbsenceNotice'

const wrap = (ui: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>
)

const entity: CatalogEntity = {
  key: 'students', label: 'Students',
  columns: [{ key: 'admission_number', label: 'Admission no', kind: 'text' }, { key: 'name', label: 'Name', kind: 'text' }],
  filters: [
    { key: 'status', label: 'Status', kind: 'choice', choices: ['active'] },
    { key: 'overdue_only', label: 'Overdue', kind: 'bool', choices: null },
  ],
}

beforeEach(() => { void i18n.changeLanguage('en') })

describe('custom list state', () => {
  it('builds a definition in catalog column order and drops empty filters', () => {
    const d = buildDefinition(entity, ['name', 'admission_number'], { status: '', overdue_only: false })
    expect(d).toEqual({ entity: 'students', columns: ['admission_number', 'name'], filters: {} })
    expect(buildDefinition(entity, ['name'], { status: 'active', overdue_only: true })?.filters).toEqual({ status: 'active', overdue_only: true })
  })
  it('needs an entity and at least one column', () => {
    expect(buildDefinition(undefined, ['name'], {})).toBeNull()
    expect(buildDefinition(entity, [], {})).toBeNull()
  })
  it('never sends a filter the catalog does not list', () => {
    expect(buildDefinition(entity, ['name'], { blood_group: 'A+' })?.filters).toEqual({})
  })
  it('toggles columns and reloads saved filters', () => {
    expect(toggleColumn(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleColumn(['a', 'b'], 'a')).toEqual(['b'])
    expect(filtersFromDefinition({ status: 'active', overdue_only: true, min: 5 })).toEqual({ status: 'active', overdue_only: true, min: '5' })
  })
})

describe('banner state', () => {
  beforeEach(() => sessionStorage.clear())
  const banners = [
    { id: 'a', message: 'a', level: 'info' as const, ends_at: null, dismissible: true },
    { id: 'c', message: 'c', level: 'critical' as const, ends_at: null, dismissible: false },
  ]
  it('hides dismissed notices but never a critical one', () => {
    expect(visibleBanners(banners, ['a', 'c']).map((b) => b.id)).toEqual(['c'])
    expect(visibleBanners(banners, []).length).toBe(2)
  })
  it('keeps dismissals for the session only and survives garbage', () => {
    writeDismissed(['a'])
    expect(readDismissed()).toEqual(['a'])
    sessionStorage.setItem(DISMISS_KEY, '{oops')
    expect(readDismissed()).toEqual([])
  })
})

describe('export helpers', () => {
  it('decides what to do with a job', () => {
    expect(jobOutcome({ status: 'done', download_url: 'http://x/f' })).toBe('downloaded')
    expect(jobOutcome({ status: 'done', download_url: null })).toBe('queued')
    expect(jobOutcome({ status: 'queued', download_url: null })).toBe('queued')
    expect(jobOutcome({ status: 'failed', download_url: null })).toBe('failed')
  })
  it('round-trips datetime-local values', () => {
    expect(toLocalInput(null)).toBe('')
    expect(fromLocalInput('')).toBeNull()
    expect(toLocalInput(fromLocalInput('2026-12-08T10:30'))).toBe('2026-12-08T10:30')
  })
})

describe('SystemBannerStack', () => {
  beforeEach(() => { sessionStorage.clear(); getActive.mockReset() })

  it('shows notices; dismissing hides the info one, the critical one has no close button', async () => {
    getActive.mockResolvedValue([
      { id: 'i', message: 'Fees due soon', level: 'info', ends_at: null, dismissible: true },
      { id: 'c', message: 'Server maintenance', level: 'critical', ends_at: null, dismissible: false },
    ])
    render(wrap(<SystemBannerStack />))
    await screen.findByText('Fees due soon')
    expect(screen.getByText('Server maintenance')).toBeTruthy()
    expect(screen.getAllByRole('button').length).toBe(1)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.queryByText('Fees due soon')).toBeNull()
    expect(screen.getByText('Server maintenance')).toBeTruthy()
    expect(readDismissed()).toEqual(['i'])
  })

  it('renders nothing when there are no banners', async () => {
    getActive.mockResolvedValue([])
    const { container } = render(wrap(<SystemBannerStack />))
    await waitFor(() => expect(getActive).toHaveBeenCalled())
    expect(container.textContent).toBe('')
  })
})

describe('ReportQueue', () => {
  const job = (o: Partial<ReportJob>): ReportJob => ({
    id: 'j', kind: 'custom_list', title: 'Roll list', file_format: 'pdf', status: 'done', attempts: 1, error: '',
    row_count: 3, created_at: '2026-12-08T10:00:00Z', started_at: null, finished_at: null, expires_at: null,
    expired: false, download_url: 'http://x/files/t/a.pdf', watermark_text: 'CONFIDENTIAL', ...o,
  })

  it('offers download for ready jobs and retry for failed ones', async () => {
    listJobs.mockResolvedValue([
      job({ id: '1', title: 'Ready one' }),
      job({ id: '2', title: 'Broken one', status: 'failed', error: 'boom', download_url: null }),
      job({ id: '3', title: 'Waiting one', status: 'queued', download_url: null }),
    ])
    render(wrap(<ReportQueue />))
    await screen.findByText('Ready one')
    const links = screen.getAllByRole('link')
    expect(links.length).toBe(1)
    expect(links[0].getAttribute('href')).toBe('http://x/files/t/a.pdf')
    expect(screen.getAllByText('Retry').length).toBe(1)
    expect(screen.getByText('boom')).toBeTruthy()
  })

  it('says so when there are no exports', async () => {
    listJobs.mockResolvedValue([])
    render(wrap(<ReportQueue />))
    await screen.findByText('You have no exports yet.')
  })
})

describe('ChronicAbsenceBanner', () => {
  it('stays hidden at zero and names the students otherwise', () => {
    const { container, rerender } = render(<ChronicAbsenceBanner data={{ count: 0, window_days: 30, top: [] }} />)
    expect(container.textContent).toBe('')
    rerender(<ChronicAbsenceBanner data={{ count: 2, window_days: 30, top: [{ student_id: '1', name: 'Asha Rao', section: '5A', absent_days: 6, current_streak: 3 }] }} />)
    expect(screen.getByText(/2 students are chronically absent/)).toBeTruthy()
    expect(screen.getByText(/Asha Rao/)).toBeTruthy()
  })
})
