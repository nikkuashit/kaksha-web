import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BarChart3 } from 'lucide-react'
import { PageHeader } from './PageHeader'

describe('PageHeader', () => {
  it('renders title, description, actions and the optional icon inside the heading', () => {
    const { container } = render(
      <PageHeader title="Exam Analytics" description="Insights" icon={BarChart3}>
        <button>Go</button>
      </PageHeader>,
    )
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(h1.textContent).toBe('Exam Analytics')
    expect(h1.querySelector('svg')).not.toBeNull()
    expect(screen.getByText('Insights')).toBeTruthy()
    expect(screen.getByText('Go')).toBeTruthy()
    expect(container.querySelectorAll('svg').length).toBe(1)
  })

  it('has no icon unless one is passed', () => {
    render(<PageHeader title="Plain" />)
    expect(screen.getByRole('heading', { level: 1 }).querySelector('svg')).toBeNull()
  })
})
