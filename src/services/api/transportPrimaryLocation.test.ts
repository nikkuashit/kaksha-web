import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { transportService } from './transportApi'

vi.mock('axios')

describe('getPrimaryAttendanceLocation', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns null when the school has no primary location (API answers 200 configured:false)', async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: { configured: false, detail: 'No primary location found' } })
    expect(await transportService.getPrimaryAttendanceLocation()).toBeNull()
  })

  it('returns the location when configured', async () => {
    vi.mocked(axios.get).mockResolvedValue({ data: { id: 'l1', name: 'Campus', latitude: '1', longitude: '2', radius_meters: 100 } })
    expect((await transportService.getPrimaryAttendanceLocation())?.id).toBe('l1')
  })
})
