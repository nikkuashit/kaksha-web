import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { idCardsService } from './idCardsApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('idCardsService card records', () => {
  beforeEach(() => vi.resetAllMocks())

  it('lists cards with status filter and tolerates paginated shape', async () => {
    mocked.get.mockResolvedValue({ data: { results: [{ id: '1' }] } })
    const cards = await idCardsService.listCards({ status: 'ready_to_print' })
    expect(mocked.get.mock.calls[0][0]).toContain('/id-cards/cards/')
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ params: { status: 'ready_to_print' } })
    expect(cards).toHaveLength(1)
  })

  it('bulk marks printed', async () => {
    mocked.post.mockResolvedValue({ data: { updated: ['a'], updated_count: 1, skipped_count: 0 } })
    const r = await idCardsService.markPrinted(['a'])
    expect(mocked.post.mock.calls[0][0]).toContain('/id-cards/cards/mark_printed/')
    expect(mocked.post.mock.calls[0][1]).toEqual({ ids: ['a'] })
    expect(r.updated_count).toBe(1)
  })

  it('downloads selected cards as a blob and can stamp printed', async () => {
    const blob = new Blob(['x'])
    mocked.post.mockResolvedValue({ data: blob })
    expect(await idCardsService.downloadCards(['a'], true)).toBe(blob)
    expect(mocked.post.mock.calls[0][1]).toEqual({ ids: ['a'], mark_printed: true })
    expect(mocked.post.mock.calls[0][2]).toMatchObject({ responseType: 'blob' })
  })

  it('reissues and revokes via the card actions', async () => {
    mocked.post.mockResolvedValue({ data: { id: 'n' } })
    await idCardsService.reissue('c1')
    await idCardsService.revoke('c1')
    expect(mocked.post.mock.calls[0][0]).toContain('/id-cards/cards/c1/reissue/')
    expect(mocked.post.mock.calls[1][0]).toContain('/id-cards/cards/c1/revoke/')
  })
})
