import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { AddSchoolDialog } from './AddSchoolDialog'
import { MY_GROUPS, renderWithClient } from './groupsTestData'
import { slugProblem, slugify } from './groupUtils'

const API = 'http://localhost:8000'
const onClose = vi.fn()

beforeEach(() => {
  onClose.mockReset()
  localStorage.setItem('token', 't')
})

describe('slug helpers', () => {
  it('slugifies names and validates addresses', () => {
    expect(slugify("St. Mary's Public School")).toBe('st-marys-public-school')
    expect(slugProblem('')).toBe('empty')
    expect(slugProblem('ab')).toBe('tooShort')
    expect(slugProblem('a'.repeat(31))).toBe('tooLong')
    expect(slugProblem('Bad_Slug')).toBe('badChars')
    expect(slugProblem('-lead')).toBe('badChars')
    expect(slugProblem('sunrise-north', ['sunrise-north'])).toBe('taken')
    expect(slugProblem('fresh-one', ['sunrise-north'])).toBeNull()
  })
})

describe('AddSchoolDialog', () => {
  const open = () => renderWithClient(<AddSchoolDialog groupId={7} schools={MY_GROUPS[0].schools} onClose={onClose} />)

  it('suggests a slug, validates it live and keeps Create disabled until valid', async () => {
    const user = userEvent.setup()
    open()
    const create = screen.getByRole('button', { name: 'Create school' }) as HTMLButtonElement
    expect(create.disabled).toBe(true)
    await user.type(screen.getByLabelText('School name'), 'Sunrise West')
    expect((screen.getByLabelText('Web address name') as HTMLInputElement).value).toBe('sunrise-west')
    expect(screen.getByText(/sunrise-west\.kaksha\.curiositydesk\.com/)).toBeTruthy()

    const slug = screen.getByLabelText('Web address name')
    await user.clear(slug)
    await user.type(slug, 'sunrise-north')
    expect(screen.getByText(/already uses this name/)).toBeTruthy()
    await user.clear(slug)
    await user.type(slug, 'Bad_Slug')
    expect(screen.getByText(/Use only small letters/)).toBeTruthy()

    await user.clear(slug)
    await user.type(slug, 'sunrise-west')
    await user.type(screen.getByLabelText(/administrator's email/), 'head@west.in')
    expect(create.disabled).toBe(false)
  })

  it('offers the copy checklist (all ticked) with the never-copied note, and sends clone options', async () => {
    let body: Record<string, unknown> = {}
    server.use(
      http.post(`${API}/groups/7/schools/`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
          { school: { slug: 'sunrise-west', name: 'Sunrise West' }, admin: { username: 'west-admin', password: 'S3cret-once' } },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    open()
    expect(screen.queryByText('What should we copy?')).toBeNull()
    await user.type(screen.getByLabelText('School name'), 'Sunrise West')
    await user.type(screen.getByLabelText(/administrator's email/), 'head@west.in')
    await user.selectOptions(screen.getByLabelText('Copy setup from'), 'sunrise-north')
    expect(screen.getByText(/People, students and fees owed are never copied/)).toBeTruthy()
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[]
    expect(boxes).toHaveLength(8)
    expect(boxes.every((b) => b.checked)).toBe(true)
    await user.click(screen.getByRole('checkbox', { name: 'Holidays' }))

    await user.click(screen.getByRole('button', { name: 'Create school' }))

    // credentials screen
    expect(await screen.findByRole('heading', { name: 'Sunrise West is ready' })).toBeTruthy()
    expect(body).toMatchObject({
      name: 'Sunrise West', slug: 'sunrise-west', admin_email: 'head@west.in', email: 'head@west.in', clone_from: 'sunrise-north',
    })
    expect(body.clone).toEqual(['fee_structures', 'fee_heads', 'grading', 'leave_policies', 'settings', 'receipt_template', 'exam_types'])
    expect(screen.getByTestId('credential-username').textContent).toBe('west-admin')
    expect(screen.getByTestId('credential-password').textContent).toBe('S3cret-once')
    expect(screen.getByTestId('credential-url').textContent).toBe('https://sunrise-west.kaksha.curiositydesk.com')
    expect(screen.getByRole('alert').textContent).toMatch(/shown only once/)

    // cannot be dismissed with Escape while credentials are on screen
    await user.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'I have saved these details' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('copies a credential to the clipboard', async () => {
    server.use(
      http.post(`${API}/groups/7/schools/`, () =>
        HttpResponse.json({ school: { slug: 'x-school', name: 'X' }, credentials: { username: 'u1', password: 'pw1' } }, { status: 201 }),
      ),
    )
    const user = userEvent.setup()
    open()
    await user.type(screen.getByLabelText('School name'), 'X School')
    await user.type(screen.getByLabelText(/administrator's email/), 'a@x.in')
    await user.click(screen.getByRole('button', { name: 'Create school' }))
    await screen.findByTestId('credential-password')
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    await user.click(screen.getByRole('button', { name: 'Copy Password' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('pw1'))
    expect(await screen.findByText('Copied')).toBeTruthy()
  })

  it('does not send clone options when starting empty, and shows the API error', async () => {
    let body: Record<string, unknown> = {}
    server.use(
      http.post(`${API}/groups/7/schools/`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ slug: ['A school with this web address already exists.'] }, { status: 400 })
      }),
    )
    const user = userEvent.setup()
    open()
    await user.type(screen.getByLabelText('School name'), 'Fresh School')
    await user.type(screen.getByLabelText(/administrator's email/), 'a@x.in')
    await user.click(screen.getByRole('button', { name: 'Create school' }))
    expect((await screen.findByRole('alert')).textContent).toBe('A school with this web address already exists.')
    expect('clone_from' in body).toBe(false)
    expect('clone' in body).toBe(false)
  })
})
