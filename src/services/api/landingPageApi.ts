/**
 * Landing Page API Service
 *
 * Handles API calls for fetching landing page sections
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface LandingPageAttachment {
  id: string
  title: string
  description?: string
  file: string
  file_size: number
  file_type: string
  category: string
}

export type LandingPageWidth = 'full' | 'half' | 'third' | 'two-thirds'

export interface LandingPageSection {
  id: string
  title: string
  slug: string
  section_type: 'hero' | 'about' | 'features' | 'gallery' | 'news' | 'events' | 'contact' | 'principal' | 'courses' | 'custom'
  content: Record<string, unknown>
  background_color?: string
  background_image?: string
  landing_page_order: number
  landing_page_width?: LandingPageWidth
  page?: string | null
  page_title?: string | null
  page_slug?: string | null
  page_description?: string | null
  page_hero_image?: string | null
  display_title?: string
  attachments?: LandingPageAttachment[]
}

export interface LandingPageResponse {
  school: {
    id: string
    name: string
    slug: string
  }
  sections: LandingPageSection[]
}

export const landingPageService = {
  /**
   * Get all landing page sections
   * Backend auto-detects the school (single-school scenario)
   */
  async getLandingPageData(): Promise<LandingPageResponse> {
    const response = await axios.get<LandingPageResponse>(
      `${API_BASE_URL}/api/cms/landing-page/`
    )
    return response.data
  }
}
