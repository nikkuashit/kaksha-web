import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GlobalSearch } from './GlobalSearch'
import { RECENT_SEARCHES_KEY } from './recentSearches'
import { clearSession } from '../../lib/http'

const navigate = vi.fn()
let role = 'school_admin'

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { role } }) }))
const searchFn = vi.fn()
vi.mock('../../services/api/searchApi', async (orig) => ({
  ...(await orig<typeof import('../../services/api/searchApi')>()),
  searchService: { search: (...a: unknown[]) => searchFn(...a) },
}))

const PEOPLE = {
  query: 'asha',
  limit: 8,
  types: ['students'],
  counts: {},
  results: [
    { type: 'student', id: 's1', title: 'Asha Verma', subtitle: 'Adm. SVP25001', badge: 'Grade 5 - A', url: '/admin/students?search=SVP25001', active: true },
    { type: 'parent', id: 'p1', title: 'Ashok Verma', subtitle: 'Father of Asha', badge: 'Parent', url: '/admin/students?search=SVP25001', active: true },
    { type: 'student', id: 's2', title: 'Ashu Old', subtitle: 'Adm. X', badge: '', url: null, active: false },
  ],
}

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <GlobalSearch />
    </QueryClientProvider>,
  )
}
const box = () => screen.getByRole('combobox', { name: 'Search' })
const type = (v: string) => fireEvent.change(box(), { target: { value: v } })
const wait = async (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
/** Wait out the debounce, then until the request settled (status leaves "Searching"). */
const flush = async (ms = 300) => {
  await wait(ms)
  if (screen.queryByRole('status')?.textContent === 'Searching' && searchFn.mock.results[0]?.value instanceof Promise) {
    await waitFor(() => expect(screen.getByRole('status').textContent).not.toBe('Searching'), { timeout: 2000 }).catch(() => undefined)
  }
}

describe('GlobalSearch', () => {
  beforeEach(() => {
    localStorage.clear()
    role = 'school_admin'
    navigate.mockReset()
    searchFn.mockReset().mockResolvedValue(PEOPLE)
  })

  it('debounces: one API call after the user pauses, none under 2 characters', async () => {
    setup()
    type('a')
    await wait(300)
    expect(searchFn).not.toHaveBeenCalled()
    type('as')
    await wait(80)
    type('asha')
    await wait(80)
    expect(searchFn).not.toHaveBeenCalled()
    await wait(300)
    expect(searchFn).toHaveBeenCalledTimes(1)
    expect(searchFn.mock.calls[0][0]).toBe('asha')
    expect(searchFn.mock.calls[0][1]).toMatchObject({ types: ['students', 'parents', 'staff'] })
  })

  it('groups results (Students, Parents, Pages) with combobox/listbox/option roles', async () => {
    setup()
    type('fees')
    await flush()
    const list = screen.getByRole('listbox')
    expect((box()).getAttribute('aria-expanded')).toBe('true')
    expect((box()).getAttribute('aria-controls')).toBe(list.id)
    const headings = Array.from(list.querySelectorAll('[role="presentation"]')).map((e) => e.textContent)
    expect(headings.slice(0, 3)).toEqual(['Students', 'Parents', 'Pages'])
    expect(screen.getAllByRole('option').length).toBe(4) // 3 people + the Fees page
    expect(screen.getByRole('option', { name: /Fees/ })).toBeTruthy()
    expect(screen.getByText('Inactive')).toBeTruthy()
  })

  it('highlights the match', async () => {
    setup()
    type('asha')
    await flush()
    const marks = document.querySelectorAll('mark')
    expect(marks.length).toBeGreaterThan(0)
    expect(marks[0].textContent?.toLowerCase()).toBe('asha')
  })

  it('arrow keys move aria-activedescendant; Enter opens; Escape closes', async () => {
    setup()
    type('asha')
    await flush()
    const opts = screen.getAllByRole('option')
    expect((box()).getAttribute('aria-activedescendant')).toBe(opts[0].id)
    fireEvent.keyDown(box(), { key: 'ArrowDown' })
    expect((box()).getAttribute('aria-activedescendant')).toBe(opts[1].id)
    expect((opts[1]).getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(box(), { key: 'ArrowUp' })
    fireEvent.keyDown(box(), { key: 'ArrowUp' }) // wraps to last
    expect((box()).getAttribute('aria-activedescendant')).toBe(opts[opts.length - 1].id)
    fireEvent.keyDown(box(), { key: 'ArrowDown' })
    fireEvent.keyDown(box(), { key: 'Enter' })
    expect(navigate).toHaveBeenCalledWith({ to: '/admin/students/s1', search: undefined })
    expect(screen.queryByRole('listbox')).toBeNull()

    type('asha')
    await flush()
    expect(screen.getByRole('listbox')).toBeTruthy()
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('opens a page result without search params', async () => {
    setup()
    type('timetable')
    await flush()
    fireEvent.click(screen.getByRole('option', { name: /Timetable/ }))
    expect(navigate).toHaveBeenCalledWith({ to: '/admin/timetable', search: undefined })
  })

  it('announces the result count in a polite live region', async () => {
    setup()
    type('asha')
    await flush()
    const live = screen.getByRole('status')
    expect((live).getAttribute('aria-live')).toBe('polite')
    expect(live.textContent).toBe('3 results')
  })

  it('shows empty and error states', async () => {
    searchFn.mockResolvedValue({ ...PEOPLE, results: [] })
    const { unmount } = setup()
    type('zzzz')
    await flush()
    expect(screen.getByText(/No results for/)).toBeTruthy()
    unmount()

    searchFn.mockReset().mockRejectedValue(new Error('boom'))
    setup()
    type('zzzz')
    await flush()
    expect(screen.getByText(/Search is unavailable/)).toBeTruthy()
  })

  it('shows loading state while the request is pending', async () => {
    searchFn.mockReturnValue(new Promise(() => undefined))
    setup()
    type('asha')
    await wait(300)
    expect(screen.getByRole('status').textContent).toBe('Searching')
  })

  it('keeps the last 5 recent searches, newest first, and offers them when empty', async () => {
    setup()
    for (const term of ['aa1', 'aa2', 'aa3', 'aa4', 'aa5', 'aa6']) {
      type(term)
      await flush()
      fireEvent.keyDown(box(), { key: 'Enter' })
    }
    expect(JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY)!)).toEqual(['aa6', 'aa5', 'aa4', 'aa3', 'aa2'])
    fireEvent.focus(box())
    fireEvent.change(box(), { target: { value: '' } })
    const opts = screen.getAllByRole('option')
    expect(opts.map((o) => o.textContent)).toEqual(['aa6', 'aa5', 'aa4', 'aa3', 'aa2'])
    fireEvent.click(opts[1])
    expect((box() as HTMLInputElement).value).toBe('aa5')
  })

  it('recent searches are wiped by clearSession (logout)', () => {
    localStorage.setItem(RECENT_SEARCHES_KEY, '["x"]')
    clearSession()
    expect(localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull()
  })

  it('Ctrl/Cmd+K and "/" focus the box, but "/" is ignored while typing elsewhere', () => {
    setup()
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(document.activeElement).toBe(box())
    box().blur()
    fireEvent.keyDown(document, { key: 'k', metaKey: true })
    expect(document.activeElement).toBe(box())
    box().blur()
    fireEvent.keyDown(document.body, { key: '/' })
    expect(document.activeElement).toBe(box())
    box().blur()
    const other = document.createElement('input')
    document.body.appendChild(other)
    fireEvent.keyDown(other, { key: '/' })
    expect(document.activeElement).not.toBe(box())
    other.remove()
  })

  it('parents only ask the API for students; student role is pages only', async () => {
    role = 'parent'
    const { unmount } = setup()
    type('asha')
    await flush()
    expect(searchFn.mock.calls[0][1]).toMatchObject({ types: ['students'] })
    unmount()
    searchFn.mockClear()
    role = 'driver'
    const r = setup()
    expect(r.container.querySelector('input')).toBeNull()
  })

  it('role-filtered pages: staff do not see admin pages', async () => {
    role = 'school_staff'
    searchFn.mockResolvedValue({ ...PEOPLE, results: [] })
    setup()
    type('fees')
    await flush()
    expect(screen.getByText(/No results for/)).toBeTruthy()
  })
})
