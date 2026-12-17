/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { signupService } from '../services/api/signupApi'
import { Route } from './signup'

vi.mock('../services/api/signupApi', () => ({
  signupService: { signup: vi.fn(), demoLogin: vi.fn(), getConfig: vi.fn(), requestCode: vi.fn(), confirmCode: vi.fn() },
}))
vi.mock('../services/api/pricingApi', () => ({
  pricingService: { getPublicPricing: vi.fn().mockResolvedValue({ tiers: [], modules: [] }) },
}))
vi.mock('../services/api/authService', () => ({ storeAuthResponse: vi.fn() }))
vi.mock('../lib/demo', () => ({ startDemoSession: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@tanstack/react-router', async (orig) => {
  const actual = await orig<typeof import('@tanstack/react-router')>()
  return { ...actual, useNavigate: () => vi.fn(), Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }
})

const api = vi.mocked(signupService)

function renderWizard() {
  const Page = Route.options.component as React.ComponentType
  return render(<QueryClientProvider client={new QueryClient()}><Page /></QueryClientProvider>)
}

async function fillAccount(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByText(/skip the demo/i))
  await user.type(screen.getByLabelText('First name'), 'Asha')
  await user.type(screen.getByLabelText('Last name'), 'Rao')
  await user.type(screen.getByLabelText('Email'), 'asha@school.in')
  await user.type(screen.getByLabelText('Username'), 'asha')
  await user.type(document.querySelector<HTMLInputElement>('input[type=password]')!, 'password123')
}

describe('sign-up with verification codes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    api.getConfig.mockResolvedValue({ verification_required: true, code_length: 6, code_expires_in: 600, resend_after: 60 })
    api.requestCode.mockResolvedValue({ expires_in: 600, resend_after: 60 })
    api.confirmCode.mockImplementation((channel) => Promise.resolve(`${channel}-token`))
    api.signup.mockResolvedValue({ organization: { id: '1', name: 'Org', slug: 'org' } } as never)
  })

  it('asks for a mobile number and blocks Continue until both are verified', async () => {
    const user = userEvent.setup()
    renderWizard()
    await fillAccount(user)
    expect(await screen.findByLabelText('Mobile number')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /continue/i }))
    expect(screen.getByText('Please verify your email address')).toBeTruthy()
    expect(screen.queryByLabelText('Organization name')).toBeNull()                       // still on the account step
  })

  it('verifies the email and the mobile, moves on, and sends the phone and both proofs when signing up', async () => {
    const user = userEvent.setup()
    renderWizard()
    await fillAccount(user)
    await user.type(await screen.findByLabelText('Mobile number'), '98765 43210')
    await user.click(screen.getByRole('button', { name: /send a code to verify your email/i }))
    await user.type(await screen.findByLabelText('Email verification code'), '111111')
    await user.click(screen.getByRole('button', { name: 'Verify' }))
    await screen.findByTestId('verified-email')
    await user.click(screen.getByRole('button', { name: /send a code to verify your mobile/i }))
    await user.type(await screen.findByLabelText('Mobile verification code'), '222222')
    await user.click(screen.getByRole('button', { name: 'Verify' }))
    await screen.findByTestId('verified-phone')
    expect(api.requestCode).toHaveBeenNthCalledWith(1, 'email', 'asha@school.in')
    expect(api.requestCode).toHaveBeenNthCalledWith(2, 'phone', '9876543210')

    await user.click(screen.getByRole('button', { name: /continue/i }))
    const boxes = screen.getAllByRole('textbox')
    for (const [i, v] of ['Org', 'org', 'School', '1 Road', 'Pune', 'MH', '411001'].entries()) {
      await user.clear(boxes[i])
      await user.type(boxes[i], v)
    }
    await user.click(screen.getByRole('button', { name: /continue/i }))
    for (let i = 0; i < 3; i++) {
      const next = screen.queryByRole('button', { name: /continue|complete|create|finish/i })
      if (next) { await user.click(next) }
    }
    await waitFor(() => expect(api.signup).toHaveBeenCalled())
    expect(api.signup).toHaveBeenCalledWith(expect.objectContaining({
      phone: '9876543210', email_verification: 'email-token', phone_verification: 'phone-token',
    }))
  })

  it('does not ask for any of this when the server has verification switched off', async () => {
    api.getConfig.mockResolvedValue({ verification_required: false, code_length: 6, code_expires_in: 600, resend_after: 60 })
    const user = userEvent.setup()
    renderWizard()
    await fillAccount(user)
    expect(screen.queryByLabelText('Mobile number')).toBeNull()
    expect(screen.queryByRole('button', { name: /send a code/i })).toBeNull()
  })

  it('works as before when the settings cannot be read', async () => {
    api.getConfig.mockRejectedValue(new Error('offline'))
    const user = userEvent.setup()
    renderWizard()
    await fillAccount(user)
    expect(screen.queryByLabelText('Mobile number')).toBeNull()
  })
})
