import type { ReactElement } from 'react'
import { SchoolData, PageContent, PageSectionData, PageAttachment } from '../../types/school.types'
import { Footer } from '../layout/Footer'

/**
 * Render content based on its type
 */
function renderSectionContent(content: Record<string, unknown>) {
  const elements: ReactElement[] = []

  // Handle text field
  if (content.text && typeof content.text === 'string') {
    elements.push(
      <p key="text" className="text-gray-700 text-lg leading-relaxed mb-4">
        {content.text}
      </p>
    )
  }

  // Handle intro field
  if (content.intro && typeof content.intro === 'string') {
    elements.push(
      <p key="intro" className="text-gray-700 text-lg leading-relaxed mb-4">
        {content.intro}
      </p>
    )
  }

  // Handle additional field
  if (content.additional && typeof content.additional === 'string') {
    elements.push(
      <p key="additional" className="text-gray-600 text-base leading-relaxed mb-4 italic">
        {content.additional}
      </p>
    )
  }

  // Handle motto field
  if (content.motto && typeof content.motto === 'string') {
    elements.push(
      <div key="motto" className="bg-primary/10 border-l-4 border-primary px-4 py-3 mb-4 rounded-r">
        <p className="text-primary font-semibold text-lg">"{content.motto}"</p>
      </div>
    )
  }

  // Handle objectives/items array
  const listKey = content.objectives || content.items || content.features || content.list
  if (Array.isArray(listKey)) {
    elements.push(
      <ul key="list" className="space-y-3 mb-4">
        {listKey.map((item, index) => (
          <li key={index} className="flex items-start gap-3">
            <span className="flex-shrink-0 w-6 h-6 bg-primary/20 text-primary rounded-full flex items-center justify-center text-sm font-medium mt-0.5">
              {index + 1}
            </span>
            <span className="text-gray-700">{typeof item === 'string' ? item : JSON.stringify(item)}</span>
          </li>
        ))}
      </ul>
    )
  }

  // Handle documents array (for affiliation page)
  if (content.documents && Array.isArray(content.documents)) {
    elements.push(
      <div key="documents" className="grid gap-3">
        {(content.documents as {name: string; url?: string}[]).map((doc, index) => (
          <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <svg className="w-5 h-5 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-gray-700">{doc.name}</span>
            {doc.url && (
              <a href={doc.url} target="_blank" rel="noopener noreferrer" className="ml-auto text-primary hover:underline text-sm">
                View / Download
              </a>
            )}
          </div>
        ))}
      </div>
    )
  }

  return elements
}

/**
 * Render a single section
 */
function SectionRenderer({ section }: { section: PageSectionData }) {
  if (!section.is_visible) {return null}

  return (
    <div className="mb-8">
      <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-3">
        <span className="w-1 h-8 bg-primary rounded-full"></span>
        {section.title}
      </h3>
      <div className="pl-4">
        {renderSectionContent(section.content)}
      </div>
    </div>
  )
}

/**
 * Format file size for display
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) {return '0 Bytes'}
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))  } ${  sizes[i]}`
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

/**
 * Check if file type is an image
 */
function isImageFile(fileType: string): boolean {
  return fileType.startsWith('image/')
}

/**
 * Check if file type is PDF
 */
function isPdfFile(fileType: string): boolean {
  return fileType === 'application/pdf'
}

/**
 * Get icon for non-previewable files
 */
function getFileIcon(fileType: string): ReactElement {
  const iconClass = "w-12 h-12"

  if (fileType.includes('word') || fileType.includes('document')) {
    return (
      <svg className={`${iconClass} text-blue-600`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    )
  }

  if (fileType.includes('excel') || fileType.includes('spreadsheet')) {
    return (
      <svg className={`${iconClass} text-green-600`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
      </svg>
    )
  }

  return (
    <svg className={`${iconClass} text-gray-500`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  )
}

/**
 * Single attachment card with preview
 */
function AttachmentCard({ attachment }: { attachment: PageAttachment }) {
  const isImage = isImageFile(attachment.file_type)
  const isPdf = isPdfFile(attachment.file_type)

  return (
    <a
      href={attachment.file}
      target="_blank"
      rel="noopener noreferrer"
      className="group block bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden border border-gray-100"
    >
      {/* Preview Area */}
      <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
        {isImage ? (
          <img
            src={attachment.file}
            alt={attachment.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : isPdf ? (
          <div className="w-full h-full relative">
            <iframe
              src={`${attachment.file}#toolbar=0&navpanes=0&scrollbar=0`}
              className="w-full h-full pointer-events-none"
              title={attachment.title}
            />
            <div className="absolute inset-0 bg-transparent" />
            {/* PDF Badge */}
            <div className="absolute top-3 right-3 bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold">
              PDF
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {getFileIcon(attachment.file_type)}
          </div>
        )}

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white rounded-full p-3 shadow-lg">
            {isImage ? (
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* Info Area */}
      <div className="p-4">
        <h4 className="font-semibold text-gray-900 group-hover:text-primary transition-colors truncate">
          {attachment.title}
        </h4>
        {attachment.description && (
          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
            {attachment.description}
          </p>
        )}
        <div className="flex items-center flex-wrap gap-2 mt-3 text-xs text-gray-500">
          <span className="bg-gray-100 px-2 py-1 rounded">
            {formatFileSize(attachment.file_size)}
          </span>
          <span className="bg-gray-100 px-2 py-1 rounded uppercase">
            {attachment.file_type.split('/').pop()}
          </span>
          {attachment.created_at && (
            <span className="bg-gray-100 px-2 py-1 rounded flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {formatDate(attachment.created_at)}
            </span>
          )}
        </div>
      </div>
    </a>
  )
}

/**
 * Render attachments section with previews
 */
function AttachmentsRenderer({ attachments }: { attachments: PageAttachment[] }) {
  if (!attachments || attachments.length === 0) {return null}

  return (
    <div className="mt-10 pt-8 border-t border-gray-100">
      <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
        <span className="w-1 h-8 bg-primary rounded-full"></span>
        Attachments & Downloads
      </h3>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {attachments.map((attachment) => (
          <AttachmentCard key={attachment.id} attachment={attachment} />
        ))}
      </div>
    </div>
  )
}

interface GenericPageTemplateProps {
  content?: PageContent
  schoolData?: SchoolData
  currentSlug: string
}

export function GenericPageTemplate({ content, schoolData }: GenericPageTemplateProps) {
  // Fallback to loading state if data not provided
  if (!content || !schoolData) {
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
    <div className="relative">
      {/* Hero Image Section */}
      {content.heroImage && (
        <section className="relative h-64 md:h-80 lg:h-96 overflow-hidden">
          <img
            src={content.heroImage}
            alt={content.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent" />
          <div className="absolute inset-0 flex items-center justify-center">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white text-center px-4 drop-shadow-lg">
              {content.title}
            </h1>
          </div>
        </section>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {/* Description Section */}
        <section className={`py-12 bg-gray-50 ${!content.heroImage ? 'pt-24' : ''}`}>
          <div className="max-w-screen-2xl mx-auto px-6 sm:px-8 lg:px-12">
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl p-8 lg:p-12 shadow-xl border border-gray-100 relative overflow-hidden">
                {/* Background decoration */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl"></div>

                <div className="relative">
                  {/* Page Title */}
                  <div className="text-center mb-8">
                    <h1 className="text-4xl lg:text-6xl font-bold mb-6">
                      <span className="text-primary">
                        {content.title}
                      </span>
                    </h1>
                    <div className="w-32 h-1 bg-primary rounded-full mx-auto"></div>
                  </div>

                  {/* Page Description */}
                  {content.description && (
                    <div className="flex items-start gap-6 mb-8">
                      <div className="flex-shrink-0 w-16 h-16 bg-primary rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-10zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h4v10h-10z"/>
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-gray-800 text-lg lg:text-xl leading-relaxed">
                          {content.description}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Page Sections */}
                  {content.sections && content.sections.length > 0 && (
                    <div className="mt-10 pt-8 border-t border-gray-100">
                      {content.sections
                        .filter(section => section.is_visible)
                        .sort((a, b) => a.display_order - b.display_order)
                        .map(section => (
                          <SectionRenderer key={section.id} section={section} />
                        ))
                      }
                    </div>
                  )}

                  {/* Page Attachments */}
                  {content.attachments && content.attachments.length > 0 && (
                    <AttachmentsRenderer attachments={content.attachments} />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}