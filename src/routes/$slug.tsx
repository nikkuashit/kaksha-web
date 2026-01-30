import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { GenericPageTemplate } from '../components/templates/GenericPageTemplate'
import { pageContent } from '../data/pageContent'
import { useTranslatedSchoolData } from '../hooks/useTranslatedSchoolData'
import { usePageData } from '../hooks/usePageData'
import { translationService } from '../services/translationService'
import { useEffect, useState, useMemo } from 'react'
import { PageContent } from '../types/school.types'

export const Route = createFileRoute('/$slug')({
  component: SlugPage,
})

function SlugPage() {
  const { slug } = Route.useParams()
  const { i18n } = useTranslation()
  const staticContent = pageContent[slug]
  const { data: apiPageData, loading: apiLoading } = usePageData(slug)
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

  // If page content doesn't exist, show 404
  if (!content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Page Not Found</h1>
          <p className="text-gray-600 mb-8">The page you're looking for doesn't exist.</p>
          <a href="/" className="px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-300">
            Go Home
          </a>
        </div>
      </div>
    )
  }

  // Note: Additional content rendering has been moved to component level
  // Keeping this for future extensibility
  /*
  const renderAdditionalContent = () => {
    switch (slug) {
      case 'about':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">{t('about.mission')}</h3>
              <p className="text-gray-600 leading-relaxed">
                {t('about.missionDescription')}
              </p>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">{t('about.vision')}</h3>
              <p className="text-gray-600 leading-relaxed">
                {t('about.visionDescription')}
              </p>
            </div>
          </div>
        )

      case 'academics':
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-6 bg-gray-50 rounded-lg">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">{t('academics.primaryEducation')}</h4>
              <p className="text-gray-600 text-sm">{t('academics.primaryDescription')}</p>
            </div>
            
            <div className="text-center p-6 bg-gray-50 rounded-lg">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3z"/>
                </svg>
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">{t('academics.secondaryEducation')}</h4>
              <p className="text-gray-600 text-sm">{t('academics.secondaryDescription')}</p>
            </div>
            
            <div className="text-center p-6 bg-gray-50 rounded-lg">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z"/>
                </svg>
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-2">{t('academics.cbseCurriculum')}</h4>
              <p className="text-gray-600 text-sm">{t('academics.cbseDescription')}</p>
            </div>
          </div>
        )

      case 'admissions': {
        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Admission Process</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { step: 1, title: "Application", desc: "Submit online application form" },
                  { step: 2, title: "Documents", desc: "Provide required documents" },
                  { step: 3, title: "Assessment", desc: "Student assessment and interaction" },
                  { step: 4, title: "Admission", desc: "Confirmation and enrollment" }
                ].map((item) => (
                  <div key={item.step} className="text-center p-4 border border-gray-200 rounded-lg">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-white font-bold text-lg">{item.step}</span>
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2">{item.title}</h4>
                    <p className="text-gray-600 text-sm">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Important Dates</h3>
              <div className="bg-gray-50 p-6 rounded-lg">
                <ul className="space-y-2">
                  <li className="flex justify-between">
                    <span>Application Start:</span>
                    <span className="font-semibold">January 2025</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Application Deadline:</span>
                    <span className="font-semibold">March 2025</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Assessment Period:</span>
                    <span className="font-semibold">April 2025</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Results Declaration:</span>
                    <span className="font-semibold">May 2025</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )
      }

      case 'activities': {
        const activities = [
          { 
            name: "Sports", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            ),
            desc: "Football, Basketball, Cricket, Athletics and more" 
          },
          { 
            name: "Arts", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            ),
            desc: "Painting, Drawing, Crafts and Creative Expression" 
          },
          { 
            name: "Music", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
              </svg>
            ),
            desc: "Vocal, Instrumental and Music Appreciation" 
          },
          { 
            name: "Drama", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
              </svg>
            ),
            desc: "Theater, Acting and Performance Arts" 
          },
          { 
            name: "Science Club", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M9 2v7.38l-5.55 8.32A1 1 0 004.36 19H19.64a1 1 0 00.91-1.3L15 9.38V2H9zm2 0h2v6h-2V2z"/>
              </svg>
            ),
            desc: "Experiments, Projects and Scientific Exploration" 
          },
          { 
            name: "Debate", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 6h-2.18c.11-.31.18-.65.18-1a2.996 2.996 0 00-5.5-1.65l-.5.67-.5-.68C10.54 2.66 10 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-2 .89-2 2v11c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-1.84c.53 0 .96.43.96.96s-.43.84-.96.84-.96-.31-.96-.84.43-.96.96-.96zM8.04 5c0-.52.43-.96.96-.96s.96.44.96.96-.43.84-.96.84-.96-.32-.96-.84zM4 19V9h16v10H4z"/>
              </svg>
            ),
            desc: "Public Speaking, Debates and Oratory Skills" 
          },
          { 
            name: "Dance", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            ),
            desc: "Classical, Folk and Contemporary Dance Forms" 
          },
          { 
            name: "Computer Club", 
            icon: (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z"/>
              </svg>
            ),
            desc: "Programming, Coding and Digital Literacy" 
          }
        ]

        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Our Activity Programs</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {activities.map((activity) => (
                  <div key={activity.name} className="text-center p-6 bg-white border border-gray-200 rounded-lg hover:shadow-lg transition-shadow duration-300">
                    <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 text-white">
                      {activity.icon}
                    </div>
                    <h4 className="text-lg font-bold text-gray-900 mb-2">{activity.name}</h4>
                    <p className="text-gray-600 text-sm">{activity.desc}</p>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="bg-primary/10 p-8 rounded-lg">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Join Our Activities</h3>
              <p className="text-gray-700 mb-6">
                Students can participate in multiple activities based on their interests and schedule. 
                Each activity is guided by experienced instructors and focuses on skill development, 
                teamwork, and personal growth.
              </p>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-primary rounded-full"></span>
                  <span className="text-sm">Age-appropriate groups</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-primary rounded-full"></span>
                  <span className="text-sm">Professional guidance</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-primary rounded-full"></span>
                  <span className="text-sm">Regular competitions</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 bg-primary rounded-full"></span>
                  <span className="text-sm">Certificate programs</span>
                </div>
              </div>
            </div>
          </div>
        )
      }

      case 'gallery': {
        const gallerySection = schoolData.sections.find(s => s.type === 'gallery')
        const galleryData = gallerySection?.content || { images: [], categories: [] }

        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">School Moments</h3>
              <GallerySection 
                images={galleryData.images || []}
                categories={galleryData.categories || ['All', 'Campus', 'Events', 'Activities', 'Academics']}
              />
            </div>
            
            <div className="text-center bg-gray-50 p-8 rounded-lg">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Share Your Moments</h3>
              <p className="text-gray-600 mb-6">
                Have photos from school events or activities? We'd love to feature them in our gallery. 
                Send your high-quality images to our media team.
              </p>
              <button className="px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-300">
                Submit Photos
              </button>
            </div>
          </div>
        )
      }

      case 'contact': {
        const school = {
          address: schoolData.config.contact?.address || 'Address not available',
          phone: schoolData.config.contact?.phone || 'Phone not available', 
          email: schoolData.config.contact?.email || 'Email not available'
        }

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Get in Touch</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">Address</h4>
                    <p className="text-gray-600">{school.address}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">Phone</h4>
                    <p className="text-gray-600">{school.phone}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                      <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900">Email</h4>
                    <p className="text-gray-600">{school.email}</p>
                  </div>
                </div>
              </div>
              
              <div className="mt-8">
                <h4 className="font-bold text-gray-900 mb-4">Office Hours</h4>
                <div className="space-y-2 text-gray-600">
                  <p>Monday - Friday: 8:00 AM - 4:00 PM</p>
                  <p>Saturday: 8:00 AM - 12:00 PM</p>
                  <p>Sunday: Closed</p>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Send us a Message</h3>
              <form className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                    <input type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                    <input type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary" />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input type="email" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary" />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                  <input type="tel" className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary" />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
                  <select className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary">
                    <option>General Inquiry</option>
                    <option>Admissions</option>
                    <option>Academics</option>
                    <option>Activities</option>
                    <option>Other</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                  <textarea rows={4} className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"></textarea>
                </div>
                
                <button type="submit" className="w-full px-6 py-3 bg-primary text-white font-semibold rounded-lg hover:shadow-lg transform hover:scale-105 transition-all duration-300">
                  Send Message
                </button>
              </form>
            </div>
          </div>
        )
      }

      default:
        return null
    }
  }
  */

  return (
    <GenericPageTemplate
      content={content}
      schoolData={schoolData}
      currentSlug={slug}
    />
  )
}