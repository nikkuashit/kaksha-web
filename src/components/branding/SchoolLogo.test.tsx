import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SchoolLogo } from './SchoolLogo'
import { CoverImage } from './CoverImage'

describe('SchoolLogo', () => {
  it('shows the initial letter when there is no logo', () => {
    const { container } = render(<SchoolLogo url={null} name="  greenfield" size={40} />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('G')).toBeTruthy()
    const box = screen.getByText('G')
    expect(box.getAttribute('aria-hidden')).toBe('true')
    expect(box.style.width).toBe('40px')
    expect(box.style.height).toBe('40px')
  })

  it('renders a fixed-size lazy image with alt text', () => {
    render(<SchoolLogo url="https://cdn/l.png" name="Greenfield" size={36} />)
    const img = screen.getByAltText('Greenfield logo') as HTMLImageElement
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(img.getAttribute('width')).toBe('36')
    expect(img.getAttribute('height')).toBe('36')
  })

  it('uses an empty alt when decorative and eager loading when asked', () => {
    const { container } = render(<SchoolLogo url="https://cdn/l.png" name="Greenfield" decorative eager />)
    const img = container.querySelector('img')!
    expect(img.getAttribute('alt')).toBe('')
    expect(img.getAttribute('loading')).toBe('eager')
  })

  it('falls back to the letter when the image fails, and tries again for a new URL', () => {
    const { container, rerender } = render(<SchoolLogo url="https://cdn/a.png" name="Greenfield" />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('G')).toBeTruthy()
    rerender(<SchoolLogo url="https://cdn/b.png" name="Greenfield" />)
    expect(container.querySelector('img[src="https://cdn/b.png"]')).toBeTruthy()
  })
})

describe('CoverImage', () => {
  it('renders nothing without a URL and disappears when it fails to load', () => {
    const { container, rerender } = render(<CoverImage url={null} />)
    expect(container.firstChild).toBeNull()
    rerender(<CoverImage url="https://cdn/c.jpg" />)
    const img = screen.getByTestId('school-cover')
    expect(img.getAttribute('alt')).toBe('')
    expect(img.getAttribute('loading')).toBe('lazy')
    fireEvent.error(img)
    expect(screen.queryByTestId('school-cover')).toBeNull()
  })
})
