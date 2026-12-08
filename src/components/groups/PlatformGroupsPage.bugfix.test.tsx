import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { renderWithClient } from './groupsTestData'

vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { role: 'super_admin' } }) }))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import { PlatformGroupsPage } from './PlatformGroupsPage'

const API = 'http://localhost:8000'
const calls: { addMember: unknown[] } = { addMember: [] }

beforeEach(() => {
  localStorage.setItem('token', 't')
  calls.addMember = []
  const group = { id: 'g-1', name: 'Sunrise Trust', slug: 'sunrise', school_count: 1, member_count: 4, schools: [{ id: 'o-1', slug: 'sunrise-north', name: 'Sunrise North' }] }
  server.use(
    http.get(`${API}/tenants/groups/`, () => HttpResponse.json([group])),
    http.get(`${API}/tenants/groups/g-1/`, () => HttpResponse.json(group)),
    // the real API sends the bare group id (a uuid) on each organization
    http.get(`${API}/tenants/organizations/`, () => HttpResponse.json([
      { id: 'o-1', slug: 'sunrise-north', name: 'Sunrise North', group: 'g-1' },
      { id: 'o-2', slug: 'other-chain', name: 'Other Chain School', group: 'g-2' },
      { id: 'o-3', slug: 'lonely-school', name: 'Lonely School', group: null },
    ])),
    // the real API gives `name`, not first_name / last_name
    http.get(`${API}/tenants/groups/g-1/members/`, () => HttpResponse.json([{ username: 'alice', name: 'Alice Rao', role: 'owner' }])),
    http.post(`${API}/tenants/groups/g-1/members/`, async ({ request }) => {
      const body = await request.json()
      calls.addMember.push(body)
      return HttpResponse.json({ username: 'gen.user', role: 'owner', credentials: { username: 'gen.user', password: 'Pw-12345' } }, { status: 201 })
    }),
  )
})

async function openDialog() {
  const user = userEvent.setup()
  renderWithClient(<PlatformGroupsPage />)
  await user.click(await screen.findByRole('button', { name: 'Manage Sunrise Trust' }))
  return { user, dialog: await screen.findByRole('dialog') }
}

describe('PlatformGroupsPage bug fixes', () => {
  it('shows the server-provided member count', async () => {
    renderWithClient(<PlatformGroupsPage />)
    const row = (await screen.findByText('Sunrise Trust')).closest('tr') as HTMLElement
    expect(within(row).getByText('4')).toBeTruthy()
    expect(within(row).queryByText('-')).toBeNull()
  })

  it('shows a member by the API name, not "username (username)"', async () => {
    const { dialog } = await openDialog()
    expect(await within(dialog).findByText('Alice Rao')).toBeTruthy()
    expect(within(dialog).queryByText('alice', { exact: false, selector: 'span.text-muted-foreground' })?.textContent).toBe('(alice)')
  })

  it('offers only schools that have no group when the API sends bare group ids', async () => {
    const { dialog } = await openDialog()
    const select = (await within(dialog).findByLabelText('Add a school that has no group')) as HTMLSelectElement
    await waitFor(() => expect(select.options.length).toBe(2))
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['', 'lonely-school'])
  })

  it('does not require a username when creating a new login', async () => {
    const { user, dialog } = await openDialog()
    await user.click(await within(dialog).findByLabelText('Create a new login'))
    const add = within(dialog).getByRole('button', { name: 'Add person' }) as HTMLButtonElement
    expect(add.disabled).toBe(true)
    await user.type(within(dialog).getByLabelText('First name'), 'Nina')
    await user.type(within(dialog).getByLabelText('Email'), 'nina@x.in')
    expect(add.disabled).toBe(false)
    await user.click(add)
    await waitFor(() => expect(calls.addMember.length).toBe(1))
    const body = calls.addMember[0] as { new_user: { username?: string } }
    expect(body.new_user.username).toBeUndefined()
    expect((await within(dialog).findByTestId('member-username')).textContent).toBe('gen.user')
  })

  it('still requires a username for an existing account', async () => {
    const { dialog } = await openDialog()
    expect((within(dialog).getByRole('button', { name: 'Add person' }) as HTMLButtonElement).disabled).toBe(true)
  })
})
