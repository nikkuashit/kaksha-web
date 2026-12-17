import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HubPage } from './HubPage'
import { renderWithClient } from '../identity/identityTestUtils'

let mockAuth: { user: { role: string } | null; readOnly: boolean } = { user: { role: 'school_admin' }, readOnly: false }
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => mockAuth }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...rest }: { to: string; children: React.ReactNode }) => <a href={to} {...rest}>{children}</a>,
}))
vi.mock('./HubOverviewTab', () => ({ HubOverviewTab: ({ canEdit }: { canEdit: boolean }) => <div data-testid="tab-overview">{String(canEdit)}</div> }))
vi.mock('./PolicyMatrixTab', () => ({ HubPolicyTab: ({ canEdit }: { canEdit: boolean }) => <div data-testid="tab-rules">{String(canEdit)}</div> }))
vi.mock('./HubHoursTab', () => ({ HubHoursTab: ({ canEdit }: { canEdit: boolean }) => <div data-testid="tab-hours">{String(canEdit)}</div> }))
vi.mock('./CallTasksPanel', () => ({ CallTasksPanel: ({ canReassign }: { canReassign?: boolean }) => <div data-testid="tab-calls">{String(!!canReassign)}</div> }))
vi.mock('./DeliveryLogTab', () => ({ DeliveryLogTab: () => <div data-testid="tab-log" /> }))

describe('HubPage', () => {
  beforeEach(() => { mockAuth = { user: { role: 'school_admin' }, readOnly: false } })

  it('has the five tabs, with Overview first', () => {
    renderWithClient(<HubPage />)
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Overview', 'When we contact parents', 'School hours and rules', 'Call tasks', 'Delivery log',
    ])
    expect(screen.getByRole('heading', { name: 'Alerts & reminders' })).toBeTruthy()
    expect(screen.getByTestId('tab-overview').textContent).toBe('true')
  })

  it('opens each tab, and a school admin may edit and reassign', async () => {
    renderWithClient(<HubPage />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('tab', { name: 'When we contact parents' }))
    expect(screen.getByTestId('tab-rules').textContent).toBe('true')
    await user.click(screen.getByRole('tab', { name: 'School hours and rules' }))
    expect(screen.getByTestId('tab-hours').textContent).toBe('true')
    await user.click(screen.getByRole('tab', { name: 'Call tasks' }))
    expect(screen.getByTestId('tab-calls').textContent).toBe('true')
    await user.click(screen.getByRole('tab', { name: 'Delivery log' }))
    expect(screen.getByTestId('tab-log')).toBeTruthy()
  })

  it('a group viewer (read-only) gets canEdit=false everywhere', async () => {
    mockAuth = { user: { role: 'group_admin' }, readOnly: true }
    renderWithClient(<HubPage />)
    const user = userEvent.setup()
    expect(screen.getByTestId('tab-overview').textContent).toBe('false')
    await user.click(screen.getByRole('tab', { name: 'School hours and rules' }))
    expect(screen.getByTestId('tab-hours').textContent).toBe('false')
    await user.click(screen.getByRole('tab', { name: 'Call tasks' }))
    expect(screen.getByTestId('tab-calls').textContent).toBe('false')
  })

  it('a group owner acting in a school can edit', () => {
    mockAuth = { user: { role: 'group_admin' }, readOnly: false }
    renderWithClient(<HubPage />)
    expect(screen.getByTestId('tab-overview').textContent).toBe('true')
  })

  it.each(['school_staff', 'clerk', 'accountant', 'parent', 'student'])('%s sees no settings, only a note and a link to call tasks', (role) => {
    mockAuth = { user: { role }, readOnly: false }
    renderWithClient(<HubPage />)
    expect(screen.getByTestId('hub-admin-only')).toBeTruthy()
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.queryByTestId('tab-overview')).toBeNull()
    expect(screen.getByRole('link', { name: 'Call tasks' }).getAttribute('href')).toBe('/admin/call-tasks')
  })

  it('a signed-out visitor sees nothing editable', () => {
    mockAuth = { user: null, readOnly: false }
    renderWithClient(<HubPage />)
    expect(screen.getByTestId('hub-admin-only')).toBeTruthy()
  })
})
