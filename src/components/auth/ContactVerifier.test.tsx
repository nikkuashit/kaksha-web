import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ContactVerifier } from './ContactVerifier'
import { signupService } from '../../services/api/signupApi'

/* eslint-disable @typescript-eslint/unbound-method */

vi.mock('../../services/api/signupApi', () => ({
  signupService: { requestCode: vi.fn(), confirmCode: vi.fn() },
}))
const api = vi.mocked(signupService)
const apiError = (detail?: string) => Object.assign(new Error('x'), { response: { data: detail ? { detail } : {} } })

function setup(props: Partial<React.ComponentProps<typeof ContactVerifier>> = {}) {
  const onToken = vi.fn()
  const utils = render(<ContactVerifier channel="phone" target="9876543210" ready onToken={onToken} {...props} />)
  return { onToken, ...utils }
}

describe('ContactVerifier', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.requestCode.mockResolvedValue({ expires_in: 600, resend_after: 60 })
    api.confirmCode.mockResolvedValue('signed-token')
  })

  it('keeps the send button off until the number looks complete', () => {
    setup({ ready: false })
    expect((screen.getByRole('button', { name: /send a code/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('sends the code, then asks for it, with the resend button waiting', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: /send a code to verify your mobile number/i }))
    expect(api.requestCode).toHaveBeenCalledWith('phone', '9876543210')
    expect(await screen.findByText(/We sent an SMS code to 9876543210/)).toBeTruthy()
    const again = screen.getByRole('button', { name: /send again in 60s/i }) as HTMLButtonElement
    expect(again.disabled).toBe(true)
  })

  it('verify stays off until all six digits are typed, then returns the token', async () => {
    const user = userEvent.setup()
    const { onToken } = setup()
    await user.click(screen.getByRole('button', { name: /send a code/i }))
    const box = await screen.findByLabelText('Mobile verification code')
    const verify = screen.getByRole('button', { name: 'Verify' }) as HTMLButtonElement
    await user.type(box, '12345')
    expect(verify.disabled).toBe(true)
    await user.type(box, '6')
    expect(verify.disabled).toBe(false)
    await user.click(verify)
    await waitFor(() => expect(api.confirmCode).toHaveBeenCalledWith('phone', '9876543210', '123456'))
    expect(await screen.findByTestId('verified-phone')).toBeTruthy()
    expect(onToken).toHaveBeenCalledWith('signed-token')
  })

  it('shows the server reason for a wrong code and gives no token', async () => {
    api.confirmCode.mockRejectedValue(apiError('That code is not right or has expired. Please request a new one.'))
    const user = userEvent.setup()
    const { onToken } = setup()
    await user.click(screen.getByRole('button', { name: /send a code/i }))
    await user.type(await screen.findByLabelText('Mobile verification code'), '000000')
    await user.click(screen.getByRole('button', { name: 'Verify' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/not right or has expired/)
    expect(onToken).not.toHaveBeenCalled()
  })

  it('shows why a code could not be sent (limits) and offers no code box', async () => {
    api.requestCode.mockRejectedValue(apiError('Too many codes were requested for this address. Please try again in an hour.'))
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: /send a code/i }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/try again in an hour/)
    expect(screen.queryByLabelText('Mobile verification code')).toBeNull()
  })

  it('falls back to a plain message when the server gives no reason', async () => {
    api.requestCode.mockRejectedValue(apiError())
    const user = userEvent.setup()
    setup({ channel: 'email', target: 'a@b.co' })
    await user.click(screen.getByRole('button', { name: /send a code to verify your email address/i }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/could not send a code to this email address/)
  })

  it('throws the proof away when the address or number is changed afterwards', async () => {
    const user = userEvent.setup()
    const { onToken, rerender } = setup()
    await user.click(screen.getByRole('button', { name: /send a code/i }))
    await user.type(await screen.findByLabelText('Mobile verification code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))
    await screen.findByTestId('verified-phone')
    rerender(<ContactVerifier channel="phone" target="9123456789" ready onToken={onToken} />)
    await waitFor(() => expect(onToken).toHaveBeenLastCalledWith(null))
    expect(screen.queryByTestId('verified-phone')).toBeNull()
    expect(screen.getByRole('button', { name: /send a code/i })).toBeTruthy()
  })
})
