import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSchoolData } from './useSchoolData'
import { translationService } from '../services/translationService'
import { SchoolData } from '../types/school.types'

interface UseTranslatedSchoolDataResult {
  data: SchoolData | null
  loading: boolean
  error: string | null
  refetch: () => void
}

export function useTranslatedSchoolData(slug: string): UseTranslatedSchoolDataResult {
  const { i18n } = useTranslation()
  const { data: originalData, loading: originalLoading, error, refetch } = useSchoolData(slug)
  const [translatedData, setTranslatedData] = useState<SchoolData | null>(null)
  const [translating, setTranslating] = useState(false)
  
  useEffect(() => {
    const translateData = async () => {
      if (!originalData || i18n.language === 'en') {
        setTranslatedData(originalData)
        return
      }
      
      setTranslating(true)
      try {
        const translated = await translationService.translateSchoolData(originalData, i18n.language)
        setTranslatedData(translated)
      } catch (err) {
        console.error('Translation error:', err)
        // Fallback to original data if translation fails
        setTranslatedData(originalData)
      } finally {
        setTranslating(false)
      }
    }
    
    translateData()
  }, [originalData, i18n.language])
  
  return {
    data: translatedData,
    loading: originalLoading || translating,
    error,
    refetch
  }
}