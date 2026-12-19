import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { LookInBanner } from './LookInBanner'
import { setLookIn, getLookIn } from '../../lib/lookIn'

const api = vi.hoisted(() => ({ endLookIn: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

describe('LookInBanner', () => {
  const replace = vi.fn()
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    localStorage.setItem('userRole', 'platform_staff')
    Object.defineProperty(window, 'location', { value: { ...window.location, replace }, writable: true })
    api.endLookIn.mockResolvedValue({ ended: 1 })
  })

  it('shows nothing when there is no look-in', () => {
    render(<LookInBanner />)
    expect(screen.queryByTestId('lookin-banner')).toBeNull()
  })

  it('says which school, until when and why, with a way out', () => {
    setLookIn({ slug: 'sunrise', name: 'Sunrise Public School', reason: 'Fee report is blank', expires: new Date(Date.now() + 20 * 60_000).toISOString() })
    render(<LookInBanner />)
    const banner = screen.getByTestId('lookin-banner')
    expect(banner.textContent).toMatch(/viewing Sunrise Public School read-only until/)
    expect(banner.textContent).toMatch(/Reason: Fee report is blank/)
  })

  it('ending it tells the server, forgets it and goes back to the console', async () => {
    setLookIn({ slug: 'sunrise', name: 'Sunrise Public School', reason: 'Fee report is blank', expires: new Date(Date.now() + 20 * 60_000).toISOString() })
    const user = userEvent.setup()
    render(<LookInBanner />)
    await user.click(screen.getByRole('button', { name: 'End look-in' }))
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/platform'))
    expect(api.endLookIn).toHaveBeenCalled()
    expect(getLookIn()).toBeNull()
  })

  it('still leaves if the server cannot be reached', async () => {
    api.endLookIn.mockRejectedValue(new Error('offline'))
    setLookIn({ slug: 'sunrise', name: 'S', reason: 'Fee report is blank', expires: new Date(Date.now() + 20 * 60_000).toISOString() })
    const user = userEvent.setup()
    render(<LookInBanner />)
    await user.click(screen.getByRole('button', { name: 'End look-in' }))
    await waitFor(() => expect(getLookIn()).toBeNull())
    expect(replace).toHaveBeenCalledWith('/platform')
  })
})
