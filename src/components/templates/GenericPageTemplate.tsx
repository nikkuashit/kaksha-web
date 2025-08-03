import { DynamicNavigation } from '../molecules/DynamicNavigation'
import { useTranslatedSchoolData } from '../../hooks/useTranslatedSchoolData'

interface GenericPageTemplateProps {
  title: string
  heroImage?: string
  description: string
  children?: React.ReactNode
}

export function GenericPageTemplate({ title, description, children }: GenericPageTemplateProps) {
  // Get current slug from title for navigation highlighting
  const currentSlug = title.toLowerCase().replace(/\s+/g, '')
  
  // Use the same data loading approach as homepage with automatic translation
  const { data: schoolData, loading, error } = useTranslatedSchoolData('stvincentpallottikorba')
  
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
  if (error || !schoolData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-destructive text-lg font-semibold">Error loading page</p>
          <p className="text-muted-foreground mt-2">{error || 'No data available'}</p>
        </div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header with Navigation - Reuse from homepage */}
      <DynamicNavigation 
        navigation={schoolData.config.navigation} 
        currentSlug={currentSlug}
      />

      {/* Main Content */}
      <main className="flex-1">
        {/* Description Section */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-screen-2xl mx-auto px-6 sm:px-8 lg:px-12">
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl p-8 lg:p-12 shadow-xl border border-gray-100 relative overflow-hidden">
                {/* Background decoration */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/5 to-destructive/5 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-destructive/5 to-primary/5 rounded-full blur-2xl"></div>
                
                <div className="relative">
                  {/* Page Title */}
                  <div className="text-center mb-8">
                    <h1 className="text-4xl lg:text-6xl font-bold mb-6">
                      <span className="bg-gradient-to-r from-primary via-yellow-500 to-destructive bg-clip-text text-transparent">
                        {title}
                      </span>
                    </h1>
                    <div className="w-32 h-1 bg-gradient-to-r from-primary to-destructive rounded-full mx-auto"></div>
                  </div>

                  {/* Quote decoration */}
                  <div className="flex items-start gap-6 mb-8">
                    <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-primary to-destructive rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-10zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h4v10h-10z"/>
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-gray-800 text-lg lg:text-xl leading-relaxed">
                        {description}
                      </p>
                    </div>
                  </div>

                  {/* Additional content */}
                  {children && (
                    <div className="mt-12 pt-8 border-t border-gray-100">
                      {children}
                    </div>
                  )}

                  {/* Call to Action */}
                  <div className="flex flex-col sm:flex-row gap-4 pt-8 border-t border-gray-100 mt-8">
                    <button className="px-8 py-4 bg-gradient-to-r from-primary to-yellow-500 text-black font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-300">
                      Learn More
                    </button>
                    <button className="px-8 py-4 border-2 border-primary text-primary font-semibold rounded-lg hover:bg-primary hover:text-black transition-all duration-300">
                      Contact Us
                    </button>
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