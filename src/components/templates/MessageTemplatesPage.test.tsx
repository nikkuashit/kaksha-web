import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { MessageTemplatesPage } from './MessageTemplatesPage'
import type { MessageTemplate } from '../../services/api/templatesApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ list: vi.fn(), update: vi.fn(), sync: vi.fn() }))
vi.mock('../../services/api/templatesApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/templatesApi')>()
  return { ...actual, templatesApi: api }
})

const BUS_WA: MessageTemplate = {
  id: 't1', event_type: 'bus_arriving', event_label: 'Bus arriving', channel: 'whatsapp', language: 'en',
  approval_status: 'draft', body: 'Update from {{1}}: The school bus is arriving at {{2}} for {{3}}.',
  variables: ['school', 'stop', 'child'], provider_template_name: 'kaksha_bus_arriving_whatsapp_en',
  provider_template_id: '', dlt_template_id: '', notes: '', sendable: false,
}
const FEE_SMS: MessageTemplate = {
  ...BUS_WA, id: 't2', event_type: 'fee_due_soon', event_label: 'Fee due soon', channel: 'sms',
  body: '{{1}}: fee due for {{2}}.', variables: ['school', 'child'], approval_status: 'approved', sendable: true,
  provider_template_id: 'DLT-1', dlt_template_id: 'DLT-1',
}
const SUMMARY = { total: 2, by_status: { draft: 1, submitted: 0, approved: 1, rejected: 0 }, incomplete_approved: 0 }

const OPEN_BUS = /Open Bus arriving/

describe('MessageTemplatesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.list.mockResolvedValue({ rows: [BUS_WA, FEE_SMS], summary: SUMMARY })
  })

  it('lists every template with its status and whether it is being sent, plus the summary', async () => {
    renderWithClient(<MessageTemplatesPage />)
    expect(await screen.findByRole('button', { name: OPEN_BUS })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Open Fee due soon/ })).toBeTruthy()
    expect(screen.getByText('2 templates')).toBeTruthy()
    expect(screen.getByText('Not sent')).toBeTruthy()
    expect(screen.getByText('Being sent')).toBeTruthy()
  })

  it('warns when approved templates lack an id', async () => {
    api.list.mockResolvedValue({ rows: [BUS_WA], summary: { ...SUMMARY, incomplete_approved: 2 } })
    renderWithClient(<MessageTemplatesPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/2 approved but missing an id/)
  })

  it('opens a row to show the exact text, the variables and the Twilio instructions', async () => {
    const user = userEvent.setup()
    renderWithClient(<MessageTemplatesPage />)
    await user.click(await screen.findByRole('button', { name: OPEN_BUS }))
    expect(screen.getByTestId('template-text').textContent).toBe(BUS_WA.body)
    expect(screen.getByText('{{2}} = stop')).toBeTruthy()
    expect(screen.getByText(/Content SID \(it starts with HX\)/)).toBeTruthy()
    expect(screen.getByLabelText('Suggested template name')).toHaveProperty('value', 'kaksha_bus_arriving_whatsapp_en')
    expect(screen.queryByLabelText('DLT template id')).toBeNull()      // WhatsApp has no DLT id
  })

  it('shows a DLT field for SMS and no provider-id field for voice', async () => {
    api.list.mockResolvedValue({ rows: [FEE_SMS, { ...BUS_WA, id: 't3', channel: 'voice' }], summary: SUMMARY })
    const user = userEvent.setup()
    renderWithClient(<MessageTemplatesPage />)
    await user.click(await screen.findByRole('button', { name: /Open Fee due soon/ }))
    expect(screen.getByLabelText('DLT template id')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /Open Bus arriving.*Voice/ }))
    // one row is open at a time: the voice row replaced the SMS row
    const form = screen.getByRole('form')
    expect(within(form).queryByLabelText('Provider template id')).toBeNull()
    expect(within(form).getByLabelText('DLT template id')).toBeTruthy()
  })

  it('pastes the id, marks it approved and saves exactly those values', async () => {
    api.update.mockResolvedValue({ ...BUS_WA, approval_status: 'approved', provider_template_id: 'HXabc', sendable: true })
    const user = userEvent.setup()
    renderWithClient(<MessageTemplatesPage />)
    await user.click(await screen.findByRole('button', { name: OPEN_BUS }))
    await user.type(screen.getByLabelText('Provider template id'), 'HXabc')
    await user.selectOptions(screen.getByLabelText('Status', { selector: 'select#tpl-t1-status' }), 'approved')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(api.update).toHaveBeenCalledWith('t1', {
      provider_template_id: 'HXabc', dlt_template_id: '', approval_status: 'approved', notes: '',
    }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Template saved.'))
  })

  it('shows the server reason when approval is refused', async () => {
    api.update.mockRejectedValue(apiError(400, { approval_status: ['Add the provider template id before marking this template approved.'] }))
    const user = userEvent.setup()
    renderWithClient(<MessageTemplatesPage />)
    await user.click(await screen.findByRole('button', { name: OPEN_BUS }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/Add the provider template id/)
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('copies the exact text', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const user = userEvent.setup()
    renderWithClient(<MessageTemplatesPage />)
    await user.click(await screen.findByRole('button', { name: OPEN_BUS }))
    await user.click(screen.getByRole('button', { name: 'Copy text' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Text copied.'))
  })

  it('filters through the API and creates missing templates', async () => {
    api.sync.mockResolvedValue({ created: 3, updated: 0, unchanged: 30 })
    const user = userEvent.setup()
    renderWithClient(<MessageTemplatesPage />)
    await screen.findByRole('button', { name: OPEN_BUS })
    await user.selectOptions(screen.getByLabelText('Channel'), 'sms')
    await waitFor(() => expect(api.list).toHaveBeenLastCalledWith({ channel: 'sms' }))
    await user.click(screen.getByRole('button', { name: 'Create missing templates' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('3 new templates created.'))
  })

  it('says so when nothing loads or nothing matches', async () => {
    api.list.mockResolvedValue({ rows: [], summary: { ...SUMMARY, total: 0 } })
    renderWithClient(<MessageTemplatesPage />)
    expect(await screen.findByText('No templates match these filters.')).toBeTruthy()
  })

  it('shows an error when the list cannot be loaded', async () => {
    api.list.mockRejectedValue(new Error('boom'))
    renderWithClient(<MessageTemplatesPage />)
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load the templates/)
  })
})
