import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Route } from './index'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
// Render the layout's title the way the real layout does so the page title is verified too.
vi.mock('../../../components/layouts/AdminLayout', () => ({
  AdminLayout: ({ children, title }: { children: ReactNode; title?: string }) => <div><h1>{title}</h1>{children}</div>,
}))
vi.mock('../../../services/api/libraryApi', () => ({
  libraryService: {
    getDashboardStats: vi.fn().mockResolvedValue({
      total_books: 11, total_copies: 22, available_copies: 33, issued_copies: 44,
      active_issues: 55, overdue_issues: 66, pending_reservations: 77, unpaid_fines: '88.00',
    }),
  },
}))

describe('admin library dashboard', () => {
  it('labels all eight stats cards', async () => {
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    for (const label of ['Total Books', 'Total Copies', 'Available Copies', 'Issued Copies', 'Active Issues', 'Overdue Books', 'Pending Reservations', 'Unpaid Fines']) {
      expect(await screen.findByText(label)).toBeTruthy()
    }
    expect(screen.getByText('66')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Library Dashboard' })).toBeTruthy()
  })
})
