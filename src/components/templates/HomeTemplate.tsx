import { SchoolData } from '../../types/school.types'
import { SchoolHeader } from '../molecules/SchoolHeader'
import { SchoolMarquee } from '../molecules/SchoolMarquee'
import { EnhancedSchoolMenu } from '../molecules/EnhancedSchoolMenu'
import { SchoolSlider } from '../molecules/SchoolSlider'
import { DynamicSectionRenderer } from '../organisms/DynamicSectionRenderer'
import { AboutSection } from '../molecules/AboutSection'
import { NewsSection } from '../molecules/NewsSection'
import Footer from '../layout/Footer'

interface HomeTemplateProps {
  data: SchoolData
  currentSlug?: string
}

export function HomeTemplate({ data, currentSlug = '' }: HomeTemplateProps) {
  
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
  
  // Get sections that should be shown on landing page, sorted by order
  const landingSections = data.sections
    ?.filter(section => section.showInLandingPage && section.enabled)
    .sort((a, b) => a.order - b.order) || []

  // Find about and news sections for special combined layout
  const aboutSection = landingSections.find(section => section.type === 'about')
  const newsSection = landingSections.find(section => section.type === 'news')
  const remainingSections = landingSections.filter(section => 
    section.type !== 'about' && section.type !== 'news'
  )

  return (
    <div className="relative">
      {/* Main Content with scroll snap */}
      <div className="relative h-screen overflow-y-auto snap-container">
        
        {/* Header, Menu, and Slider - First snap point */}
        <section className="relative h-screen snap-section flex flex-col">
          {/* School Marquee Block - Top of page */}
          <SchoolMarquee />

          {/* School Header Block */}
          <SchoolHeader
            schoolName={data.config.name || "St. Vincent Pallotti School"}
            affiliationInfo="Korba (Chhattisgarh), Affiliated to CBSE, New Delhi (No. 3330106), School Code: 15244"
          />

          {/* School Menu Block */}
          <EnhancedSchoolMenu
            navigation={data.config.navigation}
            currentSlug={currentSlug}
          />

          {/* School Slider Block */}
          <div className="flex-1">
            <SchoolSlider height="h-full" />
          </div>
        </section>

        {/* About Us and News Section - Combined */}
        {(aboutSection || newsSection) && (
          <section className="relative min-h-screen snap-section bg-background">
            <div className="min-h-screen flex items-start justify-center pt-24 pb-32">
              <div className="w-full max-w-screen-2xl mx-auto px-6 sm:px-8 lg:px-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                  {aboutSection && (
                    <div className="lg:col-span-8">
                      <AboutSection data={aboutSection} />
                    </div>
                  )}
                  {newsSection && (
                    <div className="lg:col-span-4">
                      <NewsSection data={newsSection} />
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Next section preview */}
            {remainingSections.length > 0 && (
              <div className="absolute bottom-0 left-0 right-0 h-[20vh] bg-background/80 pointer-events-none">
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-bounce mb-4">
                      <svg className="w-6 h-6 mx-auto text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                      </svg>
                    </div>
                    <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Scroll to Continue</p>
                    <h3 className="text-2xl font-bold text-primary">{remainingSections[0].title}</h3>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Remaining Sections */}
        {remainingSections.map((section, index) => (
          <section key={section.id} className="relative min-h-screen snap-section bg-background">
            <div className="min-h-screen flex items-start justify-center pt-24 pb-32">
              <div className="w-full max-w-screen-2xl mx-auto px-6 sm:px-8 lg:px-12">
                <DynamicSectionRenderer section={section} />
              </div>
            </div>
            
            {/* Next section preview */}
            {index < remainingSections.length - 1 ? (
              <div className="absolute bottom-0 left-0 right-0 h-[20vh] bg-background/80 pointer-events-none">
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-bounce mb-4">
                      <svg className="w-6 h-6 mx-auto text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                      </svg>
                    </div>
                    <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Scroll to Continue</p>
                    <h3 className="text-2xl font-bold text-primary">{remainingSections[index + 1].title}</h3>
                  </div>
                </div>
              </div>
            ) : (
              // Show "Contact Us" indicator for last section
              <div className="absolute bottom-0 left-0 right-0 h-[20vh] bg-background/80 pointer-events-none">
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-bounce mb-4">
                      <svg className="w-6 h-6 mx-auto text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                      </svg>
                    </div>
                    <p className="text-muted-foreground text-sm uppercase tracking-wider mb-2">Scroll to Continue</p>
                    <h3 className="text-2xl font-bold text-primary">Contact & Information</h3>
                  </div>
                </div>
              </div>
            )}
          </section>
        ))}

        {/* Footer Section - Last snap point */}
        <section className="snap-section">
          <Footer />
        </section>

      </div>
    </div>
  )
}