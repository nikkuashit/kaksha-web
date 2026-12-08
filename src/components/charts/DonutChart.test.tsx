import { describe, it, expect } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { DonutChart } from './DonutChart'

const data = [
  { label: 'Paid', value: 750 },
  { label: 'Due', value: 250 },
]

describe('DonutChart', () => {
  it('draws percentage labels on the slices when showLabels is set', () => {
    const { container } = render(<DonutChart data={data} width={400} height={300} showLabels />)
    const texts = Array.from(container.querySelectorAll('svg text')).map((t) => t.textContent)
    expect(texts).toContain('75.0%')
    expect(texts).toContain('25.0%')
  })

  it('draws no slice labels by default', () => {
    const { container } = render(<DonutChart data={data} width={400} height={300} />)
    expect(Array.from(container.querySelectorAll('svg text')).map((t) => t.textContent)).not.toContain('75.0%')
  })

  it('formats the tooltip value with formatValue', () => {
    const { container, getByText } = render(
      <DonutChart data={data} width={400} height={300} formatValue={(v) => `Rs ${v}.00`} />,
    )
    fireEvent.mouseOver(container.querySelector('svg path')!)
    expect(getByText('Value: Rs 750.00')).toBeTruthy()
  })

  it('shows the raw value in the tooltip without formatValue', () => {
    const { container, getByText } = render(<DonutChart data={data} width={400} height={300} />)
    fireEvent.mouseOver(container.querySelector('svg path')!)
    expect(getByText('Value: 750')).toBeTruthy()
  })
})
