import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'

const navigate = vi.fn()
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/admin', searchStr: '' }),
}))
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isLoading: false,
    user: { role: 'school_admin' },
    hasRole: () => true,
    hasPermission: () => true,
    getDashboardPath: () => '/admin',
    validateSession: async () => true,
  }),
}))

import { ProtectedRoute } from './ProtectedRoute'

describe('ProtectedRoute forced password change (WEB-AUTH-F09)', () => {
  beforeEach(() => {
    navigate.mockClear()
    localStorage.clear()
  })

  it('redirects to /change-password and hides the page while a change is pending', async () => {
    localStorage.setItem('mustChangePassword', 'true')
    const { queryByText } = render(
      <ProtectedRoute>
        <div>secret page</div>
      </ProtectedRoute>,
    )
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/change-password' }))
    expect(queryByText('secret page')).toBeNull()
  })

  it('renders the page when no change is pending', async () => {
    const { findByText } = render(
      <ProtectedRoute>
        <div>secret page</div>
      </ProtectedRoute>,
    )
    expect(await findByText('secret page')).toBeTruthy()
    expect(navigate).not.toHaveBeenCalled()
  })
})
