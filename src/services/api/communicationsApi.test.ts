import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { communicationsApi } from './communicationsApi'

const url = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls[0][0] as string

describe('communicationsApi addresses (API serves sms-logs / email-logs)', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('reads SMS and email logs from sms-logs/ and email-logs/', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: { count: 0, results: [] } })
    await communicationsApi.getSMSLogs()
    expect(url(get)).toMatch(/\/communications\/sms-logs\/$/)
    get.mockClear()
    await communicationsApi.getSMSLog('1')
    expect(url(get)).toMatch(/\/communications\/sms-logs\/1\/$/)
    get.mockClear()
    await communicationsApi.getEmailLogs()
    expect(url(get)).toMatch(/\/communications\/email-logs\/$/)
    get.mockClear()
    await communicationsApi.getEmailLog('2')
    expect(url(get)).toMatch(/\/communications\/email-logs\/2\/$/)
  })

  it('posts send and send_bulk as JSON in the API field names', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
    await communicationsApi.sendSMS({ recipient_phone: '1', message: 'm' })
    expect(url(post)).toMatch(/\/communications\/sms-logs\/send\/$/)
    post.mockClear()
    await communicationsApi.sendBulkSMS({ phone_numbers: ['1', '2'], message: 'm' })
    expect(url(post)).toMatch(/\/communications\/sms-logs\/send_bulk\/$/)
    expect(post.mock.calls[0][1]).toEqual({ phone_numbers: ['1', '2'], message: 'm' })
    post.mockClear()
    await communicationsApi.sendEmail({ recipient_email: 'a@b.c', subject: 's', body: 'b' })
    expect(url(post)).toMatch(/\/communications\/email-logs\/send\/$/)
    expect(post.mock.calls[0][1]).toEqual({ recipient_email: 'a@b.c', subject: 's', body: 'b' })
    post.mockClear()
    await communicationsApi.sendBulkEmail({ email_addresses: ['a@b.c'], subject: 's', body: 'b' })
    expect(url(post)).toMatch(/\/communications\/email-logs\/send_bulk\/$/)
  })

  it('uses messages/<id>/conversation/ and wraps inbox/sent lists as pages', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: [{ id: 'm1' }] })
    await communicationsApi.getConversation('m1')
    expect(url(get)).toMatch(/\/communications\/messages\/m1\/conversation\/$/)
    const inbox = await communicationsApi.getInbox()
    expect(inbox).toMatchObject({ count: 1, next: null, results: [{ id: 'm1' }] })
  })

  it('keeps stats/ and circulars/<id>/acknowledgments/ (added to the API)', async () => {
    const get = vi.spyOn(axios, 'get').mockResolvedValue({ data: [] })
    await communicationsApi.getCommunicationsStats()
    expect(url(get)).toMatch(/\/communications\/stats\/$/)
    get.mockClear()
    await communicationsApi.getCircularAcknowledgments('c1')
    expect(url(get)).toMatch(/\/communications\/circulars\/c1\/acknowledgments\/$/)
  })

  it('maps announcement/circular/message payloads to API field names', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
    await communicationsApi.createAnnouncement({
      title: 't',
      content: 'c',
      announcement_type: 'emergency',
      target_audience: 'specific_grades',
      target_grades: ['g1', 'g2'],
    })
    const fd = post.mock.calls[0][1] as FormData
    expect(fd.get('announcement_type')).toBe('emergency')
    expect(fd.getAll('target_grades')).toEqual(['g1', 'g2'])
    post.mockClear()
    await communicationsApi.createCircular({
      title: 't',
      category: 'exam',
      target_audience: 'parents',
      description: 'd',
      requires_acknowledgment: true,
    })
    const cf = post.mock.calls[0][1] as FormData
    expect(cf.get('description')).toBe('d')
    expect(cf.get('requires_acknowledgment')).toBe('true')
    post.mockClear()
    await communicationsApi.createMessage({ recipient: 3, subject: 's', content: 'c' })
    expect(post.mock.calls[0][1]).toEqual({ recipient: 3, subject: 's', content: 'c' })
  })

  it('publish(false) calls unpublish/ for announcements and circulars', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
    await communicationsApi.publishAnnouncement('a1', { publish: false })
    expect(url(post)).toMatch(/\/announcements\/a1\/unpublish\/$/)
    post.mockClear()
    await communicationsApi.publishCircular('c1', { publish: true })
    expect(url(post)).toMatch(/\/circulars\/c1\/publish\/$/)
  })

  it('sends several files as repeated `files` fields on create and via attachments/', async () => {
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} })
    const a = new File(['a'], 'a.pdf')
    const b = new File(['b'], 'b.png')
    await communicationsApi.createAnnouncement({
      title: 't',
      content: 'c',
      announcement_type: 'general',
      target_audience: 'all',
      files: [a, b],
    })
    expect((post.mock.calls[0][1] as FormData).getAll('files')).toHaveLength(2)
    post.mockClear()
    await communicationsApi.addAnnouncementAttachments('x1', [a, b])
    expect(url(post)).toMatch(/\/communications\/announcements\/x1\/attachments\/$/)
    expect((post.mock.calls[0][1] as FormData).getAll('files')).toEqual([a, b])
  })

  it('removes one attachment with DELETE announcements/<id>/attachments/<att>/', async () => {
    const del = vi.spyOn(axios, 'delete').mockResolvedValue({ data: {} })
    await communicationsApi.removeAnnouncementAttachment('x1', 'att9')
    expect(url(del)).toMatch(/\/communications\/announcements\/x1\/attachments\/att9\/$/)
  })
})
