import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { categoryError, welfareApi } from './welfareApi'
import { formatPointsScheme, housesApi, parsePointsScheme } from './housesApi'
import { feeHeadsApi, sampleReceiptNumber } from './feeHeadsApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('welfareApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('requires an RTE reference for RTE students only', () => {
    expect(categoryError({ category: 'rte', is_rte: true, rte_reference_no: ' ' })).toBe('rteReferenceRequired')
    expect(categoryError({ category: 'general', is_rte: true, rte_reference_no: '' })).toBe('rteReferenceRequired')
    expect(categoryError({ category: 'rte', is_rte: true, rte_reference_no: 'R-1' })).toBeNull()
    expect(categoryError({ category: 'sibling', is_rte: false, rte_reference_no: '' })).toBeNull()
  })

  it('loads a student category from a paginated list and tolerates none', async () => {
    mocked.get.mockResolvedValueOnce({ data: { results: [{ category: 'rte' }] } })
    expect((await welfareApi.getCategory('s1'))?.category).toBe('rte')
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ params: { student: 's1' } })
    mocked.get.mockResolvedValueOnce({ data: { results: [] } })
    expect(await welfareApi.getCategory('s2')).toBeNull()
  })

  it('upserts the category with POST and the student id', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    await welfareApi.saveCategory('s1', { category: 'rte', is_rte: true, rte_reference_no: 'R1', remarks: '' })
    expect(mocked.post.mock.calls[0][0]).toContain('/welfare/student-categories/')
    expect(mocked.post.mock.calls[0][1]).toMatchObject({ student: 's1', category: 'rte', rte_reference_no: 'R1' })
  })

  it('creates and revokes awards, and asks for the CSV export as a blob', async () => {
    mocked.post.mockResolvedValue({ data: { id: 'a' } })
    await welfareApi.createAward({ student: 's', scholarship: 'x' })
    await welfareApi.revokeAward('a1', 'moved')
    expect(mocked.post.mock.calls[0][0]).toContain('/welfare/awards/')
    expect(mocked.post.mock.calls[1][0]).toContain('/welfare/awards/a1/revoke/')
    mocked.get.mockResolvedValue({ data: new Blob(['x']) })
    await welfareApi.exportReport()
    expect(mocked.get.mock.calls[0][1]).toMatchObject({ params: { export: 'csv' }, responseType: 'blob' })
  })
})

describe('housesApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('parses and formats the points scheme', () => {
    expect(parsePointsScheme('1:10, 2:6, 3:3')).toEqual({ '1': 10, '2': 6, '3': 3 })
    expect(parsePointsScheme('')).toEqual({})
    expect(parsePointsScheme('first:10')).toBeNull()
    expect(parsePointsScheme('0:5')).toBeNull()
    expect(parsePointsScheme('1:abc')).toBeNull()
    expect(formatPointsScheme({ '3': 3, '1': 10 })).toBe('1:10, 3:3')
  })

  it('sends bulk assignment and auto-assign preview requests', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    await housesApi.assign('h1', ['a', 'b'])
    await housesApi.autoAssign({ grade: 'g', preview: true, by_gender: true })
    expect(mocked.post.mock.calls[0][0]).toContain('/houses/memberships/assign/')
    expect(mocked.post.mock.calls[0][1]).toEqual({ house: 'h1', students: ['a', 'b'] })
    expect(mocked.post.mock.calls[1][1]).toEqual({ grade: 'g', preview: true, by_gender: true })
  })

  it('reads the leaderboard and my-house payloads', async () => {
    mocked.get.mockResolvedValueOnce({ data: { results: [{ name: 'Red' }] } })
    expect(await housesApi.leaderboard()).toHaveLength(1)
    mocked.get.mockResolvedValueOnce({ data: { children: [], leaderboard: [] } })
    expect((await housesApi.my()).children).toEqual([])
    expect(mocked.get.mock.calls[1][0]).toContain('/houses/houses/my/')
  })

  it('publishes event results', async () => {
    mocked.post.mockResolvedValue({ data: { total_points: 16, students_without_house: [] } })
    await housesApi.publishResults('e1', [{ student: 's', position: 1 }])
    expect(mocked.post.mock.calls[0][0]).toContain('/houses/events/e1/publish_results/')
    expect(mocked.post.mock.calls[0][1]).toEqual({ results: [{ student: 's', position: 1 }] })
  })
})

describe('feeHeadsApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('builds the sample receipt number from the prefix', () => {
    const d = new Date(2026, 11, 8)
    expect(sampleReceiptNumber('gvs', d)).toBe('GVS-20261208-0001')
    expect(sampleReceiptNumber('', d)).toBe('RCP-20261208-0001')
    expect(sampleReceiptNumber('a b!c', d)).toBe('ABC-20261208-0001')
  })

  it('saves the template as JSON, or multipart when a logo is attached', async () => {
    mocked.patch.mockResolvedValue({ data: {} })
    await feeHeadsApi.saveReceiptTemplate({ header_text: 'x', logo_url: 'ignored' })
    expect(mocked.patch.mock.calls[0][1]).toEqual({ header_text: 'x' })
    await feeHeadsApi.saveReceiptTemplate({ header_text: 'x' }, new File(['a'], 'l.png'))
    expect(mocked.patch.mock.calls[1][1]).toBeInstanceOf(FormData)
  })

  it('previews unsaved values with POST and the saved template with GET', async () => {
    mocked.post.mockResolvedValue({ data: new Blob(['p']) })
    mocked.get.mockResolvedValue({ data: new Blob(['p']) })
    await feeHeadsApi.sampleReceipt({ terms: 't' })
    await feeHeadsApi.sampleReceipt()
    expect(mocked.post.mock.calls[0][0]).toContain('/fees/receipt-template/preview/')
    expect(mocked.post.mock.calls[0][2]).toMatchObject({ responseType: 'blob' })
    expect(mocked.get.mock.calls[0][0]).toContain('/fees/receipt-template/preview/')
  })

  it('requests the per-head report and its CSV', async () => {
    mocked.get.mockResolvedValue({ data: { results: [], totals: {} } })
    await feeHeadsApi.collectionReport({ from_date: '2026-04-01' })
    await feeHeadsApi.exportCollectionReport()
    expect(mocked.get.mock.calls[0][0]).toContain('/fees/fee-heads/collection_report/')
    expect(mocked.get.mock.calls[1][1]).toMatchObject({ params: { export: 'csv' } })
  })
})
