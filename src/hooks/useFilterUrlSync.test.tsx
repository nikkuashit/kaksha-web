import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { activeFilters, useFilterUrlSync } from './useFilterUrlSync'

const router = vi.hoisted(() => ({ searchStr: '', navigate: vi.fn() }))
vi.mock('@tanstack/react-router', () => ({
  useLocation: () => ({ searchStr: router.searchStr }),
  useNavigate: () => router.navigate,
}))

const KEYS = ['search', 'status'] as const

function Harness() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  useFilterUrlSync(KEYS, { search, status }, (n) => { setSearch(n.search); setStatus(n.status) })
  return (
    <div>
      <input aria-label="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      <button onClick={() => setStatus('active')}>active</button>
      <output data-testid="state">{JSON.stringify({ search, status })}</output>
    </div>
  )
}

const state = () => JSON.parse(screen.getByTestId('state').textContent ?? '{}') as Record<string, string>

describe('useFilterUrlSync', () => {
  beforeEach(() => { router.searchStr = ''; router.navigate.mockClear() })

  it('starts from the address, and does not rewrite it', () => {
    router.searchStr = '?search=asha&status=active'
    render(<Harness />)
    expect(state()).toEqual({ search: 'asha', status: 'active' })
    expect(router.navigate).not.toHaveBeenCalled()
  })

  it('does nothing when the address is empty and the screen is untouched', () => {
    render(<Harness />)
    expect(state()).toEqual({ search: '', status: '' })
    expect(router.navigate).not.toHaveBeenCalled()
  })

  it('writes a changed filter into the address, replacing the history entry and dropping empty ones', () => {
    render(<Harness />)
    act(() => screen.getByText('active').click())
    expect(router.navigate).toHaveBeenCalledTimes(1)
    const call = router.navigate.mock.calls[0][0] as { to: string; replace: boolean; search: (p: Record<string, unknown>) => Record<string, unknown> }
    expect(call.to).toBe('.')
    expect(call.replace).toBe(true)
    expect(call.search({ other: 'kept' })).toEqual({ other: 'kept', search: undefined, status: 'active' })
  })

  it('takes a change of the address from outside (a link, a saved view) onto the screen, without bouncing it back', () => {
    const { rerender } = render(<Harness />)
    router.searchStr = '?search=bala'
    rerender(<Harness />)
    expect(state()).toEqual({ search: 'bala', status: '' })
    expect(router.navigate).not.toHaveBeenCalled()
  })
})

describe('activeFilters', () => {
  it('keeps only the filters that are set', () => {
    expect(activeFilters(KEYS, { search: '', status: 'active' })).toEqual({ status: 'active' })
    expect(activeFilters(KEYS, { search: '', status: '' })).toEqual({})
  })
})
