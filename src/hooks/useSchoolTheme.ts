import { useEffect } from 'react'
import { useCustomTheme } from '../lib/theme/ThemeProvider'
import type { SchoolData } from '../types/school.types'

/**
 * Hook to automatically apply school-specific themes when school data loads
 */
export function useSchoolTheme(schoolData: SchoolData | null) {
  const { loadSchoolTheme } = useCustomTheme()

  useEffect(() => {
    if (schoolData) {
      loadSchoolTheme(schoolData)
    }
  }, [schoolData, loadSchoolTheme])
}

/**
 * Hook that combines school data fetching with automatic theme application
 */
export function useSchoolDataWithTheme(_slug: string) {
  // You can import your existing useSchoolData hook here
  // const { data, loading, error } = useSchoolData(_slug)
  // useSchoolTheme(data)
  // return { data, loading, error }
}