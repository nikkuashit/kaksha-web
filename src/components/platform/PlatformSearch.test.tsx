import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PlatformSearch } from './PlatformSearch'
import { renderWithClient } from '../identity/identityTestUtils'

const api = vi.hoisted(() => ({ search: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, search: api.search } }
})

describe('PlatformSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.search.mockResolvedValue({ results: [{ type: 'school', id: 's1', title: 'Sunrise Public School', subtitle: 'Raipur, sunrise', href: '/platform/schools/s1' }] })
  })

  it('does not ask the server until two letters are typed, then lists schools with a link', async () => {
    const user = userEvent.setup()
    renderWithClient(<PlatformSearch />)
    await user.type(screen.getByRole('searchbox', { name: 'Search schools' }), 's')
    await new Promise((r) => setTimeout(r, 400))
    expect(api.search).not.toHaveBeenCalled()
    await user.type(screen.getByRole('searchbox'), 'u')
    const link = await screen.findByRole('link', { name: /Sunrise Public School/ })
    expect(api.search).toHaveBeenCalledWith('su')
    expect(link.getAttribute('href')).toBe('/platform/schools/s1')
    expect(screen.getByText('Raipur, sunrise')).toBeTruthy()
  })

  it('says when nothing matches', async () => {
    api.search.mockResolvedValue({ results: [] })
    const user = userEvent.setup()
    renderWithClient(<PlatformSearch />)
    await user.type(screen.getByRole('searchbox'), 'zzz')
    await waitFor(() => expect(screen.getByText('No school matches.')).toBeTruthy())
  })
})
