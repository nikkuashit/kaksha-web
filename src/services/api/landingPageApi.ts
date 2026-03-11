/**
 * Landing Page API Service
 *
 * Handles API calls for fetching landing page sections
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export interface LandingPageSection {
  id: string
  title: string
  slug: string
  section_type: 'hero' | 'about' | 'features' | 'gallery' | 'news' | 'events' | 'contact' | 'principal' | 'courses' | 'custom'
  content: Record<string, unknown>
  background_color?: string
  background_image?: string
  landing_page_order: number
  page?: string | null
  page_title?: string | null
  page_slug?: string | null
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
   * Get all landing page sections for a school
   */
  async getLandingPageData(schoolSlug: string): Promise<LandingPageResponse> {
    const response = await axios.get<LandingPageResponse>(
      `${API_BASE_URL}/api/cms/landing-page/`,
      {
        params: { school_slug: schoolSlug }
      }
    )
    return response.data
  },

  /**
   * Get landing page sections by school ID
   */
  async getLandingPageDataById(schoolId: string): Promise<LandingPageResponse> {
    const response = await axios.get<LandingPageResponse>(
      `${API_BASE_URL}/api/cms/landing-page/`,
      {
        params: { school: schoolId }
      }
    )
    return response.data
  }
}
