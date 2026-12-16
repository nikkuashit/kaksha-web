import { describe, it, expect, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { PricePreview } from './PricePreview'
import { API, CONFIG, MODULES, TIERS, quoteFor, renderWithClient } from './pricingTestData'

beforeEach(() => localStorage.setItem('token', 't'))

describe('PricePreview', () => {
  it('posts the chosen inputs and renders the API quote (the API owns the maths)', async () => {
    const bodies: Record<string, unknown>[] = []
    server.use(http.post(`${API}/tenants/pricing/preview/`, async ({ request }) => {
      bodies.push((await request.json()) as Record<string, unknown>)
      return HttpResponse.json(quoteFor(250))
    }))
    const user = userEvent.setup()
    renderWithClient(<PricePreview config={CONFIG} modules={MODULES} tiers={TIERS} />)
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0))
    expect(bodies[0]).toMatchObject({ students: 100, modules: ['hr', 'transport'], tier: null, annual: false })

    await user.selectOptions(screen.getByLabelText('Notification plan'), 'standard')
    await user.click(screen.getByRole('checkbox', { name: 'HR and payroll' }))
    await waitFor(() => expect(bodies[bodies.length - 1]).toMatchObject({ tier: 'standard', modules: ['transport'] }))
    expect((await screen.findByTestId('quote-total')).textContent).toBe('₹2,550.00')
  })

  it('falls back to the local helper, with the same golden numbers, when the API is unreachable', async () => {
    server.use(http.post(`${API}/tenants/pricing/preview/`, () => HttpResponse.error()))
    renderWithClient(<PricePreview config={{ ...CONFIG, gst_cap: null }} modules={[]} tiers={TIERS} />)
    expect(await screen.findByText(/Could not reach the server/)).toBeTruthy()
    // 100 students x Rs 10 = 1000, GST 18% uncapped = 180
    expect(screen.getByTestId('quote-total').textContent).toBe('₹1,180.00')
  })

  it('keeps the student count within bounds', async () => {
    server.use(http.post(`${API}/tenants/pricing/preview/`, () => HttpResponse.json(quoteFor(0))))
    const user = userEvent.setup()
    renderWithClient(<PricePreview config={CONFIG} modules={MODULES} tiers={TIERS} />)
    const box = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Number of students' })
    await user.clear(box)
    await user.type(box, '999999')
    expect(Number(box.value)).toBeLessThanOrEqual(100000)
  })
})
