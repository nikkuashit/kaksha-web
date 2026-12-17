import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import '@/lib/i18n'
import { studentLeaveApi } from '@/services/api/studentLeaveApi'
import { PendingLeaveBadge } from './PendingLeaveBadge'
import { wrap } from './testUtils'

describe('PendingLeaveBadge', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows the pending count', async () => {
    const spy = vi.spyOn(studentLeaveApi, 'pendingCount').mockResolvedValue(3)
    wrap(<PendingLeaveBadge />)
    expect((await screen.findByTestId('pending-leave-badge')).textContent).toBe('3')
    expect(spy).toHaveBeenCalled()
  })

  it('caps big numbers', async () => {
    vi.spyOn(studentLeaveApi, 'pendingCount').mockResolvedValue(120)
    wrap(<PendingLeaveBadge />)
    expect((await screen.findByTestId('pending-leave-badge')).textContent).toBe('99+')
  })

  it('renders nothing for zero or on error', async () => {
    const spy = vi.spyOn(studentLeaveApi, 'pendingCount').mockResolvedValue(0)
    const { container, unmount } = wrap(<PendingLeaveBadge />)
    await waitFor(() => expect(spy).toHaveBeenCalled())
    await waitFor(() => expect(container.textContent).toBe(''))
    unmount()
    const failing = vi.spyOn(studentLeaveApi, 'pendingCount').mockRejectedValue(new Error('403'))
    const second = wrap(<PendingLeaveBadge />)
    await waitFor(() => expect(failing).toHaveBeenCalled())
    await waitFor(() => expect(second.container.textContent).toBe(''))
  })
})
