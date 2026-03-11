import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { GenericPageTemplate } from '../components/templates/GenericPageTemplate'
import { useTranslatedSchoolData } from '../hooks/useTranslatedSchoolData'
import { usePageData } from '../hooks/usePageData'
import { translationService } from '../services/translationService'
import { useEffect, useState, useMemo } from 'react'
import { PageContent, PageAttachment } from '../types/school.types'
import { attachmentsApi } from '../services/api/attachmentsApi'

export const Route = createFileRoute('/$slug')({
  component: SlugPage,
})

function SlugPage() {
  const { slug } = Route.useParams()
  const { i18n } = useTranslation()
  const { data: apiPageData, loading: apiLoading, error: pageError } = usePageData(slug)
  const { data: schoolData, loading: schoolLoading, error: schoolError } = useTranslatedSchoolData('stvincentpallottikorba')

  // Fetch attachments for this page using the actual page slug from database
  const [attachments, setAttachments] = useState<PageAttachment[]>([])
  const [attachmentsLoading, setAttachmentsLoading] = useState(true)

  useEffect(() => {
    const fetchAttachments = async () => {
      // Use the actual slug from apiPageData (which contains the database slug format)
      const pageSlug = apiPageData?.slug
      if (!pageSlug) {
        setAttachmentsLoading(false)
        return
      }

      try {
        setAttachmentsLoading(true)
        const data = await attachmentsApi.getAttachments(pageSlug)
        setAttachments(data as unknown as PageAttachment[])
      } catch (error) {
        console.error('Error fetching attachments:', error)
        setAttachments([])
      } finally {
        setAttachmentsLoading(false)
      }
    }

    fetchAttachments()
  }, [apiPageData?.slug])

  // Transform API data to PageContent format
  const originalContent = useMemo<PageContent | undefined>(() => {
    if (apiPageData) {
      return {
        title: apiPageData.title,
        description: apiPageData.description,
        heroImage: apiPageData.hero_image || '',
        sections: apiPageData.sections || [],
        attachments: attachments
      }
    }
    return undefined
  }, [apiPageData, attachments])

  const [translatedContent, setTranslatedContent] = useState(originalContent)

  // Translate page content when language changes
  useEffect(() => {
    const translateContent = async () => {
      if (!originalContent || i18n.language === 'en') {
        setTranslatedContent(originalContent)
        return
      }

      try {
        const translated = await translationService.translateObject(originalContent, i18n.language)
        setTranslatedContent(translated as PageContent)
      } catch (error) {
        console.error('Error translating page content:', error)
        setTranslatedContent(originalContent)
      }
    }

    translateContent()
  }, [originalContent, i18n.language])

  const content = translatedContent
  const loading = apiLoading || schoolLoading || attachmentsLoading

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (schoolError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading Page</h1>
          <p className="text-muted-foreground">{schoolError}</p>
        </div>
      </div>
    )
  }

  // Show 404 if page not found in API
  if (pageError || !content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
          <p className="text-gray-600 mb-2">Page Not Found</p>
          <p className="text-sm text-gray-500 mb-8">The page "/{slug}" could not be found.</p>
          <a href="/" className="px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-300">
            Go Home
          </a>
        </div>
      </div>
    )
  }

  // Show error if schoolData not available
  if (!schoolData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading School Data</h1>
          <p className="text-muted-foreground">Unable to load school information.</p>
        </div>
      </div>
    )
  }

  return (
    <GenericPageTemplate
      content={content}
      schoolData={schoolData}
      currentSlug={slug}
    />
  )
}
