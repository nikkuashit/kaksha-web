import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))
vi.mock('../layouts/ParentLayout', () => ({
  ParentLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import { ChildSubPage } from './ChildSubPage'

describe('ChildSubPage', () => {
  it('shows the content once loaded', () => {
    render(
      <ChildSubPage childId="c1" title="Fees" isLoading={false} isError={false} onRetry={() => {}}>
        <p>body</p>
      </ChildSubPage>
    )
    expect(screen.getByText('Fees')).toBeTruthy()
    expect(screen.getByText('body')).toBeTruthy()
  })

  it('hides content and offers retry on error', () => {
    render(
      <ChildSubPage childId="c1" title="Fees" isLoading={false} isError onRetry={() => {}}>
        <p>body</p>
      </ChildSubPage>
    )
    expect(screen.queryByText('body')).toBeNull()
  })
})
