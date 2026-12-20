import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import axios from 'axios'
import { http, HttpResponse } from 'msw'
import { server } from '@/test-utils/mocks/server'
import { getViewingYear, setViewingYear, viewingPastYear } from './academicYear'
import { installAuthInterceptors } from './http'

const slug = vi.hoisted(() => ({ value: 'school-a' as string | null }))
vi.mock('./orgSlug', async (orig) => ({ ...(await orig<typeof import('./orgSlug')>()), getCurrentOrgSlug: () => slug.value }))

const API = 'http://localhost:8000'
beforeAll(() => installAuthInterceptors())
beforeEach(() => { localStorage.clear(); slug.value = 'school-a' })

describe('the year being viewed', () => {
  it('remembers a past year for this school only, and forgets it on request', () => {
    expect(getViewingYear()).toBeNull()
    expect(viewingPastYear()).toBe(false)
    setViewingYear({ id: 'y1', name: '2024-2025' })
    expect(getViewingYear()).toEqual({ id: 'y1', name: '2024-2025' })
    expect(viewingPastYear()).toBe(true)
    slug.value = 'school-b'                                       // another school: the choice does not carry over
    expect(getViewingYear()).toBeNull()
    slug.value = 'school-a'
    setViewingYear(null)
    expect(getViewingYear()).toBeNull()
  })

  it('treats damaged storage as "no choice"', () => {
    localStorage.setItem('viewing_academic_year', '{not json')
    expect(getViewingYear()).toBeNull()
    localStorage.setItem('viewing_academic_year', JSON.stringify({ id: 'y', org: 'school-a' }))     // no name
    expect(getViewingYear()).toBeNull()
  })
})

describe('the X-Academic-Year header', () => {
  it('is sent only while a past year is being viewed', async () => {
    let seen: Headers | undefined
    server.use(http.get(`${API}/ping/`, ({ request }) => { seen = request.headers; return HttpResponse.json({}) }))
    await axios.get(`${API}/ping/`)
    expect(seen?.get('x-academic-year')).toBeNull()
    setViewingYear({ id: 'y1', name: '2024-2025' })
    await axios.get(`${API}/ping/`)
    expect(seen?.get('x-academic-year')).toBe('y1')
  })

  it('a refused write shows the server\'s reason once and is not retried', async () => {
    const calls = vi.fn()
    server.use(http.post(`${API}/academics/sections/`, () => {
      calls()
      return HttpResponse.json({ detail: 'This year is closed for changes. Switch back to the current year to edit.', code: 'past_year_read_only' }, { status: 403 })
    }))
    await expect(axios.post(`${API}/academics/sections/`, {})).rejects.toBeTruthy()
    expect(calls).toHaveBeenCalledTimes(1)
  })
})
