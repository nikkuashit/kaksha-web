import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from './ConfirmDialog'

const setup = (over = {}) => {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  render(<ConfirmDialog title="Sure?" body="It applies now." confirmLabel="Yes" cancelLabel="No"
    onConfirm={onConfirm} onCancel={onCancel} {...over} />)
  return { onConfirm, onCancel }
}

describe('ConfirmDialog', () => {
  it('is an accessible alert dialog with the safe button focused first', () => {
    setup()
    const dialog = screen.getByRole('alertdialog', { name: 'Sure?' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-describedby')).toBe('confirm-body')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'No' }))
  })

  it('confirms and cancels via the buttons and Escape', async () => {
    const { onConfirm, onCancel } = setup()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Yes' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('cannot be confirmed twice while busy', () => {
    setup({ busy: true })
    expect((screen.getByRole<HTMLButtonElement>('button', { name: 'Yes' })).disabled).toBe(true)
  })
})
