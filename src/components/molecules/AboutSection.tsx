import { PageSection, SectionAttachment } from '../../types/school.types'
import { SectionTitle, Button } from '../atoms'

interface AboutSectionProps {
  data: PageSection
}

/**
 * Helper function to format file size
 */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) {return `${bytes} B`}
  if (bytes < 1024 * 1024) {return `${(bytes / 1024).toFixed(1)} KB`}
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Get file icon based on file type
 */
function getFileIcon(fileType: string): string {
  const type = fileType.toLowerCase()
  if (type.includes('pdf')) {return '📄'}
  if (type.includes('image') || type.includes('png') || type.includes('jpg') || type.includes('jpeg')) {return '🖼️'}
  if (type.includes('video') || type.includes('mp4')) {return '🎬'}
  if (type.includes('audio') || type.includes('mp3')) {return '🎵'}
  if (type.includes('zip') || type.includes('rar')) {return '📦'}
  if (type.includes('doc') || type.includes('word')) {return '📝'}
  if (type.includes('xls') || type.includes('excel')) {return '📊'}
  if (type.includes('ppt') || type.includes('powerpoint')) {return '📽️'}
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
function AttachmentsGrid({ attachments }: { attachments: SectionAttachment[] }) {
  if (!attachments || attachments.length === 0) {return null}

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

export function AboutSection({ data }: AboutSectionProps) {
  return (
    <div className="space-y-8">
      <SectionTitle title={data.title} />

      {/* Main Content */}
      <div className="relative bg-white rounded-2xl p-8 shadow-xl border border-gray-100 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/5 rounded-full blur-2xl"></div>

        <div className="relative space-y-6">
          {/* Quote decoration */}
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-primary rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-10zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h4v10h-10z"/>
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-gray-800 text-lg leading-relaxed font-medium">
                {(data.content as Record<string, string>)?.content || data.title}
              </p>
            </div>
          </div>

          {/* Attachments & Downloads */}
          {data.attachments && data.attachments.length > 0 && (
            <AttachmentsGrid attachments={data.attachments} />
          )}

          {/* Call to Action */}
          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-100">
            <Button variant="primary" size="lg">
              Learn More About Us
            </Button>
            <Button variant="outline" size="lg">
              Download Brochure
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}