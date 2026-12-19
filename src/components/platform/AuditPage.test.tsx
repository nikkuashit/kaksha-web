import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuditPage } from './AuditPage'
import type { AuditRow } from '../../services/api/platformApi'
import { renderWithClient } from '../identity/identityTestUtils'

const api = vi.hoisted(() => ({ audit: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, audit: api.audit } }
})

const row = (over: Partial<AuditRow> = {}): AuditRow => ({
  id: 'a1', created_at: '2026-12-18T10:00:00Z', person: 'boss', role: 'owner', action: 'update', detail: '',
  object_type: 'platform_ops.PlatformSetting', object_repr: 'signup verification', school: '', ip_address: '1.2.3.4',
  before: { enabled: false }, after: { enabled: true }, ...over,
})

describe('AuditPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.audit.mockResolvedValue({ count: 1, next: null, previous: null, results: [row()] })
  })

  it('lists who did what, and opens the before and after of a row', async () => {
    const user = userEvent.setup()
    renderWithClient(<AuditPage />)
    const li = await screen.findByTestId('audit-row')
    expect(li.textContent).toMatch(/boss.*Owner.*changed signup verification/)
    await user.click(within(li).getByRole('button'))
    expect(within(li).getByText('Before')).toBeTruthy()
    expect(li.textContent).toContain('"enabled": true')
    expect(li.textContent).toContain('1.2.3.4')
  })

  it('sends the filters to the API and goes back to page one', async () => {
    const user = userEvent.setup()
    renderWithClient(<AuditPage />)
    await screen.findByTestId('audit-row')
    await user.selectOptions(screen.getByLabelText('Action'), 'create')
    await waitFor(() => expect(api.audit).toHaveBeenLastCalledWith({ action: 'create', page: 1 }))
    await user.type(screen.getByLabelText('Person (username)'), 'riya')
    await waitFor(() => expect(api.audit).toHaveBeenLastCalledWith(expect.objectContaining({ person: 'riya', action: 'create', page: 1 })))
  })

  it('pages through a long list', async () => {
    api.audit.mockResolvedValue({ count: 60, next: 'x', previous: null, results: [row()] })
    const user = userEvent.setup()
    renderWithClient(<AuditPage />)
    await screen.findByTestId('audit-row')
    expect(screen.getByText('Page 1 of 3')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(api.audit).toHaveBeenLastCalledWith({ page: 2 }))
    expect((screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('says so for an empty list and for a failure', async () => {
    api.audit.mockResolvedValue({ count: 0, next: null, previous: null, results: [] })
    const { unmount } = renderWithClient(<AuditPage />)
    expect(await screen.findByText('Nothing matches these filters.')).toBeTruthy()
    unmount()
    api.audit.mockRejectedValue(new Error('x'))
    renderWithClient(<AuditPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the audit/)
  })

  it('notes when a row has no recorded details', async () => {
    api.audit.mockResolvedValue({ count: 1, next: null, previous: null, results: [row({ before: {}, after: {} })] })
    const user = userEvent.setup()
    renderWithClient(<AuditPage />)
    await user.click(within(await screen.findByTestId('audit-row')).getByRole('button'))
    expect(screen.getByText('No further details were recorded.')).toBeTruthy()
  })
})
