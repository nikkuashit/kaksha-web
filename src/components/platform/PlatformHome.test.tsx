import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { PlatformHome } from './PlatformHome'
import { renderWithClient } from '../identity/identityTestUtils'

let mockRole = 'platform_staff'
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { first_name: 'Riya', last_name: 'Shah', username: 'riya', role: mockRole } }) }))
const state = vi.hoisted(() => ({ me: { data: undefined as unknown, isError: false } }))
vi.mock('../../hooks/usePlatformMe', () => ({ usePlatformMe: () => state.me }))

describe('PlatformHome', () => {
  it('gives the owner a clear way into the school console, and nobody else', () => {
    state.me = { data: { role: 'owner' }, isError: false }
    mockRole = 'super_admin'
    const { unmount } = renderWithClient(<PlatformHome />)
    expect((screen.getByRole('link', { name: 'Open the school console' }) as HTMLAnchorElement).getAttribute('href')).toBe('/admin')
    unmount()
    mockRole = 'platform_staff'
    renderWithClient(<PlatformHome />)
    expect(screen.queryByRole('link', { name: 'Open the school console' })).toBeNull()
  })

  it('greets by name and explains what the role is for, without any school data promise broken', () => {
    state.me = { data: { role: 'accounts' }, isError: false }
    renderWithClient(<PlatformHome />)
    expect(screen.getByRole('heading', { name: 'Welcome, Riya Shah' })).toBeTruthy()
    expect(screen.getByText('You are signed in as: Accounts.')).toBeTruthy()
    expect(screen.getByTestId('role-area').textContent).toMatch(/Subscriptions, invoices, payments/)
    expect(screen.getByText(/never shows student, parent, health or marks data/)).toBeTruthy()
  })

  it('says so when the details cannot be loaded', () => {
    state.me = { data: undefined, isError: true }
    renderWithClient(<PlatformHome />)
    expect(screen.getByRole('alert').textContent).toMatch(/Could not load your details/)
  })
})
