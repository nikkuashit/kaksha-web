import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorState } from './error-state'

describe('ErrorState', () => {
  it('has alert role, hides detail, retries', async () => {
    const onRetry = vi.fn()
    const user = userEvent.setup()
    render(<ErrorState detail="HTTP 500 boom" onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.queryByText('HTTP 500 boom')).toBeNull()
    await user.click(screen.getByText('Show details'))
    expect(screen.getByText('HTTP 500 boom')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(onRetry).toHaveBeenCalled()
  })
})
