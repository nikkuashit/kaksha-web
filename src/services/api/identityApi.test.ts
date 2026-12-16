import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { identityApi } from './identityApi'

vi.mock('axios')
const mocked = vi.mocked(axios, true)

describe('identityApi', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.setItem('token', 'tok')
  })

  it('reads the identity with the bearer token', async () => {
    mocked.get.mockResolvedValue({ data: { logo_url: null, cover_url: null, logo_updated_at: null, cover_updated_at: null } })
    await identityApi.getIdentity()
    expect(mocked.get.mock.calls[0]![0]).toMatch(/\/tenants\/identity\/$/)
    expect(mocked.get.mock.calls[0]![1]).toMatchObject({ headers: { Authorization: 'Bearer tok' } })
  })

  it('uploads only the provided files as multipart fields', async () => {
    mocked.patch.mockResolvedValue({ data: {} })
    const logo = new File(['x'], 'l.png', { type: 'image/png' })
    await identityApi.saveIdentity({ logo })
    const [url, body] = mocked.patch.mock.calls[0]!
    expect(url).toMatch(/\/tenants\/identity\/$/)
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('logo')).toBe(logo)
    expect((body as FormData).has('cover')).toBe(false)
  })

  it('sets the theme colour with a JSON PATCH body', async () => {
    mocked.patch.mockResolvedValue({ data: { theme_color: '#1d4ed8', theme_foreground: '#ffffff', theme_contrast: 6.7 } })
    const saved = await identityApi.saveThemeColor('#1d4ed8')
    const [url, body, config] = mocked.patch.mock.calls[0]!
    expect(url).toMatch(/\/tenants\/identity\/$/)
    expect(body).toEqual({ theme_color: '#1d4ed8' })
    expect(config).toMatchObject({ headers: { Authorization: 'Bearer tok' } })
    expect(saved.theme_foreground).toBe('#ffffff')
  })

  it('resets the theme colour by sending null', async () => {
    mocked.patch.mockResolvedValue({ data: { theme_color: null } })
    await identityApi.saveThemeColor(null)
    expect(mocked.patch.mock.calls[0]![1]).toEqual({ theme_color: null })
  })

  it('removes a picture with ?field=', async () => {
    mocked.delete.mockResolvedValue({ data: null })
    await identityApi.removeIdentityImage('cover')
    expect(mocked.delete.mock.calls[0]![0]).toMatch(/\/tenants\/identity\/$/)
    expect(mocked.delete.mock.calls[0]![1]).toMatchObject({ params: { field: 'cover' } })
  })

  it('lists authorities from a plain array or a paginated body', async () => {
    mocked.get.mockResolvedValueOnce({ data: [{ id: '1' }] }).mockResolvedValueOnce({ data: { results: [{ id: '2' }] } })
    expect(await identityApi.listAuthorities()).toEqual([{ id: '1' }])
    expect(await identityApi.listAuthorities()).toEqual([{ id: '2' }])
    expect(mocked.get.mock.calls[0]![0]).toMatch(/\/tenants\/authorities\/$/)
  })

  it('creates, updates and deactivates an authority', async () => {
    mocked.post.mockResolvedValue({ data: { id: 'n' } })
    mocked.patch.mockResolvedValue({ data: { id: 'n' } })
    mocked.delete.mockResolvedValue({ data: null })
    const input = { name: 'A', designation: 'B', uses: ['receipt' as const] }
    await identityApi.createAuthority(input)
    expect(mocked.post.mock.calls[0]![1]).toEqual(input)
    await identityApi.updateAuthority('x1', { is_active: true })
    expect(mocked.patch.mock.calls[0]![0]).toMatch(/\/tenants\/authorities\/x1\/$/)
    expect(mocked.patch.mock.calls[0]![1]).toEqual({ is_active: true })
    await identityApi.deactivateAuthority('x1')
    expect(mocked.delete.mock.calls[0]![0]).toMatch(/\/tenants\/authorities\/x1\/$/)
  })

  it('sends a drawn signature as JSON {data_url, consent}', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    await identityApi.setSignatureFromDataUrl('x1', 'data:image/png;base64,AAAA', true)
    expect(mocked.post.mock.calls[0]![0]).toMatch(/\/tenants\/authorities\/x1\/signature\/$/)
    expect(mocked.post.mock.calls[0]![1]).toEqual({ data_url: 'data:image/png;base64,AAAA', consent: true })
  })

  it('sends an uploaded signature as multipart file with consent=true', async () => {
    mocked.post.mockResolvedValue({ data: {} })
    const file = new File(['x'], 's.png', { type: 'image/png' })
    await identityApi.setSignatureFromFile('x1', file, true)
    const body = mocked.post.mock.calls[0]![1] as FormData
    expect(body).toBeInstanceOf(FormData)
    expect(body.get('file')).toBe(file)
    expect(body.get('consent')).toBe('true')
  })
})
