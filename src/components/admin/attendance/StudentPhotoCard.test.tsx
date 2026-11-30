import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StudentPhotoCard } from './StudentPhotoCard'

describe('StudentPhotoCard', () => {
  it('is a button with aria-pressed and visible status text', () => {
    render(
      <StudentPhotoCard studentId="1" studentName="Asha Rao" rollNumber="7" status="present" onTap={vi.fn()} onLongPress={vi.fn()} />,
    )
    const btn = screen.getByRole('button')
    expect(btn.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('Present')).toBeTruthy()
  })

  it('toggles with the keyboard', async () => {
    const onTap = vi.fn()
    const user = userEvent.setup()
    render(
      <StudentPhotoCard studentId="1" studentName="Asha Rao" rollNumber="7" status="present" onTap={onTap} onLongPress={vi.fn()} />,
    )
    await user.tab()
    await user.keyboard('{Enter}')
    expect(onTap).toHaveBeenCalledWith('absent')
  })

  it('shows Absent text and opens leave options with L', async () => {
    const onLongPress = vi.fn()
    const user = userEvent.setup()
    render(
      <StudentPhotoCard studentId="1" studentName="Asha Rao" rollNumber="7" status="absent" onTap={vi.fn()} onLongPress={onLongPress} />,
    )
    expect(screen.getByText('Absent')).toBeTruthy()
    await user.tab()
    await user.keyboard('l')
    expect(onLongPress).toHaveBeenCalled()
  })
})
