import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Route } from './bus-tracking'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('axios', () => ({ default: { get } }))
// Same contract as the real layout: it renders title / description / actions above the children.
vi.mock('../../components/layouts/AdminLayout', () => ({
  AdminLayout: ({ children, title, actions }: { children: ReactNode; title?: string; actions?: ReactNode }) => (
    <div><h1>{title}</h1>{actions}{children}</div>
  ),
}))

describe('admin bus tracking', () => {
  get.mockResolvedValue({ data: { active_buses: [], total_count: 0, last_updated: '' } })
  it('passes the auto-refresh toggle and Refresh button through the layout actions', async () => {
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    expect(screen.getByRole('heading', { name: 'Bus Tracking' })).toBeTruthy()
    expect(screen.getByLabelText(/Auto-refresh/)).toBeTruthy()
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByText('Refresh'))
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
  })
})
