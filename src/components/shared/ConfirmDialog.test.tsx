import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ConfirmDialog } from './ConfirmDialog'

const base = { isOpen: true, onClose: vi.fn(), onConfirm: vi.fn(), title: 'Import into your school?', message: 'Nothing will be deleted.' }

describe('ConfirmDialog accessibility', () => {
  it('is a labelled, modal dialog (alertdialog for destructive variants)', () => {
    const { rerender } = render(<ConfirmDialog {...base} variant="info" />)
    const info = screen.getByRole('dialog', { name: 'Import into your school?' })
    expect(info.getAttribute('aria-modal')).toBe('true')
    expect(info.getAttribute('aria-describedby')).toBeTruthy()
    rerender(<ConfirmDialog {...base} variant="danger" />)
    expect(screen.getByRole('alertdialog', { name: 'Import into your school?' })).toBeTruthy()
  })

  it('renders nothing when closed', () => {
    render(<ConfirmDialog {...base} isOpen={false} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes on Escape unless it is busy', () => {
    const onClose = vi.fn()
    const { rerender } = render(<ConfirmDialog {...base} onClose={onClose} />)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    rerender(<ConfirmDialog {...base} onClose={onClose} isLoading />)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('calls onConfirm and onClose from the buttons', () => {
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    render(<ConfirmDialog {...base} onConfirm={onConfirm} onClose={onClose} confirmText="Import now" cancelText="Cancel" />)
    fireEvent.click(screen.getByRole('button', { name: 'Import now' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
