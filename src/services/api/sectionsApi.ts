/**
 * Sections API Service
 *
 * Handles CRUD operations for dynamic content sections
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export type LandingPageWidth = 'full' | 'half' | 'third' | 'two-thirds' | 'quarter' | 'three-quarters'

export interface Section {
  id: string
  organization: string
  school: string
  page: string | null
  title: string
  slug: string
  section_type: 'hero' | 'about' | 'features' | 'gallery' | 'news' | 'events' | 'contact' | 'principal' | 'courses' | 'custom'
  content: Record<string, unknown>
  display_order: number
  is_visible: boolean
  background_color?: string
  background_image?: string | null
  show_in_landing_page: boolean
  landing_page_order: number
  landing_page_width: LandingPageWidth
  created_at: string
  updated_at: string
}

interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface SectionCreateInput {
  page?: string | null
  title: string
  slug: string
  section_type: Section['section_type']
  content?: Record<string, unknown>
  display_order?: number
  is_visible?: boolean
  background_color?: string
  background_image?: File | null
  show_in_landing_page?: boolean
  landing_page_order?: number
  landing_page_width?: LandingPageWidth
}

export interface SectionUpdateInput {
  page?: string | null
  title?: string
  slug?: string
  section_type?: Section['section_type']
  content?: Record<string, unknown>
  display_order?: number
  is_visible?: boolean
  background_color?: string
  background_image?: File | null
  show_in_landing_page?: boolean
  landing_page_order?: number
  landing_page_width?: LandingPageWidth
}

class SectionsApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async getSections(params?: { page_id?: string; section_type?: string }): Promise<Section[]> {
    const allSections: Section[] = []
    let nextUrl: string | null = `${API_BASE_URL}/cms/sections/`

    // Add query parameters
    // Note: Use 'page_id' instead of 'page' to avoid conflict with DRF pagination
    if (params) {
      const queryParams = new URLSearchParams()
      if (params.page_id) queryParams.set('page_id', params.page_id)
      if (params.section_type) queryParams.set('section_type', params.section_type)
      if (queryParams.toString()) {
        nextUrl += `?${queryParams.toString()}`
      }
    }

    while (nextUrl) {
      const response: { data: PaginatedResponse<Section> } = await axios.get<PaginatedResponse<Section>>(nextUrl, {
        headers: this.getAuthHeaders()
      })
      allSections.push(...response.data.results)
      nextUrl = response.data.next
    }

    return allSections
  }

  async getSection(id: string): Promise<Section> {
    const response = await axios.get(`${API_BASE_URL}/cms/sections/${id}/`, {
      headers: this.getAuthHeaders()
    })
    return response.data
  }

  async getSectionByPageId(pageId: string): Promise<Section | null> {
    try {
      const sections = await this.getSections({ page_id: pageId })
      return sections.length > 0 ? sections[0] : null
    } catch {
      return null
    }
  }

  async createSection(data: SectionCreateInput): Promise<Section> {
    const formData = new FormData()

    formData.append('title', data.title)
    formData.append('slug', data.slug)
    formData.append('section_type', data.section_type)

    if (data.page) {
      formData.append('page', data.page)
    }
    if (data.content) {
      formData.append('content', JSON.stringify(data.content))
    }
    if (data.display_order !== undefined) {
      formData.append('display_order', String(data.display_order))
    }
    if (data.is_visible !== undefined) {
      formData.append('is_visible', String(data.is_visible))
    }
    if (data.background_color) {
      formData.append('background_color', data.background_color)
    }
    if (data.background_image) {
      formData.append('background_image', data.background_image)
    }
    if (data.show_in_landing_page !== undefined) {
      formData.append('show_in_landing_page', String(data.show_in_landing_page))
    }
    if (data.landing_page_order !== undefined) {
      formData.append('landing_page_order', String(data.landing_page_order))
    }
    if (data.landing_page_width) {
      formData.append('landing_page_width', data.landing_page_width)
    }

    const response = await axios.post(`${API_BASE_URL}/cms/sections/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async updateSection(id: string, data: SectionUpdateInput): Promise<Section> {
    const formData = new FormData()

    if (data.title !== undefined) {
      formData.append('title', data.title)
    }
    if (data.slug !== undefined) {
      formData.append('slug', data.slug)
    }
    if (data.section_type !== undefined) {
      formData.append('section_type', data.section_type)
    }
    if (data.page !== undefined) {
      formData.append('page', data.page ?? '')
    }
    if (data.content !== undefined) {
      formData.append('content', JSON.stringify(data.content))
    }
    if (data.display_order !== undefined) {
      formData.append('display_order', String(data.display_order))
    }
    if (data.is_visible !== undefined) {
      formData.append('is_visible', String(data.is_visible))
    }
    if (data.background_color !== undefined) {
      formData.append('background_color', data.background_color)
    }
    if (data.background_image !== undefined) {
      if (data.background_image === null) {
        formData.append('background_image', '')
      } else {
        formData.append('background_image', data.background_image)
      }
    }
    if (data.show_in_landing_page !== undefined) {
      formData.append('show_in_landing_page', String(data.show_in_landing_page))
    }
    if (data.landing_page_order !== undefined) {
      formData.append('landing_page_order', String(data.landing_page_order))
    }
    if (data.landing_page_width !== undefined) {
      formData.append('landing_page_width', data.landing_page_width)
    }

    const response = await axios.patch(`${API_BASE_URL}/cms/sections/${id}/`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  async deleteSection(id: string): Promise<void> {
    await axios.delete(`${API_BASE_URL}/cms/sections/${id}/`, {
      headers: this.getAuthHeaders()
    })
  }

  async toggleLandingPage(id: string, showInLandingPage: boolean, landingPageOrder?: number): Promise<Section> {
    return this.updateSection(id, {
      show_in_landing_page: showInLandingPage,
      landing_page_order: landingPageOrder
    })
  }

  async getLandingPageSections(): Promise<Section[]> {
    const allSections = await this.getSections()
    return allSections
      .filter(section => section.show_in_landing_page)
      .sort((a, b) => a.landing_page_order - b.landing_page_order)
  }

  async reorderLandingPageSections(items: { id: string; landing_page_order: number }[]): Promise<void> {
    // Update each section's landing page order
    await Promise.all(
      items.map(item =>
        this.updateSection(item.id, { landing_page_order: item.landing_page_order })
      )
    )
  }
}

export const sectionsApi = new SectionsApiService()
