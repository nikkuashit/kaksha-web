import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AckPage } from './AckPage'
import { renderWithClient } from '../identity/identityTestUtils'
import i18n from '@/lib/i18n'

const api = vi.hoisted(() => ({ lookup: vi.fn(), confirm: vi.fn() }))
vi.mock('../../services/api/hubApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api/hubApi')>()
  return { ...actual, ackApi: api }
})

const ready = (child: string | null = 'Aarav', school: string | null = null) =>
  ({ state: 'ready', childFirstName: child, schoolName: school })

describe('AckPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.lookup.mockResolvedValue(ready())
    api.confirm.mockResolvedValue('ready')
  })

  it('shows the child\'s first name and a big Confirm button, and does NOT acknowledge on load', async () => {
    renderWithClient(<AckPage token="abc" />)
    expect((await screen.findByTestId('ack-title')).textContent).toBe('Confirm you got this message about Aarav')
    expect(screen.getByTestId('ack-confirm').textContent).toBe('Yes, I got it')
    expect(api.lookup).toHaveBeenCalledWith('abc')
    expect(api.confirm).not.toHaveBeenCalled()
  })

  it('falls back to a generic title when the API gives no name; uses the school name when it does', async () => {
    api.lookup.mockResolvedValue(ready(null, 'Kaksha School'))
    renderWithClient(<AckPage token="abc" />)
    expect((await screen.findByTestId('ack-title')).textContent).toBe('Confirm you got this message')
    expect(screen.getByText(/so Kaksha School knows you have seen it/)).toBeTruthy()
  })

  it('confirms once on press and shows the thank-you', async () => {
    renderWithClient(<AckPage token="abc" />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('ack-confirm'))
    expect(await screen.findByTestId('ack-done')).toBeTruthy()
    expect(api.confirm).toHaveBeenCalledTimes(1)
    expect(api.confirm).toHaveBeenCalledWith('abc')
    expect(screen.queryByTestId('ack-confirm')).toBeNull()
  })

  it('a double tap sends one request', async () => {
    let release: (v: string) => void = () => undefined
    api.confirm.mockReturnValue(new Promise((r) => { release = r }))
    renderWithClient(<AckPage token="abc" />)
    const user = userEvent.setup()
    const btn = await screen.findByTestId('ack-confirm')
    await user.dblClick(btn)
    expect((screen.getByTestId('ack-confirm') as HTMLButtonElement).disabled).toBe(true)
    expect(api.confirm).toHaveBeenCalledTimes(1)
    release('ready')
    expect(await screen.findByTestId('ack-done')).toBeTruthy()
  })

  it('keeps the button and shows a retry message when the network fails on confirm', async () => {
    api.confirm.mockResolvedValueOnce('error')
    renderWithClient(<AckPage token="abc" />)
    const user = userEvent.setup()
    await user.click(await screen.findByTestId('ack-confirm'))
    expect((await screen.findByTestId('ack-confirm-error')).getAttribute('role')).toBe('alert')
    await waitFor(() => expect((screen.getByTestId('ack-confirm') as HTMLButtonElement).disabled).toBe(false))
    await user.click(screen.getByTestId('ack-confirm'))
    expect(await screen.findByTestId('ack-done')).toBeTruthy()
  })

  it.each([
    ['used', 'ack-used', 'Already confirmed'],
    ['expired', 'ack-expired', 'This link has expired'],
    ['invalid', 'ack-invalid', 'We could not open this link'],
  ])('shows the friendly %s state and no Confirm button', async (state, testId, title) => {
    api.lookup.mockResolvedValue({ state, childFirstName: null, schoolName: null })
    renderWithClient(<AckPage token="abc" />)
    const box = await screen.findByTestId(testId)
    expect(box.textContent).toContain(title)
    expect(screen.queryByTestId('ack-confirm')).toBeNull()
    expect(api.confirm).not.toHaveBeenCalled()
  })

  it('shows "already confirmed" when the link was used between look-up and press', async () => {
    api.confirm.mockResolvedValue('used')
    renderWithClient(<AckPage token="abc" />)
    await userEvent.setup().click(await screen.findByTestId('ack-confirm'))
    expect(await screen.findByTestId('ack-used')).toBeTruthy()
  })

  it('shows a connection error with retry on look-up failure', async () => {
    api.lookup.mockResolvedValueOnce({ state: 'error', childFirstName: null, schoolName: null })
    renderWithClient(<AckPage token="abc" />)
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByTestId('ack-confirm')).toBeTruthy()
    expect(api.lookup).toHaveBeenCalledTimes(2)
  })

  it('can be switched to Hindi', async () => {
    renderWithClient(<AckPage token="abc" />)
    const user = userEvent.setup()
    await screen.findByTestId('ack-confirm')
    try {
      await user.click(screen.getByRole('button', { name: /हिंदी|हिं/ }))
      await waitFor(() => expect(screen.getByTestId('ack-confirm').textContent).toBe('हाँ, मुझे मिल गया'))
      expect(screen.getByTestId('ack-title').textContent).toBe('Aarav के बारे में यह संदेश मिलने की पुष्टि करें')
    } finally {
      await i18n.changeLanguage('en')
    }
  })
})
