import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { toast } from 'sonner'
import { PolicyCard } from './PolicyCard'
import { HubPolicyTab } from './PolicyMatrixTab'
import { apiError, renderWithClient } from '../identity/identityTestUtils'
import { CATALOG_ABSENT, CATALOG_DUE, POLICY_ABSENT, POLICY_DUE } from './hubTestData'
import i18n from '@/lib/i18n'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const api = vi.hoisted(() => ({ getPolicies: vi.fn(), patchPolicy: vi.fn(), resetPolicy: vi.fn() }))
vi.mock('../../services/api/hubApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/hubApi')>()
  return { ...actual, hubApi: { ...actual.hubApi, ...api } }
})

const due = () => screen.getByTestId('policy-fee_due_soon')
const absent = () => screen.getByTestId('policy-child_absent_no_leave')

describe('PolicyCard: plain-language steps', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.patchPolicy.mockResolvedValue(POLICY_DUE)
    api.resetPolicy.mockResolvedValue(POLICY_DUE)
  })

  it('shows the severity chip, description and the steps as sentences (no jargon)', () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    expect(within(due()).getByTestId('severity-chip').textContent).toBe('Level 2: Reminder')
    expect(within(due()).getByText('A fee is due in the next few days.')).toBeTruthy()
    const sentences = within(due()).getAllByTestId('step-sentence').map((e) => e.textContent)
    expect(sentences).toEqual([
      'Right away: send In-app message + App notification + WhatsApp.',
      'After 10 minutes, if the message was not delivered: send SMS.',
    ])
    expect(within(due()).getByText('Step 1')).toBeTruthy()
    expect(due().textContent ?? '').not.toMatch(/ladder/i)
  })

  it('describes a critical event: voice during school hours, repeat, and staff tasks', () => {
    renderWithClient(<PolicyCard row={POLICY_ABSENT} meta={CATALOG_ABSENT} canEdit />)
    const sentences = within(absent()).getAllByTestId('step-sentence').map((e) => e.textContent)
    expect(sentences[0]).toBe('Right away: send In-app message + App notification + WhatsApp + SMS + Voice call.')
    expect(sentences[1]).toBe('After 10 minutes, if the parent has not confirmed: send Voice call. Repeated up to 2 times.')
    expect(sentences[2]).toBe('After 10 minutes, if the parent has not confirmed: give the class teacher a task to phone the parent.')
    expect(sentences[3]).toBe('After 15 minutes, if the parent has not confirmed: give the principal a task to phone the parent.')
    expect(within(absent()).getAllByText('Phone calls are only made during school hours.')).toHaveLength(2)
  })

  it('a task step without a role uses the event default role', () => {
    const row = { ...POLICY_DUE, ladder: [POLICY_DUE.ladder[0], { channels: ['call_task'], wait_seconds: 0, require_ack: true }] }
    renderWithClient(<PolicyCard row={row} meta={CATALOG_DUE} canEdit />)
    expect(within(due()).getAllByTestId('step-sentence')[1].textContent).toBe(
      'After 10 minutes, if the message was not delivered: give the fee desk a task to phone the parent.',
    )
  })

  it('shows English and Hindi previews', () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    expect(within(due()).getByTestId('preview-en').textContent).toMatch(/school fee of Rs 4,500 is due on 20 Dec/)
    expect(within(due()).getByTestId('preview-hi').textContent).toMatch(/फीस Rs 4,500/)
    expect(within(due()).getByTestId('preview-hi').getAttribute('lang')).toBe('hi')
  })

  it('prefers the real message text sent by the API over the built-in sample', () => {
    const meta = { ...CATALOG_DUE, previews: { en: 'Kaksha Public School: Aarav\'s fee Rs 4,500 is due on 20 Dec.', hi: 'हिंदी असली पाठ' } }
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={meta} canEdit />)
    expect(within(due()).getByTestId('preview-en').textContent).toBe("Kaksha Public School: Aarav's fee Rs 4,500 is due on 20 Dec.")
    expect(within(due()).getByTestId('preview-hi').textContent).toBe('हिंदी असली पाठ')
  })

  it('shows previews for a brand-new event type when the API sends them', () => {
    const meta = { ...CATALOG_DUE, event_type: 'new_thing', previews: { en: 'New thing happened.', hi: 'नई बात हुई।' } }
    renderWithClient(<PolicyCard row={{ ...POLICY_DUE, event_type: 'new_thing' }} meta={meta} canEdit />)
    expect(within(screen.getByTestId('policy-new_thing')).getByTestId('preview-en').textContent).toBe('New thing happened.')
  })

  it('has no preview for an event type it has no sample for', () => {
    renderWithClient(<PolicyCard row={{ ...POLICY_DUE, event_type: 'new_thing' }} meta={{ ...CATALOG_DUE, event_type: 'new_thing' }} canEdit />)
    expect(screen.queryByTestId('policy-preview')).toBeNull()
  })

  it('renders in Hindi too', async () => {
    await i18n.changeLanguage('hi')
    try {
      renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
      expect(within(due()).getByText('चरण 1')).toBeTruthy()
      expect(within(due()).getAllByTestId('step-sentence')[0].textContent).toMatch(/^तुरंत:/)
    } finally {
      await i18n.changeLanguage('en')
    }
  })
})

describe('PolicyCard: editing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.patchPolicy.mockResolvedValue(POLICY_DUE)
    api.resetPolicy.mockResolvedValue(POLICY_DUE)
  })

  it('Save is disabled until something changes, then saves only the changed ladder', async () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    const user = userEvent.setup()
    const save = screen.getByTestId('policy-save-fee_due_soon') as HTMLButtonElement
    expect(save.disabled).toBe(true)
    const wait = within(screen.getByTestId('step-fee_due_soon-1')).getByLabelText('Wait before the next step') as HTMLInputElement
    await user.clear(wait)
    await user.type(wait, '5')
    expect(save.disabled).toBe(false)
    expect(within(due()).getAllByTestId('step-sentence')[1].textContent).toBe('After 5 minutes, if the message was not delivered: send SMS.')
    await user.click(save)
    await waitFor(() => expect(api.patchPolicy).toHaveBeenCalledTimes(1))
    const [type, body] = api.patchPolicy.mock.calls[0] as [string, { ladder: { wait_seconds: number }[]; enabled?: boolean }]
    expect(type).toBe('fee_due_soon')
    expect(body.ladder[0].wait_seconds).toBe(300)
    expect('enabled' in body).toBe(false)
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('"Fee due soon" saved.'))
  })

  it('converts hours and days', async () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    const user = userEvent.setup()
    const step = screen.getByTestId('step-fee_due_soon-1')
    await user.selectOptions(within(step).getByLabelText('Time unit'), 'hours')
    await user.click(screen.getByTestId('policy-save-fee_due_soon'))
    await waitFor(() => expect(api.patchPolicy).toHaveBeenCalled())
    expect((api.patchPolicy.mock.calls[0][1] as { ladder: { wait_seconds: number }[] }).ladder[0].wait_seconds).toBe(36000)
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('channel toggles change the sentence and are saved; a step cannot be left empty', async () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    const user = userEvent.setup()
    const step1 = screen.getByTestId('step-fee_due_soon-1')
    await user.click(within(step1).getByLabelText('In-app message'))
    expect(within(due()).getAllByTestId('step-sentence')[0].textContent).toBe('Right away: send App notification + WhatsApp.')
    // the only channel in step 2 cannot be switched off
    const sms = within(screen.getByTestId('step-fee_due_soon-2')).getByLabelText('SMS') as HTMLInputElement
    expect(sms.disabled).toBe(true)
    expect(sms.getAttribute('aria-describedby')).toBeTruthy()
    await user.click(screen.getByTestId('policy-save-fee_due_soon'))
    await waitFor(() => expect(api.patchPolicy).toHaveBeenCalled())
    expect((api.patchPolicy.mock.calls[0][1] as { ladder: { channels: string[] }[] }).ladder[0].channels).toEqual(['push', 'whatsapp'])
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('disabling an ordinary event saves enabled:false and shows a note', async () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    const user = userEvent.setup()
    await user.click(screen.getByTestId('policy-enabled-fee_due_soon'))
    expect(screen.getByText('Switched off. Parents will not get this alert.')).toBeTruthy()
    await user.click(screen.getByTestId('policy-save-fee_due_soon'))
    await waitFor(() => expect(api.patchPolicy).toHaveBeenCalledWith('fee_due_soon', { enabled: false }))
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('discard puts everything back', async () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    const user = userEvent.setup()
    await user.click(screen.getByTestId('policy-enabled-fee_due_soon'))
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    expect(screen.getByTestId('policy-enabled-fee_due_soon').getAttribute('aria-checked')).toBe('true')
    expect(api.patchPolicy).not.toHaveBeenCalled()
  })

  it('shows what the server refused', async () => {
    api.patchPolicy.mockRejectedValue(apiError(400, { detail: 'Invalid policy.', errors: ['Fee due soon cannot be set below severity 3.'] }))
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    const user = userEvent.setup()
    await user.click(screen.getByTestId('policy-enabled-fee_due_soon'))
    await user.click(screen.getByTestId('policy-save-fee_due_soon'))
    expect((await screen.findByTestId('policy-server-errors')).textContent).toBe('Fee due soon cannot be set below severity 3.')
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('reset to default asks first, then resets', async () => {
    renderWithClient(<PolicyCard row={{ ...POLICY_DUE, customised: true }} meta={CATALOG_DUE} canEdit />)
    const user = userEvent.setup()
    expect(screen.getByTestId('policy-customised').textContent).toBe('Changed by your school')
    await user.click(screen.getByTestId('policy-reset-fee_due_soon'))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Reset "Fee due soon" to the standard steps?')).toBeTruthy()
    expect(api.resetPolicy).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('button', { name: 'Reset to default' }))
    await waitFor(() => expect(api.resetPolicy).toHaveBeenCalledWith('fee_due_soon'))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('"Fee due soon" is back to the standard steps.'))
  })

  it('has no reset button for an unchanged policy', () => {
    renderWithClient(<PolicyCard row={POLICY_DUE} meta={CATALOG_DUE} canEdit />)
    expect(screen.queryByTestId('policy-reset-fee_due_soon')).toBeNull()
  })

  it('a viewer sees the steps but no controls', () => {
    renderWithClient(<PolicyCard row={{ ...POLICY_DUE, customised: true }} meta={CATALOG_DUE} canEdit={false} />)
    expect(screen.queryByTestId('policy-save-fee_due_soon')).toBeNull()
    expect(screen.queryByTestId('policy-reset-fee_due_soon')).toBeNull()
    expect((screen.getByTestId('policy-enabled-fee_due_soon') as HTMLButtonElement).disabled).toBe(true)
    for (const box of within(due()).getAllByRole('checkbox')) {expect((box as HTMLInputElement).disabled).toBe(true)}
    for (const input of within(due()).getAllByRole('spinbutton')) {expect((input as HTMLInputElement).disabled).toBe(true)}
  })
})

describe('PolicyCard: guardrails for critical events', () => {
  beforeEach(() => vi.clearAllMocks())

  it('cannot be switched off and says why', () => {
    renderWithClient(<PolicyCard row={POLICY_ABSENT} meta={CATALOG_ABSENT} canEdit />)
    expect((screen.getByTestId('policy-enabled-child_absent_no_leave') as HTMLButtonElement).disabled).toBe(true)
    expect(within(absent()).getByText(/This is a safety alert. It cannot be turned off/)).toBeTruthy()
    expect((within(absent()).getByLabelText('Allow phone calls for this alert') as HTMLInputElement).disabled).toBe(true)
  })

  it('locks WhatsApp and SMS in step 1, and "wait for confirmation" in step 1', () => {
    renderWithClient(<PolicyCard row={POLICY_ABSENT} meta={CATALOG_ABSENT} canEdit />)
    const step1 = screen.getByTestId('step-child_absent_no_leave-1')
    for (const name of ['WhatsApp', 'SMS']) {
      expect((within(step1).getByLabelText(name) as HTMLInputElement).disabled).toBe(true)
    }
    expect((within(step1).getByLabelText('Wait for the parent to confirm') as HTMLInputElement).disabled).toBe(true)
    // push and in-app stay free
    expect((within(step1).getByLabelText('App notification') as HTMLInputElement).disabled).toBe(false)
    expect((within(step1).getByLabelText('In-app message') as HTMLInputElement).disabled).toBe(false)
    // the locked switches explain themselves to screen readers
    const why = (within(step1).getByLabelText('SMS') as HTMLInputElement).getAttribute('aria-describedby') ?? ''
    expect(document.getElementById(why)?.textContent).toMatch(/must send WhatsApp and SMS|must keep these/)
  })

  it('waits are still editable and can be saved', async () => {
    api.patchPolicy.mockResolvedValue(POLICY_ABSENT)
    renderWithClient(<PolicyCard row={POLICY_ABSENT} meta={CATALOG_ABSENT} canEdit />)
    const user = userEvent.setup()
    const wait = within(screen.getByTestId('step-child_absent_no_leave-1')).getByLabelText('Wait before the next step') as HTMLInputElement
    await user.clear(wait)
    await user.type(wait, '5')
    await user.click(screen.getByTestId('policy-save-child_absent_no_leave'))
    await waitFor(() => expect(api.patchPolicy).toHaveBeenCalled())
    expect((api.patchPolicy.mock.calls[0][1] as { ladder: { wait_seconds: number }[] }).ladder[0].wait_seconds).toBe(300)
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
  })

  it('a ladder that breaks the rules shows messages and cannot be saved', () => {
    const broken = { ...POLICY_ABSENT, ladder: POLICY_ABSENT.ladder.slice(0, 2) }
    renderWithClient(<PolicyCard row={broken} meta={CATALOG_ABSENT} canEdit />)
    expect(screen.getByTestId('policy-guardrails').textContent).toMatch(/must keep these: .*Task for staff/)
    expect((screen.getByTestId('policy-save-child_absent_no_leave') as HTMLButtonElement).disabled).toBe(true)
  })

  it('has no wait box on the last step', () => {
    renderWithClient(<PolicyCard row={POLICY_ABSENT} meta={CATALOG_ABSENT} canEdit />)
    expect(within(screen.getByTestId('step-child_absent_no_leave-4')).queryByLabelText('Wait before the next step')).toBeNull()
    expect(within(screen.getByTestId('step-child_absent_no_leave-3')).getByLabelText('Wait before the next step')).toBeTruthy()
  })
})

describe('HubPolicyTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getPolicies.mockResolvedValue({ results: [POLICY_DUE, POLICY_ABSENT], catalog: [CATALOG_DUE, CATALOG_ABSENT] })
  })

  it('lists the events with critical ones first and explains the levels', async () => {
    renderWithClient(<HubPolicyTab canEdit />)
    const cards = await screen.findAllByRole('article')
    expect(cards.map((c) => c.getAttribute('data-testid'))).toEqual(['policy-child_absent_no_leave', 'policy-fee_due_soon'])
    expect(screen.getByText('A child\'s safety. Everything at once, and staff follow up.')).toBeTruthy()
  })

  it('shows an error with a retry', async () => {
    api.getPolicies.mockRejectedValueOnce(apiError(500, {}))
    renderWithClient(<HubPolicyTab canEdit />)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findAllByRole('article')).toHaveLength(2)
  })

  it('says so when there is nothing to configure, and a viewer gets the read-only note', async () => {
    api.getPolicies.mockResolvedValue({ results: [], catalog: [] })
    renderWithClient(<HubPolicyTab canEdit={false} />)
    expect(await screen.findByText('There are no alert types yet.')).toBeTruthy()
    expect(screen.getByText('You can look at these settings but not change them.')).toBeTruthy()
  })
})
