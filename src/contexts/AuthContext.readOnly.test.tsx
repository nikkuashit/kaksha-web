import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { server } from '@/test-utils/mocks/server'
import '@/lib/i18n'

const getCurrentUser = vi.fn()
vi.mock('../services/api/authService', () => ({
  authService: { getCurrentUser: (...a: unknown[]) => getCurrentUser(...a), mustChangePassword: () => false, login: vi.fn(), logout: vi.fn() },
}))
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

import { AuthProvider, useAuth } from './AuthContext'
import { isReadOnlyUser } from '../lib/groupAccess'
import { installAuthInterceptors, isReadOnlyDenial } from '../lib/http'
import { usePermission, useReadOnly } from '../hooks/usePermission'
import type { User } from '../types/auth.types'

const API = 'http://localhost:8000'

const payload = (role: 'owner' | 'viewer') => ({
  pk: 5, username: 'gadmin', email: 'g@x.in', first_name: 'G', last_name: 'Admin', is_staff: false, is_superuser: false,
  role: 'group_admin',
  group_memberships: [{ group_id: 7, group_name: 'Sunrise', role }],
})

function Probe() {
  const { validateSession, hasPermission, readOnly, user } = useAuth()
  const canEditStudents = usePermission('students', 'edit')
  const ro = useReadOnly()
  return (
    <div>
      <button onClick={() => void validateSession()}>validate</button>
      <p data-testid="role">{user?.role ?? 'none'}</p>
      <p data-testid="memberships">{user?.group_memberships?.map((m) => m.role).join(',') ?? ''}</p>
      <p data-testid="ro">{String(readOnly)}/{String(ro)}</p>
      <p data-testid="view">{String(hasPermission('students', 'view'))}</p>
      <p data-testid="edit">{String(hasPermission('students', 'edit'))}/{String(canEditStudents)}</p>
      <p data-testid="delete">{String(hasPermission('fees', 'delete'))}</p>
    </div>
  )
}

async function mount(role: 'owner' | 'viewer', opts: { slug?: string | null; acting?: string } = {}) {
  localStorage.setItem('token', 't')
  localStorage.setItem('userRole', 'group_admin')
  localStorage.setItem('userName', 'G Admin')
  if (opts.slug !== null) {localStorage.setItem('selected_org_slug', opts.slug ?? 'sunrise-south')}
  if (opts.acting) {localStorage.setItem('acting_group_role', opts.acting)}
  getCurrentUser.mockResolvedValue(payload(role))
  render(<AuthProvider><Probe /></AuthProvider>)
  screen.getByText('validate').click()
  await waitFor(() => expect(screen.getByTestId('memberships').textContent).toBe(role))
}

beforeEach(() => {
  getCurrentUser.mockReset()
  vi.mocked(toast.error).mockClear()
})

describe('read-only group viewer', () => {
  it('reads group memberships from the user payload', async () => {
    await mount('owner')
    expect(screen.getByTestId('role').textContent).toBe('group_admin')
  })

  it('viewer inside a school: view allowed, create/edit/delete refused (context and hook)', async () => {
    await mount('viewer', { acting: 'viewer' })
    expect(screen.getByTestId('ro').textContent).toBe('true/true')
    expect(screen.getByTestId('view').textContent).toBe('true')
    expect(screen.getByTestId('edit').textContent).toBe('false/false')
    expect(screen.getByTestId('delete').textContent).toBe('false')
  })

  it('owner inside a school can still edit', async () => {
    await mount('owner', { acting: 'owner' })
    expect(screen.getByTestId('ro').textContent).toBe('false/false')
    expect(screen.getByTestId('edit').textContent).toBe('true/true')
    expect(screen.getByTestId('delete').textContent).toBe('true')
  })

  it('uses the role the school was opened with over the memberships (owner of A, viewer of B)', async () => {
    await mount('owner', { acting: 'viewer' })
    expect(screen.getByTestId('ro').textContent).toBe('true/true')
  })

  it('falls back to memberships when the acting role is unknown', async () => {
    await mount('viewer')
    expect(screen.getByTestId('ro').textContent).toBe('true/true')
  })

  it('is not read-only on the group overview (no school selected)', async () => {
    await mount('viewer', { slug: null })
    expect(screen.getByTestId('ro').textContent).toBe('false/false')
  })
})

describe('isReadOnlyUser', () => {
  const user = (role: User['role'], memberships: User['group_memberships'] = []) => ({ role, group_memberships: memberships }) as User

  it('is never true for other roles, even with a stored school', () => {
    localStorage.setItem('userRole', 'school_admin')
    localStorage.setItem('selected_org_slug', 'x')
    localStorage.setItem('acting_group_role', 'viewer')
    expect(isReadOnlyUser(user('school_admin'))).toBe(false)
    expect(isReadOnlyUser(null)).toBe(false)
  })
})

describe('403 read-only handling', () => {
  it('recognises read-only denials from the API', () => {
    expect(isReadOnlyDenial({ detail: 'You have read-only access to this school.' })).toBe(true)
    expect(isReadOnlyDenial({ code: 'read_only' })).toBe(true)
    expect(isReadOnlyDenial({ detail: 'Not allowed' })).toBe(false)
    expect(isReadOnlyDenial(null)).toBe(false)
    expect(isReadOnlyDenial('read-only')).toBe(false)
  })

  it('shows one friendly toast and still rejects the request', async () => {
    installAuthInterceptors()
    localStorage.setItem('token', 't')
    server.use(http.post(`${API}/academics/students/`, () => HttpResponse.json({ detail: 'Read-only access: viewers cannot change data.' }, { status: 403 })))
    await expect(axios.post(`${API}/academics/students/`, {})).rejects.toBeTruthy()
    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(vi.mocked(toast.error).mock.calls[0][0]).toMatch(/read-only access/i)
    expect(vi.mocked(toast.error).mock.calls[0][1]).toMatchObject({ id: 'group-read-only' })
  })

  it('does not toast for other 403s', async () => {
    installAuthInterceptors()
    server.use(http.post(`${API}/academics/students/`, () => HttpResponse.json({ detail: 'Forbidden' }, { status: 403 })))
    await expect(axios.post(`${API}/academics/students/`, {})).rejects.toBeTruthy()
    expect(toast.error).not.toHaveBeenCalled()
  })
})
