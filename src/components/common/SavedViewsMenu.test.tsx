/* eslint-disable @typescript-eslint/unbound-method */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/lib/i18n'
import { SavedViewsMenu } from './SavedViewsMenu'
import { prefsApi } from '../../services/api/prefsApi'
import { apiError } from '../identity/identityTestUtils'

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('sonner', () => ({ toast }))
vi.mock('../../services/api/prefsApi', () => ({
  prefsApi: { savedViews: vi.fn(), createSavedView: vi.fn(), renameSavedView: vi.fn(), deleteSavedView: vi.fn() },
}))
const api = vi.mocked(prefsApi)
const VIEW = { id: 'v1', screen: 'students' as const, name: 'Class 5 active', params: { status: 'active', section: 's5' } }

async function open(current: Record<string, string> = { status: 'active' }, onApply = vi.fn()) {
  const user = userEvent.setup()
  render(<SavedViewsMenu screen="students" current={current} onApply={onApply} />)
  await user.click(screen.getByRole('button', { name: 'Saved views' }))
  return { user, onApply }
}

describe('SavedViewsMenu', () => {
  beforeEach(() => { vi.clearAllMocks(); api.savedViews.mockResolvedValue([VIEW]) })

  it('lists the person\'s views and applies one with its filters, then closes', async () => {
    const { user, onApply } = await open()
    await user.click(await screen.findByRole('button', { name: 'Class 5 active' }))
    expect(onApply).toHaveBeenCalledWith({ status: 'active', section: 's5' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(api.savedViews).toHaveBeenCalledWith('students')
  })

  it('saves the filters on screen under a name, and keeps the list sorted', async () => {
    api.createSavedView.mockResolvedValue({ id: 'v0', screen: 'students', name: 'Alpha', params: { status: 'active' } })
    const { user } = await open({ status: 'active' })
    await screen.findByTestId('saved-view')
    const save = screen.getByRole('button', { name: 'Save view' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)                                          // a name is needed first
    await user.type(screen.getByLabelText('Save the filters on screen as a view'), 'Alpha')
    await user.click(save)
    await waitFor(() => expect(api.createSavedView).toHaveBeenCalledWith('students', 'Alpha', { status: 'active' }))
    await waitFor(() => expect(screen.getAllByTestId('saved-view').map((e) => e.textContent)).toEqual(['Alpha', 'Class 5 active'].map((n) => expect.stringContaining(n)) as unknown as string[]))
    expect(toast.success).toHaveBeenCalledWith('View saved.')
  })

  it('refuses to save with no filter set and says what to do', async () => {
    await open({})
    await screen.findByTestId('saved-view')
    expect(screen.getByText('Set at least one filter first, then save it.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Save view' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it("shows the server's reason (a duplicate name)", async () => {
    api.createSavedView.mockRejectedValue(apiError(400, { name: ['You already have a view with this name.'] }))
    const { user } = await open()
    await screen.findByTestId('saved-view')
    await user.type(screen.getByLabelText('Save the filters on screen as a view'), 'Class 5 active')
    await user.click(screen.getByRole('button', { name: 'Save view' }))
    expect((await screen.findByRole('alert')).textContent).toBe('You already have a view with this name.')
  })

  it('renames and removes a view', async () => {
    api.renameSavedView.mockResolvedValue({ ...VIEW, name: 'Fifth class' })
    api.deleteSavedView.mockResolvedValue(undefined)
    const { user } = await open()
    const row = await screen.findByTestId('saved-view')
    await user.click(within(row).getByRole('button', { name: 'Rename Class 5 active' }))
    const input = screen.getByLabelText('New name')
    await user.clear(input)
    await user.type(input, 'Fifth class')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(api.renameSavedView).toHaveBeenCalledWith('v1', 'Fifth class'))
    expect(await screen.findByRole('button', { name: 'Fifth class' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Remove Fifth class' }))
    await waitFor(() => expect(api.deleteSavedView).toHaveBeenCalledWith('v1'))
    expect(await screen.findByText('You have no saved views here yet.')).toBeTruthy()
  })

  it('says so when the views cannot be loaded', async () => {
    api.savedViews.mockRejectedValue(new Error('x'))
    await open()
    expect((await screen.findByRole('alert')).textContent).toBe('Could not load your saved views.')
  })
})
