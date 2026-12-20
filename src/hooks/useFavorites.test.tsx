/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { FavoritesProvider } from './FavoritesProvider'
import { AdminSidebar } from '../components/layouts/admin/AdminSidebar'
import { SectionTabs } from '../components/layouts/admin/SectionTabs'
import { buildAdminSections } from '../components/layouts/admin/adminNav'
import { sectionsForRole } from '../components/layouts/admin/adminRoleNav'
import { prefsApi } from '../services/api/prefsApi'

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('sonner', () => ({ toast }))
vi.mock('../services/api/prefsApi', () => ({ prefsApi: { favorites: vi.fn(), saveFavorites: vi.fn() } }))
vi.mock('@tanstack/react-router', async () => ({ ...(await import('../test/routerMock')).routerMock, useLocation: () => ({ pathname: '/admin/students' }) }))
vi.mock('../components/branding/SchoolLogo', () => ({ SchoolLogo: () => null }))

const api = vi.mocked(prefsApi)
const ALL = buildAdminSections(true)

function sidebar(sections = ALL) {
  return render(
    <FavoritesProvider>
      <AdminSidebar sections={sections} collapsed={false} onToggleCollapsed={vi.fn()} mobileOpen={false} onCloseMobile={vi.fn()}
        userName="Asha" userRole="Admin" userInitials="A" />
      <SectionTabs sections={sections} />
    </FavoritesProvider>,
  )
}

describe('pinned pages', () => {
  beforeEach(() => { vi.clearAllMocks(); api.saveFavorites.mockImplementation((items) => Promise.resolve(items)) })

  it('shows no block until something is pinned, then lists pins in order', async () => {
    api.favorites.mockResolvedValue([])
    const { unmount } = sidebar()
    await waitFor(() => expect(api.favorites).toHaveBeenCalled())
    expect(screen.queryByTestId('pinned-pages')).toBeNull()
    unmount()
    api.favorites.mockResolvedValue(['fees', 'attendance'])
    sidebar()
    const block = await screen.findByTestId('pinned-pages')
    expect(within(block).getAllByRole('link').map((a) => a.textContent)).toEqual(['Fees', 'Attendance'])
  })

  it('a pin the role cannot open never shows (clerk loses "fees")', async () => {
    api.favorites.mockResolvedValue(['fees', 'students', 'not-a-real-item'])
    sidebar(sectionsForRole(ALL, 'clerk'))
    const block = await screen.findByTestId('pinned-pages')
    expect(within(block).getAllByRole('link').map((a) => a.textContent)).toEqual(['Students'])
  })

  it('pins the page you are on from the tabs, saves the whole list, and unpins from the sidebar', async () => {
    api.favorites.mockResolvedValue(['fees'])
    const user = userEvent.setup()
    sidebar()
    await screen.findByTestId('pinned-pages')
    await user.click(screen.getByRole('button', { name: 'Pin Students to the sidebar' }))
    await waitFor(() => expect(api.saveFavorites).toHaveBeenLastCalledWith(['fees', 'students']))
    const block = screen.getByTestId('pinned-pages')
    await waitFor(() => expect(within(block).getAllByRole('link')).toHaveLength(2))
    expect(screen.getAllByRole('button', { name: 'Unpin Students' }).some((b) => b.getAttribute('aria-pressed') === 'true')).toBe(true)
    await user.click(within(block).getByRole('button', { name: 'Unpin Fees' }))
    await waitFor(() => expect(api.saveFavorites).toHaveBeenLastCalledWith(['students']))
  })

  it('reorders with plain buttons (no drag needed)', async () => {
    api.favorites.mockResolvedValue(['fees', 'attendance', 'students'])
    const user = userEvent.setup()
    sidebar()
    const block = await screen.findByTestId('pinned-pages')
    expect((within(block).getByRole('button', { name: 'Move Fees up' }) as HTMLButtonElement).disabled).toBe(true)
    await user.click(within(block).getByRole('button', { name: 'Move Fees down' }))
    await waitFor(() => expect(api.saveFavorites).toHaveBeenLastCalledWith(['attendance', 'fees', 'students']))
  })

  it('puts the list back and says so when saving fails', async () => {
    api.favorites.mockResolvedValue(['fees'])
    api.saveFavorites.mockRejectedValue(new Error('x'))
    const user = userEvent.setup()
    sidebar()
    const block = await screen.findByTestId('pinned-pages')
    await user.click(within(block).getByRole('button', { name: 'Unpin Fees' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    await waitFor(() => expect(within(screen.getByTestId('pinned-pages')).getAllByRole('link')).toHaveLength(1))
  })

  it('stops at the limit instead of sending a list the API would refuse', async () => {
    api.favorites.mockResolvedValue(ALL.flatMap((s) => s.items.map((i) => i.id)).filter((id) => id !== 'students').slice(0, 12))
    const user = userEvent.setup()
    sidebar()
    await screen.findByTestId('pinned-pages')
    await user.click(screen.getByRole('button', { name: 'Pin Students to the sidebar' }))
    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/up to 12/))
    expect(api.saveFavorites).not.toHaveBeenCalled()
  })

  it('works without a provider (other shells and old tests): nothing pinned, the pin button does nothing', async () => {
    const user = userEvent.setup()
    render(<SectionTabs sections={ALL} />)
    await user.click(screen.getByRole('button', { name: 'Pin Students to the sidebar' }))
    expect(api.saveFavorites).not.toHaveBeenCalled()
  })
})
