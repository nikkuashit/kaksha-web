
import { SchoolData, PageContent } from '../../types/school.types'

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
        <section className={`py-20 bg-gray-50 ${!content.heroImage ? 'pt-24' : ''}`}>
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

                  {/* Quote decoration */}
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
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}