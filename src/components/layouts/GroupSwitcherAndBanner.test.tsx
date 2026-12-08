import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { MY_GROUPS, renderWithClient } from '../groups/groupsTestData'

const selectOrgSlug = vi.fn()
const clearSelectedOrgSlug = vi.fn()
let acting: string | null = 'sunrise-south'
vi.mock('../../lib/orgSlug', async (orig) => ({
  ...(await orig<typeof import('../../lib/orgSlug')>()),
  selectOrgSlug: (...a: unknown[]) => selectOrgSlug(...a),
  clearSelectedOrgSlug: (...a: unknown[]) => clearSelectedOrgSlug(...a),
  getActingSchoolSlug: () => acting,
}))
let auth: { user: { role: string } | null; readOnly: boolean } = { user: { role: 'group_admin' }, readOnly: false }
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => auth }))
vi.mock('../../lib/branding', () => ({ useBranding: () => ({ schoolName: 'Branding Name' }) }))

import { GroupSchoolSwitcher } from './GroupSchoolSwitcher'
import { GroupActingBanner } from './GroupActingBanner'

const API = 'http://localhost:8000'

beforeEach(() => {
  selectOrgSlug.mockReset()
  clearSelectedOrgSlug.mockReset()
  acting = 'sunrise-south'
  auth = { user: { role: 'group_admin' }, readOnly: false }
  localStorage.setItem('token', 't')
  server.use(http.get(`${API}/groups/mine/`, () => HttpResponse.json({ groups: MY_GROUPS })))
})

describe('GroupSchoolSwitcher', () => {
  it('lists the group schools plus Group overview and marks the current school', async () => {
    const user = userEvent.setup()
    renderWithClient(<GroupSchoolSwitcher />)
    const trigger = await screen.findByRole('button', { name: 'Switch school' })
    expect((await screen.findAllByText('Sunrise South')).length).toBeGreaterThan(0)
    await user.click(trigger)
    const items = screen.getAllByRole('menuitem').map((i) => i.textContent)
    expect(items[0]).toBe('Group overview')
    expect(items.some((t) => t?.startsWith('Sunrise North'))).toBe(true)
    expect(items.some((t) => t?.startsWith('Sunrise East'))).toBe(true)
    expect(screen.getByLabelText('Current school')).toBeTruthy()
  })

  it('switching school clears the query cache first, then selects the slug', async () => {
    const user = userEvent.setup()
    const { queryClient } = renderWithClient(<GroupSchoolSwitcher />)
    await user.click(await screen.findByRole('button', { name: 'Switch school' }))
    queryClient.setQueryData(['students'], [{ id: 1, from: 'south' }])
    await user.click(screen.getByRole('menuitem', { name: /Sunrise North/ }))
    expect(selectOrgSlug).toHaveBeenCalledWith('sunrise-north', { to: '/admin', groupRole: 'owner', groupId: 7 })
    expect(queryClient.getQueryData(['students'])).toBeUndefined()
  })

  it('Group overview clears the school and goes to /group', async () => {
    const user = userEvent.setup()
    renderWithClient(<GroupSchoolSwitcher />)
    await user.click(await screen.findByRole('button', { name: 'Switch school' }))
    await user.click(screen.getByRole('menuitem', { name: 'Group overview' }))
    expect(clearSelectedOrgSlug).toHaveBeenCalledWith('/group')
  })
})

describe('GroupActingBanner', () => {
  it('says who you are viewing as and goes back to the group', async () => {
    const user = userEvent.setup()
    const { queryClient } = renderWithClient(<GroupActingBanner />)
    await waitFor(() =>
      expect(screen.getByTestId('group-acting-banner').textContent).toContain('Viewing Sunrise South as group owner'),
    )
    expect(screen.queryByText(/Read-only/)).toBeNull()
    queryClient.setQueryData(['x'], 1)
    await user.click(screen.getByRole('button', { name: 'Back to group' }))
    expect(clearSelectedOrgSlug).toHaveBeenCalledWith('/group')
    expect(queryClient.getQueryData(['x'])).toBeUndefined()
  })

  it('adds a read-only notice for viewers', async () => {
    auth = { user: { role: 'group_admin' }, readOnly: true }
    renderWithClient(<GroupActingBanner />)
    const banner = await screen.findByTestId('group-acting-banner')
    await waitFor(() => expect(banner.textContent).toContain('Sunrise South'))
    expect(banner.textContent).toContain('as group viewer')
    expect(banner.textContent).toContain('Read-only')
  })

  it('falls back to the branding name before groups load and renders nothing for other roles or without a school', async () => {
    server.use(http.get(`${API}/groups/mine/`, () => HttpResponse.json({ groups: [] })))
    const first = renderWithClient(<GroupActingBanner />)
    expect((await screen.findByTestId('group-acting-banner')).textContent).toContain('Branding Name')
    first.unmount()

    auth = { user: { role: 'school_admin' }, readOnly: false }
    const second = renderWithClient(<GroupActingBanner />)
    expect(screen.queryByTestId('group-acting-banner')).toBeNull()
    second.unmount()

    auth = { user: { role: 'group_admin' }, readOnly: false }
    acting = null
    renderWithClient(<GroupActingBanner />)
    expect(screen.queryByTestId('group-acting-banner')).toBeNull()
  })
})
