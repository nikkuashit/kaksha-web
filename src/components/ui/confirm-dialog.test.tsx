import { describe, it, expect } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useConfirm } from './confirm-dialog'

function Harness({ onResult }: { onResult: (v: unknown) => void }) {
  const { confirm, confirmWithReason, dialog } = useConfirm()
  return (
    <>
      <button onClick={async () => onResult(await confirm({ title: 'Approve?', description: 'Cannot be undone.', confirmLabel: 'Approve' }))}>go</button>
      <button onClick={async () => onResult(await confirmWithReason({ title: 'Reject?', description: 'x', reasonLabel: 'Reason', confirmLabel: 'Reject' }))}>reason</button>
      {dialog}
    </>
  )
}

describe('useConfirm', () => {
  it('resolves true on confirm and false on cancel', async () => {
    const results: unknown[] = []
    const user = userEvent.setup()
    render(<Harness onResult={(v) => results.push(v)} />)
    await user.click(screen.getByText('go'))
    expect(screen.getByText('Cannot be undone.')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(results).toEqual([true]))
    await user.click(screen.getByText('go'))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(results).toEqual([true, false]))
  })
  it('requires a reason', async () => {
    const results: unknown[] = []
    const user = userEvent.setup()
    render(<Harness onResult={(v) => results.push(v)} />)
    await user.click(screen.getByText('reason'))
    expect((screen.getByRole('button', { name: 'Reject' }) as HTMLButtonElement).disabled).toBe(true)
    await user.type(screen.getByLabelText(/Reason/), ' too late ')
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    await waitFor(() => expect(results).toEqual(['too late']))
  })
})
