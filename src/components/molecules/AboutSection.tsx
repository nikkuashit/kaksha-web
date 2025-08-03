import { PageSection } from '../../types/school.types'
import { SectionTitle, Button } from '../atoms'

interface AboutSectionProps {
  data: PageSection
}

export function AboutSection({ data }: AboutSectionProps) {
  return (
    <div className="space-y-8">
      <SectionTitle title={data.title} />

      {/* Main Content */}
      <div className="relative bg-white rounded-2xl p-8 shadow-xl border border-gray-100 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/5 to-destructive/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-destructive/5 to-primary/5 rounded-full blur-2xl"></div>
        
        <div className="relative space-y-6">
          {/* Quote decoration */}
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-primary to-destructive rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-10zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h4v10h-10z"/>
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-gray-800 text-lg leading-relaxed font-medium">
                {data.content?.content || data.title}
              </p>
            </div>
          </div>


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