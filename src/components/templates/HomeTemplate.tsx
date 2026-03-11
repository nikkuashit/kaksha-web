import { useMemo } from 'react'
import { SchoolData, PageSection, LandingPageWidth } from '../../types/school.types'
import { SchoolSlider } from '../molecules/SchoolSlider'
import { DynamicSectionRenderer } from '../organisms/DynamicSectionRenderer'
import { useLandingPageData, type LandingPageSection } from '../../hooks/useLandingPageData'

interface HomeTemplateProps {
  data: SchoolData
  currentSlug?: string
}

/**
 * Transform API section to frontend PageSection format
 */
function transformApiSectionToPageSection(apiSection: LandingPageSection): PageSection {
  return {
    id: apiSection.id,
    menuItemId: apiSection.page ?? '',
    type: apiSection.section_type,
    title: apiSection.title,
    displayTitle: apiSection.display_title,
    subtitle: undefined,
    content: apiSection.content,
    showInLandingPage: true,
    order: apiSection.landing_page_order,
    enabled: true,
    heroImage: apiSection.page_hero_image,
    pageSlug: apiSection.page_slug,
    attachments: apiSection.attachments,
    width: apiSection.landing_page_width || 'full',
    settings: {
      backgroundColor: apiSection.background_color,
      backgroundImage: apiSection.background_image,
    }
  }
}

/**
 * Get the CSS class for grid column span based on section width
 */
function getWidthClass(width: LandingPageWidth | undefined): string {
  switch (width) {
    case 'quarter':
      return 'lg:col-span-3'
    case 'third':
      return 'lg:col-span-4'
    case 'half':
      return 'lg:col-span-6'
    case 'two-thirds':
      return 'lg:col-span-8'
    case 'three-quarters':
      return 'lg:col-span-9'
    case 'full':
    default:
      return 'lg:col-span-12'
  }
}

/**
 * Check if a section has partial width (should be grouped with others)
 */
function isPartialWidth(width: LandingPageWidth | undefined): boolean {
  return width === 'quarter' || width === 'third' || width === 'half' || width === 'two-thirds' || width === 'three-quarters'
}

/**
 * Get the column count for a width (out of 12)
 */
function getWidthColumns(width: LandingPageWidth | undefined): number {
  switch (width) {
    case 'quarter':
      return 3
    case 'third':
      return 4
    case 'half':
      return 6
    case 'two-thirds':
      return 8
    case 'three-quarters':
      return 9
    case 'full':
    default:
      return 12
  }
}

/**
 * Group sections for side-by-side rendering
 * Consecutive partial-width sections are grouped together if their widths fit in one row (12 columns)
 * Full-width sections always get their own snap section
 */
function groupSectionsByOrder(sections: PageSection[]): PageSection[][] {
  const result: PageSection[][] = []

  // Sort sections by order first
  const sortedSections = [...sections].sort((a, b) => a.order - b.order)

  let currentGroup: PageSection[] = []
  let currentColumnsUsed = 0

  for (const section of sortedSections) {
    const sectionColumns = getWidthColumns(section.width)

    if (!isPartialWidth(section.width)) {
      // Full-width section: flush current group and add this as its own group
      if (currentGroup.length > 0) {
        result.push(currentGroup)
        currentGroup = []
        currentColumnsUsed = 0
      }
      result.push([section])
    } else {
      // Partial-width section: check if it fits in current row
      if (currentColumnsUsed + sectionColumns <= 12) {
        // Fits in current row
        currentGroup.push(section)
        currentColumnsUsed += sectionColumns
      } else {
        // Doesn't fit - start a new row
        if (currentGroup.length > 0) {
          result.push(currentGroup)
        }
        currentGroup = [section]
        currentColumnsUsed = sectionColumns
      }
    }
  }

  // Don't forget the last group
  if (currentGroup.length > 0) {
    result.push(currentGroup)
  }

  return result
}

export function HomeTemplate({ data }: HomeTemplateProps) {
  // Fetch landing page sections from API (backend auto-detects school)
  const { data: landingPageData } = useLandingPageData()

  // Safety check for data and navigation
  if (!data?.config?.navigation) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Loading...</h1>
          <p className="text-gray-600">Please wait while we load the school data.</p>
        </div>
      </div>
    )
  }

  // Transform API sections to frontend format and merge with local data
  const landingSections = useMemo(() => {
    // If API data is available, use it
    if (landingPageData?.sections && landingPageData.sections.length > 0) {
      return landingPageData.sections.map(transformApiSectionToPageSection)
    }

    // Fallback to local data.sections if API returns empty
    return data.sections
      ?.filter(section => section.showInLandingPage && section.enabled)
      .sort((a, b) => a.order - b.order) || []
  }, [landingPageData, data.sections])

  // Group all sections by order for side-by-side rendering
  // No longer hardcoding about/news - all sections respect landing page admin config
  const groupedSections = useMemo(() => groupSectionsByOrder(landingSections), [landingSections])

  return (
    <div className="relative">
      {/* Main Content with scroll snap */}
      <div className="relative h-screen overflow-y-auto snap-container">

        {/* Slider - First snap point */}
        <section className="relative snap-section">
          {/* School Slider Block */}
          <SchoolSlider />
        </section>

        {/* All Sections - Dynamically rendered based on landing page admin config */}
        {groupedSections.map((sectionGroup, groupIndex) => (
          <section key={`group-${groupIndex}`} className="relative min-h-screen snap-section bg-background">
            <div className="min-h-screen flex items-start justify-center pt-24 pb-32">
              <div className="w-full max-w-screen-2xl mx-auto px-6 sm:px-8 lg:px-12">
                {/* Always use grid to respect width configuration */}
                <div className="grid grid-cols-12 gap-8">
                  {sectionGroup.map(section => (
                    <div key={section.id} className={`col-span-12 ${getWidthClass(section.width)}`}>
                      <DynamicSectionRenderer section={section} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Next section preview - only show if not the last section */}
            {groupIndex < groupedSections.length - 1 && (
              <div className="absolute bottom-0 left-0 right-0 h-[20vh] bg-background/80 pointer-events-none">
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-bounce mb-4">
                      <svg className="w-6 h-6 mx-auto text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                      </svg>
                    </div>
                    <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Scroll to Continue</p>
                    <h3 className="text-2xl font-bold text-primary">{groupedSections[groupIndex + 1]?.[0]?.title ?? 'Next Section'}</h3>
                  </div>
                </div>
              </div>
            )}
          </section>
        ))}


      </div>
    </div>
  )
}