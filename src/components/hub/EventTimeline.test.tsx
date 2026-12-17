import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { EventTimeline } from './EventTimeline'
import { StudentNotificationsPanel } from './StudentNotificationsPanel'
import { DeliveryLogTab } from './DeliveryLogTab'
import { apiError, renderWithClient } from '../identity/identityTestUtils'
import { EVENTS } from './hubTestData'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
let mockReadOnly = false
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ readOnly: mockReadOnly, user: { pk: 1, role: 'school_admin' } }) }))
const api = vi.hoisted(() => ({ listEvents: vi.fn(), listDeliveries: vi.fn(), acknowledgeDelivery: vi.fn() }))
vi.mock('../../services/api/hubApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/hubApi')>()
  return { ...actual, hubApi: { ...actual.hubApi, ...api } }
})

describe('EventTimeline', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReadOnly = false
    api.acknowledgeDelivery.mockResolvedValue({ acknowledged: true, changed: true })
    api.listEvents.mockResolvedValue(EVENTS)
  })

  it('shows event, deliveries in step order and the acknowledgement state, with masked contacts only', () => {
    renderWithClient(<EventTimeline events={EVENTS} canAcknowledge />)
    const ev = screen.getByTestId('timeline-event')
    expect(within(ev).getByText('Child absent, no leave')).toBeTruthy()
    expect(within(ev).getByTestId('severity-chip').textContent).toBe('Level 5: Critical')
    const rows = within(ev).getAllByTestId('timeline-delivery')
    expect(rows).toHaveLength(2)
    expect(rows[0].textContent).toContain('WhatsApp')
    expect(within(rows[0]).getByTestId('status-chip').textContent).toBe('Delivered')
    expect(rows[1].textContent).toContain('Voice call')
    expect(within(rows[1]).getByTestId('status-chip').textContent).toBe('Failed')
    expect(rows[1].textContent).toContain('Problem: no_answer')
    expect(screen.getAllByTestId('timeline-contact').map((e) => e.textContent)).toEqual(['******5678', '******3210'])
    expect(document.body.textContent).not.toMatch(/\+91\s?98765/)
    expect(within(ev).getByTestId('timeline-ack').textContent).toContain('Not confirmed yet.')
  })

  it('shows who confirmed and when', () => {
    renderWithClient(<EventTimeline events={[{ ...EVENTS[0], acknowledged_at: '2026-12-16T09:00:00Z', acknowledged_via: 'link' }]} canAcknowledge />)
    expect(screen.getByTestId('timeline-ack').textContent).toMatch(/Confirmed by the parent \(link\) on/)
    expect(screen.queryByTestId('timeline-ack-button')).toBeNull()
  })

  it('staff can mark an event as confirmed (acknowledges through its first delivery), a viewer cannot', async () => {
    const { unmount } = renderWithClient(<EventTimeline events={EVENTS} studentId="s1" canAcknowledge />)
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timeline-ack-button'))
    await waitFor(() => expect(api.acknowledgeDelivery).toHaveBeenCalledWith('d1'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Marked as confirmed.'))
    unmount()
    renderWithClient(<EventTimeline events={EVENTS} canAcknowledge={false} />)
    expect(screen.queryByTestId('timeline-ack-button')).toBeNull()
  })

  it('reports an acknowledge failure', async () => {
    api.acknowledgeDelivery.mockRejectedValue(apiError(404, { detail: 'Not found.' }))
    renderWithClient(<EventTimeline events={EVENTS} canAcknowledge />)
    await userEvent.setup().click(screen.getByTestId('timeline-ack-button'))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Not found.'))
  })

  it('says so when an event has no deliveries and orders events newest first', () => {
    const older = { ...EVENTS[0], id: 'e0', created_at: '2026-12-01T08:00:00Z', event_type: 'fee_overdue', deliveries: [] }
    renderWithClient(<EventTimeline events={[older, EVENTS[0]]} canAcknowledge />)
    const items = screen.getAllByTestId('timeline-event')
    expect(items[0].textContent).toContain('Child absent, no leave')
    expect(items[1].textContent).toContain('Fee overdue')
    expect(items[1].textContent).toContain('Nothing has been sent yet for this alert.')
    expect(within(items[1]).queryByTestId('timeline-ack-button')).toBeNull()
  })
})

describe('StudentNotificationsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReadOnly = false
    api.listEvents.mockResolvedValue(EVENTS)
  })

  it('loads the timeline of this student from /events/?student=', async () => {
    renderWithClient(<StudentNotificationsPanel studentId="s1" />)
    expect(await screen.findByTestId('event-timeline')).toBeTruthy()
    expect(api.listEvents).toHaveBeenCalledWith('s1')
  })
  it('says when nothing was sent', async () => {
    api.listEvents.mockResolvedValue([])
    renderWithClient(<StudentNotificationsPanel studentId="s1" />)
    expect((await screen.findByTestId('student-notifications-empty')).textContent).toBe('No alerts have been sent for this student.')
  })
  it('explains a 403 (not this teacher\'s class) and offers retry on other errors', async () => {
    api.listEvents.mockRejectedValueOnce(apiError(403, { detail: 'no' }))
    const { unmount } = renderWithClient(<StudentNotificationsPanel studentId="s1" />)
    expect((await screen.findByRole('alert')).textContent).toBe('You can only see alerts for students in your own class.')
    unmount()
    api.listEvents.mockRejectedValueOnce(apiError(500, {}))
    renderWithClient(<StudentNotificationsPanel studentId="s1" />)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByTestId('event-timeline')).toBeTruthy()
  })
})

const ROW = {
  id: 'r1', channel: 'whatsapp', status: 'failed', contact_masked: '******3210', guardian: 'Meera', error_code: 'template_rejected',
  attempt: 2, ladder_step: 0, sent_at: '2026-12-16T08:01:00Z', escalate_after: null, event_type: 'fee_overdue', student: 's1', student_name: 'Aarav',
}

describe('DeliveryLogTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockReadOnly = false
    api.listDeliveries.mockResolvedValue([ROW, { ...ROW, id: 'r2', student: null, student_name: null, status: 'delivered', error_code: '' }])
    api.listEvents.mockResolvedValue(EVENTS)
  })

  it('shows a table with status chips, masked contacts and no message text', async () => {
    renderWithClient(<DeliveryLogTab />)
    const rows = await screen.findAllByTestId('delivery-row')
    expect(rows).toHaveLength(2)
    expect(within(rows[0]).getAllByTestId('status-chip')[0].textContent).toBe('Failed')
    expect(within(rows[0]).getByTestId('delivery-contact').textContent).toBe('******3210')
    expect(rows[0].textContent).toContain('Fee overdue')
    expect(rows[0].textContent).toContain('Aarav')
    expect(rows[0].textContent).toContain('template_rejected')
    expect(screen.getByText('Message text and full phone numbers are never shown here.')).toBeTruthy()
    expect(within(rows[1]).queryByRole('button')).toBeNull()
  })

  it('never shows more than the last four digits even if the server sent a full number', async () => {
    api.listDeliveries.mockResolvedValue([{ ...ROW, contact_masked: '+919876543210' }])
    // the api client masks; this component masks again on display
    renderWithClient(<DeliveryLogTab />)
    expect((await screen.findByTestId('delivery-contact')).textContent).toBe('******3210')
  })

  it('filters by status, channel and event type through the API', async () => {
    renderWithClient(<DeliveryLogTab />)
    const user = userEvent.setup()
    await screen.findAllByTestId('delivery-row')
    expect(api.listDeliveries).toHaveBeenLastCalledWith({})
    await user.selectOptions(screen.getByLabelText('Status'), 'failed')
    await waitFor(() => expect(api.listDeliveries).toHaveBeenLastCalledWith({ status: 'failed' }))
    await user.selectOptions(screen.getByLabelText('Channel'), 'sms')
    await waitFor(() => expect(api.listDeliveries).toHaveBeenLastCalledWith({ status: 'failed', channel: 'sms' }))
    await user.selectOptions(screen.getByLabelText('Alert type'), 'fee_overdue')
    await waitFor(() => expect(api.listDeliveries).toHaveBeenLastCalledWith({ status: 'failed', channel: 'sms', event_type: 'fee_overdue' }))
    await user.selectOptions(screen.getByLabelText('Status'), '')
    await waitFor(() => expect(api.listDeliveries).toHaveBeenLastCalledWith({ channel: 'sms', event_type: 'fee_overdue' }))
  })

  it('shows an empty state, an error with retry, and a clear message when the endpoint does not exist yet', async () => {
    api.listDeliveries.mockResolvedValueOnce([])
    const { unmount } = renderWithClient(<DeliveryLogTab />)
    expect((await screen.findByTestId('delivery-log-empty')).textContent).toBe('Nothing matches these filters.')
    unmount()
    api.listDeliveries.mockRejectedValueOnce(apiError(500, {}))
    const second = renderWithClient(<DeliveryLogTab />)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findAllByTestId('delivery-row')).toHaveLength(2)
    second.unmount()
    api.listDeliveries.mockRejectedValue(apiError(404, {}))
    renderWithClient(<DeliveryLogTab />)
    expect((await screen.findByRole('alert')).textContent).toBe('The delivery log is not available on this server yet.')
  })

  it('opens a per-student timeline drawer and closes it with Escape', async () => {
    renderWithClient(<DeliveryLogTab />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Open the timeline for Aarav' }))
    const drawer = await screen.findByTestId('timeline-drawer')
    expect(within(drawer).getByRole('heading', { name: 'Alerts for Aarav' })).toBeTruthy()
    expect(await within(drawer).findByTestId('event-timeline')).toBeTruthy()
    expect(api.listEvents).toHaveBeenCalledWith('s1')
    expect(document.activeElement).toBe(drawer)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByTestId('timeline-drawer')).toBeNull())
  })
})
