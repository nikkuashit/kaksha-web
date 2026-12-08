import { describe, it, expect } from 'vitest'
import { http, HttpResponse } from 'msw'
import { server } from '../../test-utils/mocks/server'
import { employeeApi } from './hrApi'

describe('employeeApi.getAll', () => {
  it('follows pagination and returns a plain array of every employee', async () => {
    const pages: (string | null)[] = []
    server.use(
      http.get(/\/hr\/employees\/$/, ({ request }) => {
        const page = new URL(request.url).searchParams.get('page')
        pages.push(page)
        if (page === '2') {
          return HttpResponse.json({ count: 3, next: null, results: [{ id: 'c' }] })
        }
        return HttpResponse.json({ count: 3, next: 'http://x/?page=2', results: [{ id: 'a' }, { id: 'b' }] })
      }),
    )
    const all = await employeeApi.getAll()
    expect(Array.isArray(all)).toBe(true)
    expect(all.map((e) => e.id)).toEqual(['a', 'b', 'c'])
    expect(pages).toEqual(['1', '2'])
  })

  it('passes through an unpaginated array response', async () => {
    server.use(http.get(/\/hr\/employees\/$/, () => HttpResponse.json([{ id: 'x' }])))
    const all = await employeeApi.getAll()
    expect(all.map((e) => e.id)).toEqual(['x'])
  })
})
