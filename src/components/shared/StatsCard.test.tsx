import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Book } from 'lucide-react'
import { StatsCard } from './StatsCard'

describe('StatsCard', () => {
  it('renders label, value and description', () => {
    render(<StatsCard icon={Book} label="Total Books" value={12} description="in catalogue" />)
    expect(screen.getByText('Total Books')).toBeTruthy()
    expect(screen.getByText('12')).toBeTruthy()
    expect(screen.getByText('in catalogue')).toBeTruthy()
  })

  it('applies the variant colours to the icon and lets explicit colours win', () => {
    const { container, rerender } = render(<StatsCard icon={Book} label="x" value={1} variant="error" />)
    expect(container.querySelector('.bg-red-100.p-2')).not.toBeNull()
    rerender(<StatsCard icon={Book} label="x" value={1} variant="error" iconBgColor="bg-teal-100" />)
    expect(container.querySelector('.bg-teal-100')).not.toBeNull()
  })

  it('shows a placeholder instead of the value while loading', () => {
    render(<StatsCard icon={Book} label="Loading card" value={99} loading />)
    expect(screen.getByTestId('stats-card-loading')).toBeTruthy()
    expect(screen.queryByText('99')).toBeNull()
    expect(screen.getByText('Loading card')).toBeTruthy()
  })
})
