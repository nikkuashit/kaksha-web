/**
 * Landing Page Data Hook
 *
 * React Query hook for fetching landing page sections from the API
 */

import { useQuery } from '@tanstack/react-query'
import { landingPageService, type LandingPageResponse, type LandingPageSection } from '../services/api/landingPageApi'

const QUERY_KEY = 'landing-page'

/**
 * Hook to fetch landing page sections for a school
 */
export function useLandingPageData(schoolSlug: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [QUERY_KEY, schoolSlug],
    queryFn: () => landingPageService.getLandingPageData(schoolSlug),
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: options?.enabled !== false && !!schoolSlug,
  })
}

/**
 * Hook to fetch landing page sections by school ID
 */
export function useLandingPageDataById(schoolId: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: [QUERY_KEY, 'by-id', schoolId],
    queryFn: () => landingPageService.getLandingPageDataById(schoolId),
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: options?.enabled !== false && !!schoolId,
  })
}

/**
 * Utility function to get a section by type from the response
 */
export function getSectionByType(
  sections: LandingPageSection[],
  sectionType: LandingPageSection['section_type']
): LandingPageSection | undefined {
  return sections.find(section => section.section_type === sectionType)
}

/**
 * Utility function to get all sections of a specific type
 */
export function getSectionsByType(
  sections: LandingPageSection[],
  sectionType: LandingPageSection['section_type']
): LandingPageSection[] {
  return sections.filter(section => section.section_type === sectionType)
}

// Re-export types for convenience
export type { LandingPageResponse, LandingPageSection }
