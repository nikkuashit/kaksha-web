import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { ChildBehaviour } from './ChildBehaviour'
import { ChildVaccinations } from './ChildVaccinations'
import { conductApi } from '../../services/api/conductApi'
import { healthApi } from '../../services/api/healthApi'
import { Route as BehaviourRoute } from '../../routes/parent/child.$childId.behaviour'
import { Route as VaccRoute } from '../../routes/parent/child.$childId.vaccinations'
import { parentMenuItems } from '../layouts/ParentLayout'

vi.mock('../layouts/ParentLayout', async (orig) => ({
  ...(await orig<typeof import('../layouts/ParentLayout')>()),
  ParentLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<typeof import('@tanstack/react-router')>()),
  Link: ({ children, ...p }: { children: React.ReactNode }) => <a {...(p as object)}>{children}</a>,
}))

const wrap = (ui: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}
const notFound = Object.assign(new Error('nf'), { isAxiosError: true, response: { status: 404 } })

const ENTRIES = [
  { id: 'a', entry_type: 'discipline', entry_type_display: 'Discipline', severity: 'medium', occurred_on: '2026-03-01', title: 'Late to class', description: 'Arrived late twice', follow_up: 'Talk to parent', follow_up_date: '2026-03-10', follow_up_done: true },
  { id: 'b', entry_type: 'achievement', entry_type_display: 'Achievement', severity: '', occurred_on: '2026-04-01', title: 'Science fair winner', description: '', follow_up: '', follow_up_date: null, follow_up_done: false },
]

describe('ChildBehaviour', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('lists shared entries newest first with chips, follow-up and positive framing', async () => {
    vi.spyOn(conductApi, 'myChild').mockResolvedValue(ENTRIES as never)
    wrap(<ChildBehaviour childId="c1" />)
    expect(await screen.findByText(/Science fair winner/)).toBeTruthy()
    const titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles[0]).toContain('Science fair winner')
    expect(titles[0]).toContain('Well done!')
    expect(titles[1]).toBe('Late to class')
    expect(screen.getByText('Level: Moderate')).toBeTruthy()
    expect(screen.getByText('Talk to parent')).toBeTruthy()
    expect(screen.getByText('Done')).toBeTruthy()
  })

  it('never renders private fields even if the payload contains them', async () => {
    vi.spyOn(conductApi, 'myChild').mockResolvedValue([{ ...ENTRIES[0], private_notes: 'SECRET-COUNSELLOR', author_name: 'Ms Hidden', visible_to_parents: false }] as never)
    const { container } = wrap(<ChildBehaviour childId="c1" />)
    await screen.findByText('Late to class')
    expect(container.textContent).not.toContain('SECRET-COUNSELLOR')
    expect(container.textContent).not.toContain('Ms Hidden')
  })

  it('shows the friendly empty state', async () => {
    vi.spyOn(conductApi, 'myChild').mockResolvedValue([])
    wrap(<ChildBehaviour childId="c1" />)
    expect(await screen.findByText('Nothing shared with you yet')).toBeTruthy()
  })

  it('shows a retryable error', async () => {
    vi.spyOn(conductApi, 'myChild').mockRejectedValue(new Error('boom'))
    wrap(<ChildBehaviour childId="c1" />)
    expect(await screen.findByText('We could not load these notes')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })

  it('handles another child (404) gracefully without retrying', async () => {
    const spy = vi.spyOn(conductApi, 'myChild').mockRejectedValue(notFound)
    wrap(<ChildBehaviour childId="other" />)
    expect(await screen.findByText('We could not find this child')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('route renders the section under a back link', async () => {
    vi.spyOn(conductApi, 'myChild').mockResolvedValue([])
    vi.spyOn(BehaviourRoute, 'useParams').mockReturnValue({ childId: 'c1' } as never)
    const Page = BehaviourRoute.options.component as React.ComponentType
    wrap(<Page />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Behaviour & notes')
    expect(await screen.findByText('Nothing shared with you yet')).toBeTruthy()
  })
})

const daysFromNow = (n: number) => {
  const d = new Date(); d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const VACCS = [
  { id: 'v1', vaccine_name: 'MMR', dose_number: 2, date_given: null, due_date: daysFromNow(-5), next_due_date: null },
  { id: 'v2', vaccine_name: 'Polio', dose_number: 1, date_given: '2026-01-05', due_date: null, next_due_date: daysFromNow(10) },
  { id: 'v3', vaccine_name: 'BCG', dose_number: 1, date_given: '2025-01-05', due_date: null, next_due_date: null },
]

describe('ChildVaccinations', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows each vaccine with dose, dates and status chips plus the privacy note', async () => {
    vi.spyOn(healthApi, 'myChildVaccinations').mockResolvedValue(VACCS)
    wrap(<ChildVaccinations childId="c1" />)
    expect(await screen.findByText(/MMR/)).toBeTruthy()
    expect(screen.getByText('Overdue')).toBeTruthy()
    expect(screen.getByText('Due soon')).toBeTruthy()
    expect(screen.getByText('Up to date')).toBeTruthy()
    expect(screen.getByText('Dose 2', { exact: false })).toBeTruthy()
    expect(screen.getByText('Not given yet')).toBeTruthy()
    expect(screen.getByText(/Only immunisation records are shared here/)).toBeTruthy()
  })

  it('does not render notes if a payload carries extra fields', async () => {
    vi.spyOn(healthApi, 'myChildVaccinations').mockResolvedValue([{ ...VACCS[2], note: 'NURSE-NOTE', allergies: ['peanut'] }] as never)
    const { container } = wrap(<ChildVaccinations childId="c1" />)
    await screen.findByText(/BCG/)
    expect(container.textContent).not.toContain('NURSE-NOTE')
    expect(container.textContent).not.toContain('peanut')
  })

  it('empty, error and 404 states', async () => {
    const spy = vi.spyOn(healthApi, 'myChildVaccinations').mockResolvedValue([])
    const a = wrap(<ChildVaccinations childId="c1" />)
    expect(await screen.findByText('No vaccinations recorded yet')).toBeTruthy()
    a.unmount()
    spy.mockRejectedValue(new Error('boom'))
    const b = wrap(<ChildVaccinations childId="c1" />)
    expect(await screen.findByText('We could not load vaccinations')).toBeTruthy()
    b.unmount()
    spy.mockReset(); spy.mockRejectedValue(notFound)
    wrap(<ChildVaccinations childId="x" />)
    expect(await screen.findByText('We could not find this child')).toBeTruthy()
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('route renders the section', async () => {
    vi.spyOn(healthApi, 'myChildVaccinations').mockResolvedValue([])
    vi.spyOn(VaccRoute, 'useParams').mockReturnValue({ childId: 'c1' } as never)
    const Page = VaccRoute.options.component as React.ComponentType
    wrap(<Page />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Vaccinations')
    expect(await screen.findByText('No vaccinations recorded yet')).toBeTruthy()
  })
})

describe('routes and nav', () => {
  it('registers both child routes under /parent/child/$childId', () => {
    const tree = readFileSync('src/routeTree.gen.ts', 'utf8')
    expect(tree).toContain("'/parent/child/$childId/behaviour'")
    expect(tree).toContain("'/parent/child/$childId/vaccinations'")
  })
  it('keeps the global parent nav unchanged (these are per-child, reached from the child page)', () => {
    expect(parentMenuItems.some((i) => i.href.includes('behaviour') || i.href.includes('vaccinations'))).toBe(false)
  })
})
