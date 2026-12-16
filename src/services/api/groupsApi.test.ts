import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { DASHBOARD, MY_GROUPS } from '@/components/groups/groupsTestData'

const downloadFile = vi.fn()
vi.mock('../../lib/downloadPdf', () => ({ downloadFile: (...a: unknown[]) => downloadFile(...a) }))

import { groupsService, normalizeBilling } from './groupsApi'

const API = 'http://localhost:8000'

beforeEach(() => {
  downloadFile.mockReset()
  localStorage.setItem('token', 'tok')
})

describe('groupsService (group_admin)', () => {
  it('loads my groups and sends the bearer token', async () => {
    let auth: string | null = null
    server.use(
      http.get(`${API}/groups/mine/`, ({ request }) => {
        auth = request.headers.get('authorization')
        return HttpResponse.json({ groups: MY_GROUPS })
      }),
    )
    const groups = await groupsService.getMyGroups()
    expect(auth).toBe('Bearer tok')
    expect(groups[0].schools).toHaveLength(3)
    expect(groups[0].role).toBe('owner')
  })

  it('loads the dashboard for a group id', async () => {
    server.use(http.get(`${API}/groups/7/dashboard/`, () => HttpResponse.json(DASHBOARD)))
    const d = await groupsService.getDashboard(7)
    expect(d.totals.students).toBe(870)
    expect(d.schools[2].attendance_percent_today).toBeNull()
  })

  it('normalises billing whichever key names the API uses', async () => {
    server.use(
      http.get(`${API}/groups/7/billing/`, () =>
        HttpResponse.json({
          rows: [{ slug: 'a', name: 'A', student_count: '10', price_per_student: 100, subtotal: 1000, gst_amount: 180, calculated_total: 1180, amount_payable: 0 }],
          totals: { student_count: 10, subtotal: 1000, gst_amount: 180, calculated_total: 1180, amount_payable: 0 },
        }),
      ),
    )
    const b = await groupsService.getBilling(7)
    expect(b.schools[0].student_count).toBe(10)
    expect(b.total.calculated_total).toBe(1180)
    expect(normalizeBilling(null)).toEqual({ schools: [], total: { student_count: 0, subtotal: 0, gst_amount: 0, calculated_total: 0, amount_payable: 0, addons_amount: 0 } })
  })

  it('downloads reports through the authenticated download helper', async () => {
    await groupsService.downloadReport(7, 'fees', 'xlsx')
    expect(downloadFile).toHaveBeenCalledWith('/groups/7/reports/fees/', 'group-fees.xlsx', { format: 'xlsx' })
    expect(groupsService.reportPath(7, 'students')).toBe('/groups/7/reports/students/')
  })

  it('creates a school with the clone options and returns one-time credentials', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/groups/7/schools/`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { school: { slug: 'new-one', name: 'New One' }, admin: { username: 'new-one-admin', password: 'p4ss' } },
          { status: 201 },
        )
      }),
    )
    const res = await groupsService.createSchool(7, {
      name: 'New One', slug: 'new-one', email: 'a@x.in', admin_email: 'a@x.in', clone_from: 'sunrise-north', clone: ['fee_heads', 'grading'],
    })
    expect(body).toEqual({ name: 'New One', slug: 'new-one', email: 'a@x.in', admin_email: 'a@x.in', clone_from: 'sunrise-north', clone: ['fee_heads', 'grading'] })
    expect(res.admin?.password).toBe('p4ss')
  })
})

describe('groupsService (super_admin)', () => {
  it('lists groups from a plain array or a paginated body', async () => {
    server.use(http.get(`${API}/tenants/groups/`, () => HttpResponse.json({ results: [{ id: 1, name: 'G', slug: 'g', school_count: 2 }] })))
    expect((await groupsService.listPlatformGroups())[0].school_count).toBe(2)
    server.use(http.get(`${API}/tenants/groups/`, () => HttpResponse.json([{ id: 2, name: 'H', slug: 'h', school_count: 0 }])))
    expect((await groupsService.listPlatformGroups())[0].id).toBe(2)
  })

  it('attach / detach send the organization slug', async () => {
    const bodies: Record<string, unknown> = {}
    server.use(
      http.post(`${API}/tenants/groups/3/attach/`, async ({ request }) => {
        bodies.attach = await request.json()
        return HttpResponse.json({})
      }),
      http.post(`${API}/tenants/groups/3/detach/`, async ({ request }) => {
        bodies.detach = await request.json()
        return HttpResponse.json({})
      }),
    )
    await groupsService.attachSchool(3, 'north')
    await groupsService.detachSchool(3, 'north')
    expect(bodies).toEqual({ attach: { organization: 'north' }, detach: { organization: 'north' } })
  })

  it('adds a member (create) and returns the generated password; removes by username', async () => {
    let added: unknown
    let removed: unknown
    server.use(
      http.post(`${API}/tenants/groups/3/members/`, async ({ request }) => {
        added = await request.json()
        return HttpResponse.json({ username: 'new.owner', role: 'owner', password: 'Gen3rated!' }, { status: 201 })
      }),
      http.delete(`${API}/tenants/groups/3/members/`, async ({ request }) => {
        removed = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const res = await groupsService.addMember(3, {
      new_user: { username: 'new.owner', email: 'o@x.in', first_name: 'New', last_name: 'Owner' },
      role: 'owner',
    })
    expect(res.password).toBe('Gen3rated!')
    expect(added).toMatchObject({ role: 'owner', new_user: { username: 'new.owner' } })
    await groupsService.removeMember(3, 'new.owner')
    expect(removed).toEqual({ username: 'new.owner' })
  })

  it('creates, updates and deletes a group', async () => {
    const seen: string[] = []
    server.use(
      http.post(`${API}/tenants/groups/`, () => { seen.push('post'); return HttpResponse.json({ id: 9, name: 'N', slug: 'n', school_count: 0 }, { status: 201 }) }),
      http.patch(`${API}/tenants/groups/9/`, () => { seen.push('patch'); return HttpResponse.json({ id: 9, name: 'M', slug: 'n', school_count: 0 }) }),
      http.delete(`${API}/tenants/groups/9/`, () => { seen.push('delete'); return new HttpResponse(null, { status: 204 }) }),
    )
    expect((await groupsService.createPlatformGroup({ name: 'N' })).id).toBe(9)
    expect((await groupsService.updatePlatformGroup(9, { name: 'M' })).name).toBe('M')
    await groupsService.deletePlatformGroup(9)
    expect(seen).toEqual(['post', 'patch', 'delete'])
  })
})
