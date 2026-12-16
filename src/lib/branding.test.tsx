import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { resetBrandingCache, useBranding, useRefreshBranding, type Branding } from './branding'

const get = vi.hoisted(() => vi.fn())
vi.mock('axios', () => ({ default: { get } }))

const branding = (logo: string | null, cover: string | null = null): Branding => ({
  product_name: 'Kaksha',
  organization: { slug: 's', name: 'Sunrise', location: 'Pune', logo_url: logo, cover_url: cover },
})

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return renderHook(() => ({ b: useBranding(), refresh: useRefreshBranding() }), { wrapper })
}

describe('branding with logo and cover', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    resetBrandingCache()
  })

  it('exposes logoUrl and coverUrl, null when absent', async () => {
    get.mockResolvedValue({ data: branding('https://cdn/logo.png', 'https://cdn/cover.jpg') })
    const { result } = setup()
    await waitFor(() => expect(result.current.b.logoUrl).toBe('https://cdn/logo.png'))
    expect(result.current.b.coverUrl).toBe('https://cdn/cover.jpg')
    expect(result.current.b.schoolName).toBe('Sunrise')
  })

  it('has null logo and cover before it loads or when no school is resolved', () => {
    get.mockReturnValue(new Promise(() => undefined))
    const { result } = setup()
    expect(result.current.b.logoUrl).toBeNull()
    expect(result.current.b.coverUrl).toBeNull()
    expect(result.current.b.schoolName).toBe('Kaksha')
  })

  it('refreshing drops the module cache and refetches so a new logo shows at once', async () => {
    get.mockResolvedValueOnce({ data: branding(null) }).mockResolvedValueOnce({ data: branding('https://cdn/new.png') })
    const { result } = setup()
    await waitFor(() => expect(result.current.b.isLoading).toBe(false))
    expect(result.current.b.logoUrl).toBeNull()
    await act(async () => {
      await result.current.refresh()
    })
    await waitFor(() => expect(result.current.b.logoUrl).toBe('https://cdn/new.png'))
    expect(get).toHaveBeenCalledTimes(2)
  })
})
