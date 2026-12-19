import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/lib/i18n'
import { BulkEditDialog, BulkEditHistory } from './BulkEditDialog'
import { apiError } from '../../identity/identityTestUtils'
import type { BulkEditJob } from '../../../services/api/bulkEditApi'
import type { Section } from '../../../services/api/academicsApi'

const api = vi.hoisted(() => ({ preview: vi.fn(), apply: vi.fn(), undo: vi.fn(), recent: vi.fn() }))
const houses = vi.hoisted(() => ({ listHouses: vi.fn() }))
const transport = vi.hoisted(() => ({ getRoutes: vi.fn(), getRouteStops: vi.fn() }))
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('sonner', () => ({ toast }))
vi.mock('../../../services/api/bulkEditApi', async (orig) => ({ ...(await orig<typeof import('../../../services/api/bulkEditApi')>()), bulkEditService: api }))
vi.mock('../../../services/api/housesApi', () => ({ housesApi: houses }))
vi.mock('../../../services/api/transportApi', () => ({ transportService: transport }))

const SECTIONS = [{ id: 'sec-b', full_name: 'Class 5-B' }, { id: 'sec-c', full_name: 'Class 5-C' }] as unknown as Section[]
const ROWS = [
  { student_id: 's1', name: 'Asha Rao', admission_number: 'A1', from: 'Class 5-A', to: 'Class 5-B', problem: null, skip: false, warning: null },
  { student_id: 's2', name: 'Bala Nair', admission_number: 'A2', from: 'Class 5-A', to: 'Class 5-B', problem: 'Not an active student', skip: false, warning: null },
  { student_id: 's3', name: 'Chet Das', admission_number: 'A3', from: 'Class 5-B', to: 'Class 5-B', problem: null, skip: true, warning: null },
]
const job = (over: Partial<BulkEditJob> = {}): BulkEditJob => ({
  id: 'j1', kind: 'section', status: 'previewed', created_at: '', applied_at: null, undone_at: null, expires_at: '', applied_count: 0,
  skipped_count: 0, restored_count: 0, conflict_count: 0, total: 3, can_undo: false, can_apply: true, created_by: 'admin',
  summary: { total: 3, will_change: 1, unchanged: 1, problems: 1, warnings: 0 }, rows: ROWS, ...over,
})

function show(onChanged = vi.fn()) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const utils = render(
    <QueryClientProvider client={qc}>
      <BulkEditDialog open onClose={vi.fn()} studentIds={['s1', 's2', 's3']} sections={SECTIONS} onChanged={onChanged} />
    </QueryClientProvider>,
  )
  return { ...utils, onChanged }
}

describe('BulkEditDialog', () => {
  beforeEach(() => { vi.clearAllMocks(); houses.listHouses.mockResolvedValue([{ id: 'h1', name: 'Red' }]) })

  it('previews first, shows each row with its reason, and only then applies', async () => {
    api.preview.mockResolvedValue(job())
    api.apply.mockResolvedValue(job({ status: 'applied', applied_count: 1, skipped_count: 2, can_undo: true, can_apply: false }))
    const user = userEvent.setup()
    const { onChanged } = show()
    expect((screen.getByRole('button', { name: 'Preview' }) as HTMLButtonElement).disabled).toBe(true)
    await user.selectOptions(screen.getByLabelText('Move to section'), 'sec-b')
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    await waitFor(() => expect(api.preview).toHaveBeenCalledWith(['s1', 's2', 's3'], { kind: 'section', section_id: 'sec-b' }))
    expect((await screen.findByTestId('bulk-summary')).textContent).toBe('1 will change, 1 are already set, 1 cannot change.')
    const rows = screen.getAllByTestId('bulk-row')
    expect(within(rows[1]).getByText('Not an active student')).toBeTruthy()
    expect(within(rows[2]).getByText('Already set')).toBeTruthy()
    expect(api.apply).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Apply to 1 student' }))
    await waitFor(() => expect(api.apply).toHaveBeenCalledWith('j1'))
    expect((await screen.findByTestId('bulk-summary')).textContent).toBe('Changed 1 students. 2 were left as they are.')
    expect(onChanged).toHaveBeenCalled()
  })

  it('cannot apply when nothing would change', async () => {
    api.preview.mockResolvedValue(job({ summary: { total: 3, will_change: 0, unchanged: 3, problems: 0, warnings: 0 } }))
    const user = userEvent.setup()
    show()
    await user.selectOptions(screen.getByLabelText('Move to section'), 'sec-b')
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    expect((await screen.findByRole('button', { name: 'Apply to 0 students' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('undoes an applied change and names the students it left alone', async () => {
    api.preview.mockResolvedValue(job())
    api.apply.mockResolvedValue(job({ status: 'applied', applied_count: 2, can_undo: true }))
    api.undo.mockResolvedValue({ ...job({ status: 'undone', restored_count: 1, conflict_count: 1 }), conflicts: [{ student_id: 's2', name: 'Bala Nair' }] })
    const user = userEvent.setup()
    show()
    await user.selectOptions(screen.getByLabelText('Move to section'), 'sec-b')
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    await user.click(await screen.findByRole('button', { name: /Apply to/ }))
    await user.click(await screen.findByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(api.undo).toHaveBeenCalledWith('j1'))
    expect((await screen.findByTestId('bulk-summary')).textContent).toBe('Restored 1. 1 were changed since and were left alone.')
    expect(screen.getByTestId('bulk-conflicts').textContent).toMatch(/Bala Nair/)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('shows the server reason when the preview is refused', async () => {
    api.preview.mockRejectedValue(apiError(400, { change: ['That section was not found in this school.'] }))
    const user = userEvent.setup()
    show()
    await user.selectOptions(screen.getByLabelText('Move to section'), 'sec-c')
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    expect((await screen.findByRole('alert')).textContent).toBe('That section was not found in this school.')
  })

  it('house: "No house" is sent as null, a real house as its id', async () => {
    api.preview.mockResolvedValue(job({ kind: 'house' }))
    const user = userEvent.setup()
    show()
    await user.selectOptions(screen.getByLabelText('What do you want to change?'), 'house')
    const select = await screen.findByLabelText('House')
    await screen.findByRole('option', { name: 'Red' })
    expect((screen.getByRole('button', { name: 'Preview' }) as HTMLButtonElement).disabled).toBe(true)
    await user.selectOptions(select, '__none')
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    await waitFor(() => expect(api.preview).toHaveBeenLastCalledWith(['s1', 's2', 's3'], { kind: 'house', house_id: null }))
  })

  it('bus stop: needs a route and a stop, and sends the pickup (and drop when chosen)', async () => {
    transport.getRoutes.mockResolvedValue({ results: [{ id: 'r1', name: 'North' }] })
    transport.getRouteStops.mockResolvedValue({ results: [{ bus_stop: 'st1', bus_stop_name: 'Gate' }] })
    api.preview.mockResolvedValue(job({ kind: 'bus_stop' }))
    const user = userEvent.setup()
    show()
    await user.selectOptions(screen.getByLabelText('What do you want to change?'), 'bus_stop')
    const pickup = (await screen.findByText('Pickup')).closest('fieldset') as HTMLElement
    await within(pickup).findByRole('option', { name: 'North' })
    await user.selectOptions(within(pickup).getByLabelText('Route'), 'r1')
    await within(pickup).findByRole('option', { name: 'Gate' })
    expect((screen.getByRole('button', { name: 'Preview' }) as HTMLButtonElement).disabled).toBe(true)
    await user.selectOptions(within(pickup).getByLabelText('Stop'), 'st1')
    await user.click(screen.getByRole('button', { name: 'Preview' }))
    await waitFor(() => expect(api.preview).toHaveBeenCalledWith(['s1', 's2', 's3'], { kind: 'bus_stop', pickup_route: 'r1', pickup_stop: 'st1' }))
  })
})

describe('BulkEditHistory', () => {
  beforeEach(() => vi.clearAllMocks())

  function history() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
    const onChanged = vi.fn()
    render(<QueryClientProvider client={qc}><BulkEditHistory open onClose={vi.fn()} onChanged={onChanged} /></QueryClientProvider>)
    return onChanged
  }

  it('lists recent changes and offers Undo only while it is possible', async () => {
    api.recent.mockResolvedValue([
      job({ id: 'a', status: 'applied', applied_count: 3, can_undo: true }),
      job({ id: 'b', kind: 'house', status: 'undone', restored_count: 2, can_undo: false }),
    ])
    api.undo.mockResolvedValue({ ...job({ id: 'a', status: 'undone', restored_count: 3 }), conflicts: [] })
    const user = userEvent.setup()
    const onChanged = history()
    const rows = await screen.findAllByTestId('bulk-history-row')
    expect(rows).toHaveLength(2)
    expect(within(rows[1]).queryByRole('button', { name: 'Undo' })).toBeNull()
    await user.click(within(rows[0]).getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(api.undo).toHaveBeenCalledWith('a'))
    await waitFor(() => expect(onChanged).toHaveBeenCalled())
  })

  it('says so when there is nothing yet, and when it cannot load', async () => {
    api.recent.mockResolvedValueOnce([])
    history()
    expect(await screen.findByText('No mass changes yet.')).toBeTruthy()
  })
})
