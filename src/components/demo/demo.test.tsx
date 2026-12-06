import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { DemoStarter } from './DemoStarter'
import { DemoBanner } from './DemoBanner'
import { DemoGuideHints } from './DemoGuideHints'
import { hintFor } from './demoHints'
import { demoHomePath, parseDemoRole, startDemoSession, DEMO_ROLES, type DemoRole } from '@/lib/demo'

const API = 'http://localhost:8000'

const APP_ROLE: Record<DemoRole, string> = {
  principal: 'school_admin',
  teacher: 'school_staff',
  parent: 'parent',
  student: 'student',
}
const HOME: Record<DemoRole, string> = { principal: '/admin', teacher: '/staff', parent: '/parent', student: '/student' }

let lastBody: unknown
const demoLogin = () =>
  server.use(
    http.post(`${API}/tenants/demo-login/`, async ({ request }) => {
      const body = (await request.json()) as { role?: string }
      lastBody = body
      const role = (body.role ?? 'principal') as DemoRole
      return HttpResponse.json({
        access: `access-${role}`,
        refresh: `refresh-${role}`,
        user: {
          pk: 1, username: `demo_${role}`, email: '', first_name: 'Demo', last_name: role,
          is_staff: false, is_superuser: false, role: APP_ROLE[role],
        },
        organization: { id: 'o1', name: 'Demo Academy', slug: 'demo-academy' },
        role,
        is_demo: true,
      })
    }),
  )

beforeEach(() => {
  localStorage.clear()
  lastBody = undefined
  demoLogin()
})

describe('/demo role handling', () => {
  it('parses ?role= and falls back to principal', () => {
    expect(parseDemoRole('teacher')).toBe('teacher')
    expect(parseDemoRole('PARENT')).toBe('parent')
    expect(parseDemoRole('hacker')).toBe('principal')
    expect(parseDemoRole(undefined)).toBe('principal')
  })

  it.each(DEMO_ROLES)('%s: signs in with that role and lands on its home page', async (role) => {
    const onReady = vi.fn()
    render(<DemoStarter role={role} onReady={onReady} />)
    await waitFor(() => expect(onReady).toHaveBeenCalledWith(HOME[role]))
    expect(lastBody).toEqual({ role })
    // stored like a normal login, plus the demo flags
    expect(localStorage.getItem('token')).toBe(`access-${role}`)
    expect(localStorage.getItem('userRole')).toBe(APP_ROLE[role])
    expect(localStorage.getItem('demo_mode')).toBe('true')
    expect(localStorage.getItem('demo_role')).toBe(role)
    expect(localStorage.getItem('demo_org_slug')).toBe('demo-academy')
  })

  it('no role means principal', async () => {
    const onReady = vi.fn()
    render(<DemoStarter onReady={onReady} />)
    await waitFor(() => expect(onReady).toHaveBeenCalledWith('/admin'))
    expect(lastBody).toEqual({ role: 'principal' })
  })

  it('offers a retry when the demo cannot start', async () => {
    server.use(http.post(`${API}/tenants/demo-login/`, () => new HttpResponse(null, { status: 429 })))
    render(<DemoStarter role="parent" onReady={vi.fn()} />)
    expect(await screen.findByRole('button', { name: /try again/i })).toBeTruthy()
  })

  it('a role switch replaces the previous session', async () => {
    await startDemoSession('principal')
    localStorage.setItem('studentId', 'leftover')
    await startDemoSession('parent')
    expect(localStorage.getItem('token')).toBe('access-parent')
    expect(localStorage.getItem('studentId')).toBeNull()
  })

  it('demoHomePath uses the role based redirect', () => {
    expect(demoHomePath({ user: { role: 'parent' } as never })).toBe('/parent')
    expect(demoHomePath({ user: {} as never, role: 'teacher' })).toBe('/staff')
  })
})

describe('DemoBanner', () => {
  it('is hidden outside a demo session', () => {
    localStorage.setItem('token', 't')
    render(<DemoBanner />)
    expect(screen.queryByRole('region', { name: /demo mode/i })).toBeNull()
  })

  it('shows for a demo session with Switch role and Create my school', async () => {
    await startDemoSession('teacher')
    render(<DemoBanner />)
    expect(screen.getByRole('region', { name: /demo mode/i }).textContent).toMatch(/as Teacher/)
    expect(screen.getByRole('button', { name: /switch role/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /create my school/i })).toBeTruthy()
  })

  it('switches role through the API and opens that role', async () => {
    await startDemoSession('principal')
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<DemoBanner onNavigate={onNavigate} />)
    await user.click(screen.getByRole('button', { name: /switch role/i }))
    for (const label of ['Principal', 'Teacher', 'Parent', 'Student']) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy()
    }
    await user.click(screen.getByRole('button', { name: 'Student' }))
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/student'))
    expect(lastBody).toEqual({ role: 'student' })
    expect(localStorage.getItem('demo_role')).toBe('student')
  })

  it('Create my school ends the demo session and opens signup', async () => {
    await startDemoSession('parent')
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<DemoBanner onNavigate={onNavigate} />)
    await user.click(screen.getByRole('button', { name: /create my school/i }))
    expect(onNavigate).toHaveBeenCalledWith('/signup')
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('demo_mode')).toBeNull()
  })
})

describe('DemoGuideHints', () => {
  it('has hints for the key first screens of every role', () => {
    expect(hintFor('principal', '/admin')).toBeTruthy()
    expect(hintFor('teacher', '/staff')).toBeTruthy()
    expect(hintFor('parent', '/parent/child/abc-123')).toBeTruthy()
    expect(hintFor('student', '/student')).toBeTruthy()
    expect(hintFor('parent', '/admin')).toBeUndefined()
  })

  it('shows once and stays dismissed', async () => {
    await startDemoSession('principal')
    const user = userEvent.setup()
    const { rerender } = render(<DemoGuideHints pathname="/admin" />)
    expect(screen.getByTestId('demo-hint')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /got it/i }))
    expect(screen.queryByTestId('demo-hint')).toBeNull()
    rerender(<DemoGuideHints pathname="/admin" />)
    expect(screen.queryByTestId('demo-hint')).toBeNull()
  })

  it('shows nothing for a real (non demo) session', () => {
    localStorage.setItem('token', 't')
    render(<DemoGuideHints pathname="/admin" />)
    expect(screen.queryByTestId('demo-hint')).toBeNull()
  })
})
