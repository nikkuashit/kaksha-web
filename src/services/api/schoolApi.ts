import { SchoolData } from '../../types/school.types'

const API_BASE_URL = import.meta.env['VITE_API_BASE_URL'] ?? 'http://localhost:8000'

export class SchoolApiService {
  private static instance: SchoolApiService
  
  private constructor() {}
  
  static getInstance(): SchoolApiService {
    if (!SchoolApiService.instance) {
      SchoolApiService.instance = new SchoolApiService()
    }
    return SchoolApiService.instance
  }
  
  async getSchoolData(slug: string): Promise<SchoolData> {
    // Navigation is now fetched separately via useNavigationMenus hook
    // This method only returns static school config (name, contact, etc.)
    // No need to fetch from JSON or API - just return the config directly
    console.log('📥 Loading school config for:', slug)
    return this.getMockData(slug)
  }

  private transformJsonToSchoolData(jsonData: any): SchoolData {
    // Transform the new JSON structure to maintain backward compatibility
    const sections = jsonData.sections || []
    
    // Extract legacy data structures from sections
    const aboutSection = sections.find((s: any) => s.type === 'about')
    const newsSection = sections.find((s: any) => s.type === 'news')
    const principalSection = sections.find((s: any) => s.type === 'principal')
    const coursesSection = sections.find((s: any) => s.type === 'courses')
    const eventsSection = sections.find((s: any) => s.type === 'events')
    const gallerySection = sections.find((s: any) => s.type === 'gallery')

    // Transform navigation menu to ensure href property exists
    const transformedConfig = {
      ...jsonData.config,
      navigation: {
        ...jsonData.config.navigation,
        menu: jsonData.config.navigation.menu.map((item: any) => {
          console.log('🔧 Transforming menu item:', item.title, {
            originalHref: item.href,
            slug: item.slug,
            type: item.type
          });

          // Determine final href value
          let finalHref = item.href;

          // If no href exists, try to generate from slug
          if (!finalHref && item.slug !== undefined) {
            finalHref = item.slug === '' ? '/' : `/${item.slug}`;
          }

          // Fallback to home if still no href
          if (!finalHref) {
            console.warn(`⚠️ Menu item "${item.title}" has no href or slug, defaulting to /`);
            finalHref = '/';
          }

          console.log('✅ Final href for', item.title, ':', finalHref);

          return {
            ...item,
            href: finalHref
          };
        })
      }
    }

    return {
      config: transformedConfig,
      sections: jsonData.sections,
      // Legacy compatibility
      about: aboutSection?.content ?? undefined,
      news: newsSection?.content ? {
        items: newsSection.content.items ?? [],
        filters: newsSection.content.filters ?? undefined
      } : undefined,
      principal: principalSection?.content ?? undefined,
      courses: coursesSection?.content ?? [],
      events: eventsSection?.content ?? [],
      gallery: gallerySection?.content ?? undefined
    }
  }
  
  private getMockData(slug: string): SchoolData {
    // Return minimal essential data for the app to function
    // This is hardcoded school config - not content data
    if (slug === 'stvincentpallottikorba') {
      return {
        config: {
          slug: 'stvincentpallottikorba',
          name: "St. Vincent Pallotti School",
          tagline: "Excellence in Education Since 2007",
          contact: {
            address: "Podibahar, Korba, Chhattisgarh",
            phone: "+91 (0)7759 238 XXX",
            email: "info@stvincentpallottikorba.edu.in"
          },
          socialLinks: {
            facebook: "#",
            instagram: "#",
            youtube: "#"
          },
          navigation: {
            brand: {
              name: "St. Vincent Pallotti School",
              shortName: "SVPS"
            },
            menu: [] // Menu will be loaded from navigation API
          }
        },
        sections: []
      }
    }
    throw new Error(`No data found for school: ${slug}. Please ensure the school exists in the database.`)
  }
}