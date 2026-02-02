import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { GenericPageTemplate } from '../components/templates/GenericPageTemplate'
import { pageContent } from '../data/pageContent'
import { useTranslatedSchoolData } from '../hooks/useTranslatedSchoolData'
import { usePageData } from '../hooks/usePageData'
import { translationService } from '../services/translationService'
import { useEffect, useState, useMemo } from 'react'
import { PageContent } from '../types/school.types'

export const Route = createFileRoute('/$parent/$child')({
  component: NestedPage,
})

function NestedPage() {
  const { parent, child } = Route.useParams()
  const { i18n } = useTranslation()

  // Create the full slug from parent and child params (e.g., "downloads/booklist")
  const fullSlug = `${parent}/${child}`
  const staticContent = pageContent[child] || pageContent[fullSlug]
  const { data: apiPageData, loading: apiLoading } = usePageData(fullSlug)
  const { data: schoolData, loading: schoolLoading, error } = useTranslatedSchoolData('stvincentpallottikorba')

  // Transform API data to PageContent format, or fall back to static content
  const originalContent = useMemo<PageContent | undefined>(() => {
    if (apiPageData) {
      return {
        title: apiPageData.title,
        description: apiPageData.description,
        heroImage: apiPageData.hero_image || ''
      }
    }
    return staticContent
  }, [apiPageData, staticContent])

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
  const loading = apiLoading || schoolLoading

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
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading Content</h1>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    )
  }

  // Show 404 if no content found
  if (!content && !loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-muted-foreground mb-4">404</h1>
          <p className="text-lg text-muted-foreground mb-8">Page Not Found</p>
          <p className="text-sm text-muted-foreground">
            The page {parent}/{child} could not be found.
          </p>
        </div>
      </div>
    )
  }

  // Don't render if schoolData or content is not available
  if (!schoolData || !content) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <GenericPageTemplate
      content={content}
      schoolData={schoolData}
      currentSlug={`${parent}/${child}`}
    />
  )
}