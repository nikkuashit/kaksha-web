/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { signupService } from '../services/api/signupApi'
import { Route } from './signup'

vi.mock('../services/api/signupApi', () => ({ signupService: { signup: vi.fn(), demoLogin: vi.fn() } }))
vi.mock('../services/api/pricingApi', () => ({
  pricingService: { getPublicPricing: vi.fn().mockResolvedValue({ tiers: [], modules: [] }) },
}))
vi.mock('../services/api/authService', () => ({ storeAuthResponse: vi.fn() }))
vi.mock('../lib/demo', () => ({ startDemoSession: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@tanstack/react-router', async (orig) => {
  const actual = await orig<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
  }
})

const signup = vi.mocked(signupService.signup)

async function toDetails(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByText(/skip the demo/i))
  const boxes = screen.getAllByRole('textbox')
  // first, last, email, username
  await user.type(boxes[0], 'Asha')
  await user.type(boxes[1], 'Rao')
  await user.type(boxes[2], 'a@b.co')
  await user.type(boxes[3], 'asha')
  await user.type(document.querySelector<HTMLInputElement>('input[type=password]')!, 'password123')
  await user.click(screen.getByRole('button', { name: /continue/i }))
  const d = screen.getAllByRole('textbox')
  for (const [i, v] of ['Org', 'org', 'School', '1 Road', 'Pune', 'MH', '411001'].entries()) {
    await user.clear(d[i])
    await user.type(d[i], v)
  }
}

describe('signup attendance choice', () => {
  beforeEach(() => vi.resetAllMocks())

  it('defaults to once a day, lets you pick every period, and sends it in the payload', async () => {
    signup.mockResolvedValue({ organization: { id: '1', name: 'Org', slug: 'org' } } as never)
    const Page = Route.options.component as React.ComponentType
    const user = userEvent.setup()
    render(<QueryClientProvider client={new QueryClient()}><Page /></QueryClientProvider>)
    await toDetails(user)
    expect(screen.getByText('How will your teachers take attendance?')).toBeTruthy()
    expect(screen.getByText(/change this later in Settings/i)).toBeTruthy()
    expect((screen.getByRole('radio', { name: /once a day/i }) as HTMLInputElement).checked).toBe(true)
    await user.click(screen.getByRole('radio', { name: /every period/i }))
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await user.click(screen.getByRole('button', { name: /continue/i }))
    expect(screen.getByText('Attendance')).toBeTruthy()
    expect(screen.getAllByText('Every period').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: /complete setup/i }))
    await waitFor(() => expect(signup).toHaveBeenCalled())
    expect(signup.mock.calls[0][0].attendance_mode).toBe('period')
  })

  it('sends daily by default', async () => {
    signup.mockResolvedValue({ organization: { id: '1', name: 'Org', slug: 'org' } } as never)
    const Page = Route.options.component as React.ComponentType
    const user = userEvent.setup()
    render(<QueryClientProvider client={new QueryClient()}><Page /></QueryClientProvider>)
    await toDetails(user)
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await user.click(screen.getByRole('button', { name: /continue/i }))
    await user.click(screen.getByRole('button', { name: /complete setup/i }))
    await waitFor(() => expect(signup).toHaveBeenCalled())
    expect(signup.mock.calls[0][0].attendance_mode).toBe('daily')
  })
})
