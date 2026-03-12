import { useEffect, useState } from 'react'
import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface PageData {
  id: string
  title: string
  slug: string
  description: string
  hero_image: string | null
  is_published: boolean
  meta_title?: string
  meta_description?: string
  sections?: Array<{
    id: string
    title: string
    slug: string
    section_type: string
    content: Record<string, unknown>
    display_order: number
    is_visible: boolean
  }>
}

interface UsePageDataResult {
  data: PageData | null
  loading: boolean
  error: string | null
  refetch: () => void
}

export function usePageData(slug: string): UsePageDataResult {
  const [data, setData] = useState<PageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    if (!slug) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      // URL-encode the slug to handle slashes properly (e.g., "about/about-us" -> "about%2Fabout-us")
      const encodedSlug = encodeURIComponent(slug)
      const response = await axios.get(`${API_BASE_URL}/cms/pages/${encodedSlug}/`)
      setData(response.data)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setError('Page not found')
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load page data')
      }
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [slug])

  return {
    data,
    loading,
    error,
    refetch: fetchData
  }
}
