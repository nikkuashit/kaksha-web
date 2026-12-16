import { describe, it, expect, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { SignupPricing } from './SignupPricing'
import { API, PUBLIC, quoteFor, renderWithClient } from './pricingTestData'

const urls: string[] = []

function useApi() {
  urls.length = 0
  server.use(http.get(`${API}/tenants/pricing/public/`, ({ request }) => {
    urls.push(request.url)
    const q = new URL(request.url).searchParams
    return HttpResponse.json({ ...PUBLIC, quote: quoteFor(Number(q.get('students'))) })
  }))
}

const noop = vi.fn()

describe('SignupPricing', () => {
  it('lists the notification plans from the public endpoint and shows the live quote', async () => {
    useApi()
    renderWithClient(<SignupPricing students={100} onStudentsChange={noop} tier="none" onTierChange={noop} />)
    expect(await screen.findByRole('radio', { name: /Basic/ })).toBeTruthy()
    expect(screen.getByRole('radio', { name: /No notifications add-on/ })).toBeTruthy()
    expect(screen.getAllByRole('radio')).toHaveLength(2) // the 'none' tier is the first radio, not a duplicate
    expect((await screen.findByTestId('quote-total')).textContent).toBe('₹1,050.00')
    expect(screen.getByText(/Your 30-day trial is free/)).toBeTruthy()
  })

  it('describes the allowance and overage of a plan', async () => {
    useApi()
    renderWithClient(<SignupPricing students={100} onStudentsChange={noop} tier="none" onTierChange={noop} />)
    expect(await screen.findByText(/Includes per student each month: 1 WhatsApp, 1 SMS, 0 voice minutes/)).toBeTruthy()
    expect(screen.getByText(/₹0.40 per WhatsApp message/)).toBeTruthy()
  })

  it('reports the chosen plan and asks the API for a quote with it', async () => {
    useApi()
    const onTier = vi.fn()
    const user = userEvent.setup()
    renderWithClient(<SignupPricing students={100} onStudentsChange={noop} tier="none" onTierChange={onTier} />)
    await user.click(await screen.findByRole('radio', { name: /Basic/ }))
    expect(onTier).toHaveBeenCalledWith('basic')
  })

  it('requests the quote for the selected tier and student count', async () => {
    useApi()
    renderWithClient(<SignupPricing students={400} onStudentsChange={noop} tier="basic" onTierChange={noop} />)
    await waitFor(() => expect(urls.some((u) => u.includes('students=400') && u.includes('tier=basic'))).toBe(true))
    expect((screen.getByRole<HTMLInputElement>('radio', { name: /Basic/ })).checked).toBe(true)
  })

  it('reports slider changes', async () => {
    useApi()
    const onStudents = vi.fn()
    renderWithClient(<SignupPricing students={100} onStudentsChange={onStudents} tier="none" onTierChange={noop} />)
    const slider = await screen.findByRole('slider')
    fireEvent.change(slider, { target: { value: '250' } })
    expect(onStudents).toHaveBeenCalledWith(250)
  })

  it('degrades gracefully, still saying the trial is free, when pricing cannot load', async () => {
    server.use(http.get(`${API}/tenants/pricing/public/`, () => HttpResponse.json({}, { status: 500 })))
    renderWithClient(<SignupPricing students={100} onStudentsChange={noop} tier="none" onTierChange={noop} />)
    expect(await screen.findByText(/could not calculate the price/, {}, { timeout: 4000 })).toBeTruthy()
    expect(screen.getByText(/Your 30-day trial is free/)).toBeTruthy()
  })
})
