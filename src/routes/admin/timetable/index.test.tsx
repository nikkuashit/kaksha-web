import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Route } from './index'

vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<typeof import('@tanstack/react-router')>()),
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}))
vi.mock('../../../components/layouts/AdminLayout', () => ({ AdminLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }))
vi.mock('../../../hooks/useTimetable', () => ({
  useTimetableTemplates: () => ({ data: [{ is_active: true }, { is_active: false }], isLoading: false }),
  usePeriods: () => ({ data: [{}, {}, {}], isLoading: false }),
  useSubstitutions: () => ({ data: { results: [{}] }, isLoading: false }),
}))

describe('admin timetable dashboard', () => {
  it('labels its four stats cards', () => {
    const Page = Route.options.component as React.ComponentType
    render(<Page />)
    for (const label of ['Total Templates', 'Active Templates', 'Class Periods']) {
      expect(screen.getByText(label)).toBeTruthy()
    }
    // 'Pending Substitutions' also appears elsewhere; check the card via its caption
    expect(screen.getByText('Awaiting approval').previousElementSibling?.textContent).toBe('Pending Substitutions')
  })
})
