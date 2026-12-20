import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EmailTestCard } from './EmailTestCard'
import type { EmailTestResult } from '../../services/api/platformApi'
import { apiError, renderWithClient } from '../identity/identityTestUtils'

const api = vi.hoisted(() => ({ testEmail: vi.fn() }))
vi.mock('../../services/api/platformApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/platformApi')>()
  return { ...actual, platformApi: { ...actual.platformApi, ...api } }
})

const config = { host: 'mail.kaksha.test', port: 587, user: 'no***@kaksha.test', password_set: true, from_email: 'noreply@kaksha.test' }
const works: EmailTestResult = {
  ok: true, to: 'boss@gmail.com', config,
  stages: [
    { stage: 'config', ok: true, detail: 'mail.kaksha.test:587' }, { stage: 'dns', ok: true, detail: 'resolves' },
    { stage: 'connect', ok: true, detail: 'port 587 is open' }, { stage: 'tls', ok: true, detail: 'STARTTLS' },
    { stage: 'login', ok: true, detail: 'accepted' }, { stage: 'send', ok: true, detail: 'handed over' },
  ],
}

beforeEach(() => { api.testEmail.mockReset() })

describe('EmailTestCard', () => {
  it('sends the test to the typed address and shows every step', async () => {
    api.testEmail.mockResolvedValue(works)
    renderWithClient(<EmailTestCard />)
    await userEvent.type(screen.getByLabelText(/Send the test to/), 'boss@gmail.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send a test email' }))
    const result = await screen.findByTestId('email-test-result')
    expect(api.testEmail).toHaveBeenCalledWith('boss@gmail.com')
    expect(within(result).getByRole('status')).toHaveTextContent('Email works: a message was sent to boss@gmail.com.')
    for (const stage of ['config', 'dns', 'connect', 'tls', 'login', 'send']) { expect(screen.getByTestId(`stage-${stage}`)).toBeInTheDocument() }
  })

  it('uses the owner address when the box is empty', async () => {
    api.testEmail.mockResolvedValue(works)
    renderWithClient(<EmailTestCard />)
    await userEvent.click(screen.getByRole('button', { name: 'Send a test email' }))
    await screen.findByTestId('email-test-result')
    expect(api.testEmail).toHaveBeenCalledWith(undefined)
  })

  it('shows which step failed and what to fix', async () => {
    api.testEmail.mockResolvedValue({
      ...works, ok: false,
      stages: [works.stages[0]!, works.stages[1]!, works.stages[2]!, works.stages[3]!, { stage: 'login', ok: false, detail: 'The server refused the username or password.' }],
    })
    renderWithClient(<EmailTestCard />)
    await userEvent.click(screen.getByRole('button', { name: 'Send a test email' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Email is not working yet')
    expect(screen.getByTestId('stage-login')).toHaveTextContent('The server refused the username or password.')
    expect(screen.queryByTestId('stage-send')).toBeNull()
  })

  it('shows the server message when the request is refused', async () => {
    api.testEmail.mockRejectedValue(apiError(400, { detail: 'Give a valid email address to send the test to.' }))
    renderWithClient(<EmailTestCard />)
    await userEvent.click(screen.getByRole('button', { name: 'Send a test email' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Give a valid email address')
  })
})
