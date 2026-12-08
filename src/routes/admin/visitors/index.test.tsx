import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Route } from './index'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('axios', () => ({ default: { get: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<typeof import('@tanstack/react-router')>()),
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}))
vi.mock('../../../components/layouts/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }))

describe('admin visitors dashboard', () => {
  it('labels its four stats cards', async () => {
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    for (const label of ['Total Today', 'Currently Inside', 'Checked Out', 'Expected']) {
      expect((await screen.findAllByText(label)).length).toBeGreaterThan(0)
    }
  })
})
