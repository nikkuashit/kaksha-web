import { useEffect, useState } from 'react'
import { SchoolApiService } from '../services/api/schoolApi'
import { SchoolData } from '../types/school.types'

interface UseSchoolDataResult {
  data: SchoolData | null
  loading: boolean
  error: string | null
  refetch: () => void
}

export function useSchoolData(slug: string): UseSchoolDataResult {
  const [data, setData] = useState<SchoolData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const api = SchoolApiService.getInstance()
      const schoolData = await api.getSchoolData(slug)
      setData(schoolData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load school data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (slug) {
      fetchData()
    }
  }, [slug])

  return {
    data,
    loading,
    error,
    refetch: fetchData
  }
}