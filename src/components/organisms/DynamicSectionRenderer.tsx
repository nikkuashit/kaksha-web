import type { CSSProperties } from 'react'
import { PageSection, Event, Course, SectionAttachment } from '../../types/school.types'

/**
 * Helper function to format file size
 */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Get file icon based on file type
 */
function getFileIcon(fileType: string): string {
  const type = fileType.toLowerCase()
  if (type.includes('pdf')) return '📄'
  if (type.includes('image') || type.includes('png') || type.includes('jpg') || type.includes('jpeg')) return '🖼️'
  if (type.includes('video') || type.includes('mp4')) return '🎬'
  if (type.includes('audio') || type.includes('mp3')) return '🎵'
  if (type.includes('zip') || type.includes('rar')) return '📦'
  if (type.includes('doc') || type.includes('word')) return '📝'
  if (type.includes('xls') || type.includes('excel')) return '📊'
  if (type.includes('ppt') || type.includes('powerpoint')) return '📽️'
  return '📎'
}

/**
 * Check if file type is an image
 */
function isImageFile(fileType: string): boolean {
  const type = fileType.toLowerCase()
  return type.includes('image') || type.includes('png') || type.includes('jpg') || type.includes('jpeg') || type.includes('gif') || type.includes('webp')
}

/**
 * Attachments display component - Card grid layout with 3 columns
 */
function AttachmentsSection({ attachments }: { attachments: SectionAttachment[] }) {
  if (!attachments || attachments.length === 0) return null

  return (
    <div className="mt-8 pt-6 border-t border-gray-100">
      <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>
        Attachments & Downloads
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {attachments.map((attachment) => {
          const isImage = isImageFile(attachment.file_type)

          return (
            <a
              key={attachment.id}
              href={attachment.file}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col bg-white rounded-xl border border-gray-200 hover:border-primary/30 shadow-sm hover:shadow-lg transition-all duration-300 group overflow-hidden"
            >
              {/* Image preview or icon */}
              {isImage ? (
                <div className="relative w-full h-40 bg-gray-100 overflow-hidden">
                  <img
                    src={attachment.file}
                    alt={attachment.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white/90 rounded-full p-3 shadow-lg">
                      <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </div>
                  </div>
                  {/* File type badge */}
                  <span className="absolute top-2 right-2 px-2 py-1 text-xs font-medium bg-white/90 text-gray-600 rounded-full uppercase shadow-sm">
                    {attachment.file_type.split('/').pop() || attachment.file_type}
                  </span>
                </div>
              ) : (
                <div className="relative w-full h-32 bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
                  <span className="text-5xl">{getFileIcon(attachment.file_type)}</span>
                  {/* File type badge */}
                  <span className="absolute top-2 right-2 px-2 py-1 text-xs font-medium bg-white text-gray-600 rounded-full uppercase shadow-sm">
                    {attachment.file_type.split('/').pop() || attachment.file_type}
                  </span>
                </div>
              )}

              {/* Content */}
              <div className="p-4 flex flex-col flex-1">
                {/* Title */}
                <h5 className="text-sm font-semibold text-gray-800 group-hover:text-primary mb-1 line-clamp-2">
                  {attachment.title}
                </h5>

                {/* Description */}
                {attachment.description && (
                  <p className="text-xs text-gray-500 mb-2 line-clamp-2">{attachment.description}</p>
                )}

                {/* File size and download indicator */}
                <div className="mt-auto pt-3 flex items-center justify-between border-t border-gray-100">
                  <span className="text-xs text-gray-400">
                    {formatFileSize(attachment.file_size)}
                  </span>
                  <div className="flex items-center gap-1 text-xs font-medium text-primary">
                    <span>Download</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </div>
                </div>
              </div>
            </a>
          )
        })}
      </div>
    </div>
  )
}
import { AboutSection } from '../molecules/AboutSection'
import { NewsSection } from '../molecules/NewsSection'
import { PrincipalMessage } from '../molecules/PrincipalMessage'
import { CoursesSection } from '../molecules/CoursesSection'
import { EventsSection } from '../molecules/EventsSection'
import { GallerySection } from '../molecules/GallerySection'

interface DynamicSectionRendererProps {
  section: PageSection
}

/**
 * Normalize events content from API format to component format
 * API may return { items: [...] } or just an array or a different structure
 */
function normalizeEvents(content: unknown): Event[] {
  if (!content) return []

  // If content is already an array of Event objects
  if (Array.isArray(content)) {
    // Check if items are strings (legacy format) or proper Event objects
    if (content.length > 0 && typeof content[0] === 'string') {
      // Convert string items to Event objects
      return content.map((item, index) => ({
        id: `event-${index}`,
        title: item as string,
        description: '',
        date: new Date().toISOString(),
        image: '/placeholder-event.jpg',
        category: 'other' as const
      }))
    }
    return content as Event[]
  }

  // If content is an object with items array
  if (typeof content === 'object' && content !== null && 'items' in content) {
    const items = (content as { items: unknown }).items
    if (Array.isArray(items)) {
      if (items.length > 0 && typeof items[0] === 'string') {
        return items.map((item, index) => ({
          id: `event-${index}`,
          title: item as string,
          description: '',
          date: new Date().toISOString(),
          image: '/placeholder-event.jpg',
          category: 'other' as const
        }))
      }
      return items as Event[]
    }
  }

  return []
}

/**
 * Normalize courses content from API format to component format
 */
function normalizeCourses(content: unknown): Course[] {
  if (!content) return []

  if (Array.isArray(content)) {
    if (content.length > 0 && typeof content[0] === 'string') {
      return content.map((item, index) => ({
        id: `course-${index}`,
        title: item as string,
        description: '',
        image: '/placeholder-course.jpg'
      }))
    }
    return content as Course[]
  }

  if (typeof content === 'object' && content !== null && 'items' in content) {
    const items = (content as { items: unknown }).items
    if (Array.isArray(items)) {
      if (items.length > 0 && typeof items[0] === 'string') {
        return items.map((item, index) => ({
          id: `course-${index}`,
          title: item as string,
          description: '',
          image: '/placeholder-course.jpg'
        }))
      }
      return items as Course[]
    }
  }

  return []
}

export function DynamicSectionRenderer({ section }: DynamicSectionRendererProps) {
  if (!section.enabled) {
    return null
  }

  // Use displayTitle if available, otherwise fall back to title
  const sectionTitle = section.displayTitle || section.title

  // Build style object for background (use inline style for dynamic colors)
  const containerStyle: CSSProperties = {}
  if (section.settings?.backgroundColor) {
    containerStyle.backgroundColor = section.settings.backgroundColor
  }
  if (section.settings?.backgroundImage) {
    containerStyle.backgroundImage = `url(${section.settings.backgroundImage})`
    containerStyle.backgroundSize = 'cover'
    containerStyle.backgroundPosition = 'center'
  }

  const divProps = {
    style: Object.keys(containerStyle).length > 0 ? containerStyle : undefined
  }

  switch (section.type) {
    case 'hero':
      // Hero section is disabled - return null
      return null

    case 'about':
      return (
        <div key={section.id} {...divProps}>
          <AboutSection data={section} />
        </div>
      )

    case 'news':
      return (
        <div key={section.id} {...divProps}>
          <NewsSection data={section} />
        </div>
      )

    case 'principal':
      return (
        <div key={section.id} {...divProps}>
          <PrincipalMessage data={section.content} />
        </div>
      )

    case 'courses':
      return (
        <div key={section.id} {...divProps}>
          <CoursesSection courses={normalizeCourses(section.content)} />
        </div>
      )

    case 'events':
      return (
        <div key={section.id} {...divProps}>
          <EventsSection events={normalizeEvents(section.content)} />
        </div>
      )

    case 'gallery':
      return (
        <div key={section.id} {...divProps}>
          <GallerySection
            images={section.content.images}
            categories={section.content.categories}
          />
        </div>
      )

    case 'contact':
      return (
        <div key={section.id} {...divProps}>
          <div className="space-y-8">
            {/* Section Header - matching EventsSection style */}
            <div className="relative">
              <div className="absolute -left-4 top-0 w-1 h-16 bg-primary rounded-full"></div>
              <h2 className="text-4xl lg:text-5xl font-bold mb-4">
                <span className="text-primary">
                  {sectionTitle}
                </span>
              </h2>
              <div className="w-24 h-1 bg-primary rounded-full"></div>
            </div>

            {/* Card with white background */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
              <p className="text-gray-500">Contact information will be displayed here.</p>
            </div>
          </div>
        </div>
      )

    case 'custom':
      // Handle content that can be either a string (HTML) or an object with description/content
      const customContent = (() => {
        if (typeof section.content === 'string') {
          return section.content
        }
        if (typeof section.content === 'object' && section.content !== null) {
          // Try to extract HTML content from common object properties
          const content = section.content as Record<string, unknown>
          return content.content || content.description || content.html || ''
        }
        return ''
      })()

      return (
        <div key={section.id} {...divProps}>
          <div className="space-y-8">
            {/* Section Header - matching EventsSection style */}
            {section.settings?.showTitle !== false && (
              <div className="relative">
                <div className="absolute -left-4 top-0 w-1 h-16 bg-primary rounded-full"></div>
                <h2 className="text-4xl lg:text-5xl font-bold mb-4">
                  <span className="text-primary">
                    {sectionTitle}
                  </span>
                </h2>
                <div className="w-24 h-1 bg-primary rounded-full"></div>
              </div>
            )}
            {section.subtitle && (
              <p className="text-muted-foreground text-base">{section.subtitle}</p>
            )}

            {/* Card with white background */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300">
              {/* Hero image from page */}
              {section.heroImage && (
                <div className="relative w-full h-48 sm:h-64 overflow-hidden">
                  <img
                    src={section.heroImage}
                    alt={sectionTitle}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
              )}
              <div className="p-6">
                {customContent ? (
                  <div
                    className="prose prose-sm max-w-none text-gray-600 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: String(customContent) }}
                  />
                ) : (
                  <p className="text-gray-500">No content available for this section.</p>
                )}

                {/* Attachments & Downloads */}
                {section.attachments && section.attachments.length > 0 && (
                  <AttachmentsSection attachments={section.attachments} />
                )}

                {/* Link to full page */}
                {section.pageSlug && (
                  <div className="mt-6 pt-4 border-t border-gray-100">
                    <a
                      href={`/${section.pageSlug}`}
                      className="inline-flex items-center px-6 py-2.5 bg-primary/10 hover:bg-primary text-primary hover:text-white font-medium rounded-lg border border-primary/20 hover:border-transparent transition-all duration-300 transform hover:scale-105"
                    >
                      Read More
                      <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )

    default:
      console.warn(`Unknown section type: ${section.type}`)
      // Try to extract content for unknown types
      const defaultContent = (() => {
        if (typeof section.content === 'string') {
          return section.content
        }
        if (typeof section.content === 'object' && section.content !== null) {
          const content = section.content as Record<string, unknown>
          return content.content || content.description || content.html || ''
        }
        return ''
      })()

      return (
        <div key={section.id} {...divProps}>
          <div className="space-y-8">
            {/* Section Header - matching EventsSection style */}
            <div className="relative">
              <div className="absolute -left-4 top-0 w-1 h-16 bg-primary rounded-full"></div>
              <h2 className="text-4xl lg:text-5xl font-bold mb-4">
                <span className="text-primary">
                  {sectionTitle}
                </span>
              </h2>
              <div className="w-24 h-1 bg-primary rounded-full"></div>
            </div>

            {/* Card with white background */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300">
              {/* Hero image from page */}
              {section.heroImage && (
                <div className="relative w-full h-48 sm:h-64 overflow-hidden">
                  <img
                    src={section.heroImage}
                    alt={sectionTitle}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
              )}
              <div className="p-6">
                {defaultContent ? (
                  <div
                    className="prose prose-sm max-w-none text-gray-600 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: String(defaultContent) }}
                  />
                ) : (
                  <p className="text-gray-500">Section type "{section.type}" is not yet implemented.</p>
                )}

                {/* Attachments & Downloads */}
                {section.attachments && section.attachments.length > 0 && (
                  <AttachmentsSection attachments={section.attachments} />
                )}

                {/* Link to full page */}
                {section.pageSlug && (
                  <div className="mt-6 pt-4 border-t border-gray-100">
                    <a
                      href={`/${section.pageSlug}`}
                      className="inline-flex items-center px-6 py-2.5 bg-primary/10 hover:bg-primary text-primary hover:text-white font-medium rounded-lg border border-primary/20 hover:border-transparent transition-all duration-300 transform hover:scale-105"
                    >
                      Read More
                      <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )
  }
}