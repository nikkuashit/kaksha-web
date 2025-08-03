import { PageSection } from '../../types/school.types'
import { AboutSection } from '../molecules/AboutSection'
import { NewsSection } from '../molecules/NewsSection'
import { PrincipalMessage } from '../molecules/PrincipalMessage'
import { CoursesSection } from '../molecules/CoursesSection'
import { EventsSection } from '../molecules/EventsSection'
import { GallerySection } from '../molecules/GallerySection'

interface DynamicSectionRendererProps {
  section: PageSection
}

export function DynamicSectionRenderer({ section }: DynamicSectionRendererProps) {
  if (!section.enabled) {
    return null
  }

  const divProps = {
    className: section.settings?.backgroundColor ? `bg-[${section.settings.backgroundColor}]` : '',
    style: section.settings?.backgroundImage ? {
      backgroundImage: `url(${section.settings.backgroundImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center'
    } : undefined
  }

  switch (section.type) {
    case 'hero':
      // Hero section is disabled - return null
      return null

    case 'about':
      return (
        <div key={section.id} {...divProps}>
          <AboutSection data={section.content} />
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
          <CoursesSection courses={section.content} />
        </div>
      )

    case 'events':
      return (
        <div key={section.id} {...divProps}>
          <EventsSection events={section.content} />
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
          <div className="p-4">
            <h2 className="text-foreground text-[22px] font-bold leading-tight tracking-[-0.015em] pb-3">
              {section.title}
            </h2>
            <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
              <p className="text-muted-foreground">Contact information will be displayed here.</p>
            </div>
          </div>
        </div>
      )

    case 'custom':
      return (
        <div key={section.id} {...divProps}>
          <div className="p-4">
            {section.settings?.showTitle !== false && (
              <h2 className="text-foreground text-[22px] font-bold leading-tight tracking-[-0.015em] pb-3">
                {section.title}
              </h2>
            )}
            {section.subtitle && (
              <p className="text-muted-foreground text-base mb-4">{section.subtitle}</p>
            )}
            <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
              <div dangerouslySetInnerHTML={{ __html: section.content }} />
            </div>
          </div>
        </div>
      )

    default:
      console.warn(`Unknown section type: ${section.type}`)
      return (
        <div key={section.id} {...divProps}>
          <div className="p-4">
            <h2 className="text-foreground text-[22px] font-bold leading-tight tracking-[-0.015em] pb-3">
              {section.title}
            </h2>
            <div className="bg-card rounded-lg p-6 shadow-sm border border-border">
              <p className="text-muted-foreground">Section type "{section.type}" is not yet implemented.</p>
            </div>
          </div>
        </div>
      )
  }
}