import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface Page {
  id: string
  title: string
  slug: string
  description: string
  hero_image: string | null
  is_published: boolean
  meta_title?: string
  meta_description?: string
  created_at: string
  updated_at: string
}

interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface PageCreateInput {
  title: string
  slug: string
  description: string
  hero_image?: File
  is_published?: boolean
  meta_title?: string
  meta_description?: string
}

export interface PageUpdateInput {
  title?: string
  slug?: string
  description?: string
  hero_image?: File | null
  is_published?: boolean
  meta_title?: string
  meta_description?: string
}

class PagesApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getPages(): Promise<Page[]> {
    // Fetch all pages (handle pagination by fetching all results)
    const allPages: Page[] = []
    let nextUrl: string | null = `${API_BASE_URL}/cms/pages/`

    while (nextUrl) {
      const response: { data: PaginatedResponse<Page> } = await axios.get<PaginatedResponse<Page>>(nextUrl, {
        headers: this.getAuthHeaders()
      })
      allPages.push(...response.data.results)
      nextUrl = response.data.next
    }

    return allPages
  }

  async getPage(slug: string): Promise<Page> {
    // Use query parameter filtering for slugs with slashes (e.g., "activity/recent")
    // The backend lookup_field='slug' doesn't handle path-style slugs well
    const response = await axios.get(`${API_BASE_URL}/cms/pages/`, {
      params: { slug: slug },
      headers: this.getAuthHeaders()
    })

    // The response is paginated, so we need to get the first result
    const results = response.data.results || response.data
    if (Array.isArray(results) && results.length > 0) {
      return results[0]
    }

    throw new Error(`Page not found: ${slug}`)
  }

  async getPageById(id: string): Promise<Page> {
    const response = await axios.get(`${API_BASE_URL}/cms/pages/${id}/`, {
      headers: this.getAuthHeaders()
    })
    return response.data
  }

  async createPage(data: PageCreateInput): Promise<Page> {
    const formData = new FormData()
    formData.append('title', data.title)
    formData.append('slug', data.slug)
    formData.append('description', data.description)
    if (data.hero_image) {
      formData.append('hero_image', data.hero_image)
    }
    if (data.is_published !== undefined) {
      formData.append('is_published', String(data.is_published))
    }
    if (data.meta_title) {
      formData.append('meta_title', data.meta_title)
    }
    if (data.meta_description) {
      formData.append('meta_description', data.meta_description)
    }

    const response = await axios.post(`${API_BASE_URL}/cms/pages/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async updatePage(id: string, data: PageUpdateInput): Promise<Page> {
    const formData = new FormData()

    if (data.title !== undefined) {
      formData.append('title', data.title)
    }
    if (data.slug !== undefined) {
      formData.append('slug', data.slug)
    }
    if (data.description !== undefined) {
      formData.append('description', data.description)
    }
    if (data.hero_image !== undefined) {
      if (data.hero_image === null) {
        formData.append('hero_image', '')
      } else {
        formData.append('hero_image', data.hero_image)
      }
    }
    if (data.is_published !== undefined) {
      formData.append('is_published', String(data.is_published))
    }
    if (data.meta_title !== undefined) {
      formData.append('meta_title', data.meta_title)
    }
    if (data.meta_description !== undefined) {
      formData.append('meta_description', data.meta_description)
    }

    // Use page ID for updates (not slug, since slugs can have slashes)
    const response = await axios.patch(`${API_BASE_URL}/cms/pages/${id}/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async deletePage(id: string): Promise<void> {
    // Use page ID for deletion (not slug, since slugs can have slashes)
    await axios.delete(`${API_BASE_URL}/cms/pages/${id}/`, {
      headers: this.getAuthHeaders()
    })
  }
}

export const pagesApi = new PagesApiService()
