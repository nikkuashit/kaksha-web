import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { GenericPageTemplate } from '../components/templates/GenericPageTemplate'
import { pageContent } from '../data/pageContent'
import { useTranslatedSchoolData } from '../hooks/useTranslatedSchoolData'
import { translationService } from '../services/translationService'
import { useEffect, useState } from 'react'

export const Route = createFileRoute('/$parent/$child')({
  component: NestedPage,
})

function NestedPage() {
  const { parent, child } = Route.useParams()
  const { i18n, t } = useTranslation()

  // Create the slug from parent and child params (e.g., "about-us" from "/about/about-us")
  const slug = child
  const originalContent = pageContent[slug]
  const [translatedContent, setTranslatedContent] = useState(originalContent)
  const { data: schoolData, loading, error } = useTranslatedSchoolData('stvincentpallottikorba')

  // Translate page content when language changes
  useEffect(() => {
    const translateContent = async () => {
      if (!originalContent || i18n.language === 'en') {
        setTranslatedContent(originalContent)
        return
      }

      try {
        const translated = await translationService.translateObject(originalContent, i18n.language)
        setTranslatedContent(translated)
      } catch (error) {
        console.error('Error translating page content:', error)
        setTranslatedContent(originalContent)
      }
    }

    translateContent()
  }, [originalContent, i18n.language])

  const content = translatedContent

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

  return (
    <GenericPageTemplate
      content={content}
      schoolData={schoolData}
      currentSlug={`${parent}/${child}`}
    />
  )
}