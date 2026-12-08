import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { renderWithClient } from './groupsTestData'

let role = 'super_admin'
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { role } }) }))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import { PlatformGroupsPage } from './PlatformGroupsPage'

const API = 'http://localhost:8000'

interface State {
  groups: { id: number; name: string; slug: string; school_count: number; member_count: number; schools: { id: number; slug: string; name: string }[] }[]
  members: { username: string; role: string; first_name?: string; last_name?: string }[]
  orgs: { id: string; slug: string; name: string; group?: { id: number; name: string } | null }[]
  calls: Record<string, unknown[]>
}

function api(): State {
  const st: State = {
    groups: [{ id: 3, name: 'Sunrise Trust', slug: 'sunrise', school_count: 1, member_count: 1, schools: [{ id: 1, slug: 'sunrise-north', name: 'Sunrise North' }] }],
    members: [{ username: 'owner1', role: 'owner', first_name: 'Olive', last_name: 'Owner' }],
    orgs: [
      { id: '1', slug: 'sunrise-north', name: 'Sunrise North', group: { id: 3, name: 'Sunrise Trust' } },
      { id: '2', slug: 'lonely-school', name: 'Lonely School', group: null },
    ],
    calls: {},
  }
  const log = (k: string, v: unknown) => ((st.calls[k] ??= []).push(v))
  server.use(
    http.get(`${API}/tenants/groups/`, () => HttpResponse.json(st.groups)),
    http.post(`${API}/tenants/groups/`, async ({ request }) => {
      const body = (await request.json()) as { name: string }
      log('create', body)
      const g = { id: 4, name: body.name, slug: 'new', school_count: 0, member_count: 0, schools: [] }
      st.groups.push(g)
      return HttpResponse.json(g, { status: 201 })
    }),
    http.get(`${API}/tenants/groups/:id/`, ({ params }) => HttpResponse.json(st.groups.find((g) => String(g.id) === params.id))),
    http.delete(`${API}/tenants/groups/:id/`, () => new HttpResponse(null, { status: 204 })),
    http.get(`${API}/tenants/organizations/`, () => HttpResponse.json(st.orgs)),
    http.post(`${API}/tenants/groups/3/attach/`, async ({ request }) => {
      log('attach', await request.json())
      return HttpResponse.json({})
    }),
    http.post(`${API}/tenants/groups/3/detach/`, async ({ request }) => {
      log('detach', await request.json())
      return HttpResponse.json({})
    }),
    http.get(`${API}/tenants/groups/3/members/`, () => HttpResponse.json(st.members)),
    http.post(`${API}/tenants/groups/3/members/`, async ({ request }) => {
      const body = (await request.json()) as { username?: string; new_user?: { username?: string }; role: string }
      log('addMember', body)
      return HttpResponse.json(
        body.new_user ? { username: body.new_user.username, role: body.role, credentials: { username: body.new_user.username, password: 'One-Time-Pw1' } } : { username: body.username, role: body.role },
        { status: 201 },
      )
    }),
    http.delete(`${API}/tenants/groups/3/members/`, async ({ request }) => {
      log('removeMember', await request.json())
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return st
}

beforeEach(() => {
  role = 'super_admin'
  localStorage.setItem('token', 't')
})

describe('PlatformGroupsPage (super_admin)', () => {
  it('lists groups with their school counts', async () => {
    api()
    renderWithClient(<PlatformGroupsPage />)
    const row = (await screen.findByText('Sunrise Trust')).closest('tr') as HTMLElement
    expect(within(row).getByText('sunrise')).toBeTruthy()
    expect(within(row).getAllByText('1').length).toBeGreaterThanOrEqual(1)
  })

  it('is blocked for other roles', () => {
    role = 'school_admin'
    renderWithClient(<PlatformGroupsPage />)
    expect(screen.getByText('Only platform administrators can manage school groups.')).toBeTruthy()
  })

  it('shows an empty state', async () => {
    api()
    server.use(http.get(`${API}/tenants/groups/`, () => HttpResponse.json([])))
    renderWithClient(<PlatformGroupsPage />)
    expect(await screen.findByText(/No school groups yet/)).toBeTruthy()
  })

  it('creates a group and opens it for management', async () => {
    const st = api()
    const user = userEvent.setup()
    renderWithClient(<PlatformGroupsPage />)
    await user.click(await screen.findByRole('button', { name: 'New group' }))
    await user.type(screen.getByLabelText('Group name'), 'Lotus Schools')
    await user.click(screen.getByRole('button', { name: 'Create group' }))
    await waitFor(() => expect(st.calls.create).toEqual([{ name: 'Lotus Schools', slug: 'lotus-schools' }]))
    expect(await screen.findByRole('dialog', { name: 'Lotus Schools' })).toBeTruthy()
  })

  it('attaches only schools that have no group, and detaches after confirming', async () => {
    const st = api()
    const user = userEvent.setup()
    renderWithClient(<PlatformGroupsPage />)
    await user.click(await screen.findByRole('button', { name: 'Manage Sunrise Trust' }))
    const dialog = await screen.findByRole('dialog')
    const select = (await within(dialog).findByLabelText('Add a school that has no group')) as HTMLSelectElement
    await waitFor(() => expect(select.options.length).toBe(2))
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['', 'lonely-school'])
    await user.selectOptions(select, 'lonely-school')
    await user.click(within(dialog).getByRole('button', { name: 'Add school' }))
    await waitFor(() => expect(st.calls.attach).toEqual([{ organization: 'lonely-school' }]))

    await user.click(within(dialog).getByRole('button', { name: 'Remove Sunrise North from the group' }))
    expect(st.calls.detach).toBeUndefined() // needs a second, explicit click
    await user.click(within(dialog).getByRole('button', { name: 'Yes, remove' }))
    await waitFor(() => expect(st.calls.detach).toEqual([{ organization: 'sunrise-north' }]))
  })

  it('adds an existing user as viewer', async () => {
    const st = api()
    const user = userEvent.setup()
    renderWithClient(<PlatformGroupsPage />)
    await user.click(await screen.findByRole('button', { name: 'Manage Sunrise Trust' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Olive Owner')).toBeTruthy()
    await user.type(within(dialog).getByLabelText('Username'), 'teacher.tom')
    await user.selectOptions(within(dialog).getByLabelText('Access'), 'viewer')
    await user.click(within(dialog).getByRole('button', { name: 'Add person' }))
    await waitFor(() => expect(st.calls.addMember).toEqual([{ username: 'teacher.tom', role: 'viewer' }]))
    expect(within(dialog).queryByTestId('member-password')).toBeNull()
  })

  it('creates a new member login and shows the one-time password', async () => {
    const st = api()
    const user = userEvent.setup()
    renderWithClient(<PlatformGroupsPage />)
    await user.click(await screen.findByRole('button', { name: 'Manage Sunrise Trust' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByLabelText('Create a new login'))
    await user.type(within(dialog).getByLabelText('Username'), 'new.owner')
    await user.type(within(dialog).getByLabelText('First name'), 'Nina')
    await user.type(within(dialog).getByLabelText('Last name'), 'Owner')
    await user.type(within(dialog).getByLabelText('Email'), 'nina@x.in')
    await user.click(within(dialog).getByRole('button', { name: 'Add person' }))
    expect((await within(dialog).findByTestId('member-password')).textContent).toBe('One-Time-Pw1')
    expect(within(dialog).getByTestId('member-username').textContent).toBe('new.owner')
    expect(st.calls.addMember).toEqual([
      { new_user: { username: 'new.owner', email: 'nina@x.in', first_name: 'Nina', last_name: 'Owner' }, role: 'owner' },
    ])
    await user.click(within(dialog).getByRole('button', { name: 'I have saved it' }))
    expect(within(dialog).queryByTestId('member-password')).toBeNull()
  })

  it('removes a member after confirming', async () => {
    const st = api()
    const user = userEvent.setup()
    renderWithClient(<PlatformGroupsPage />)
    await user.click(await screen.findByRole('button', { name: 'Manage Sunrise Trust' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByRole('button', { name: 'Remove owner1 from the group' }))
    await user.click(within(dialog).getByRole('button', { name: 'Yes, remove' }))
    await waitFor(() => expect(st.calls.removeMember).toEqual([{ username: 'owner1' }]))
  })
})
