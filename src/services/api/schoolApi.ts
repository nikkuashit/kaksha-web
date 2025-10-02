import { SchoolData } from '../../types/school.types'

const API_BASE_URL = import.meta.env['VITE_API_URL'] ?? '/api'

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
    try {
      // Try JSON file first since we know it exists
      console.log('📥 Fetching school data for:', slug)
      const jsonResponse = await fetch(`/data/${slug}.json`)

      if (jsonResponse.ok) {
        console.log('✅ JSON file fetch successful')
        const data = await jsonResponse.json()
        console.log('📦 Raw JSON data menu items:', data.config?.navigation?.menu?.length ?? 0)
        const transformedData = this.transformJsonToSchoolData(data)
        console.log('✨ Transformed data menu items:', transformedData.config?.navigation?.menu?.length ?? 0)
        console.log('📋 Final menu structure:', transformedData.config?.navigation?.menu)
        return transformedData
      }
      
      // Fallback to API
      console.log('JSON failed, trying API fetch for slug:', slug)
      const apiResponse = await fetch(`${API_BASE_URL}/schools/${slug}`)
      
      if (apiResponse.ok) {
        console.log('API fetch successful')
        return await apiResponse.json()
      }
      
      throw new Error(`No data found for school: ${slug}`)
    } catch (error) {
      console.error('Error fetching school data:', error)
      console.log('Using mock data fallback')
      
      // Return mock data as last resort
      return this.getMockData(slug)
    }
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
    return {
      config: {
        slug,
        name: "St. Vincent Pallotti School",
        tagline: "Excellence in Education",
        contact: {
          address: "Podibahar, Ravi Shankar Shukla Nagar, Korba",
          phone: "+91 1234567890",
          email: "info@stvincentpallottikorba.edu"
        },
        socialLinks: {
          facebook: "https://facebook.com/stvincentpallotti",
          twitter: "https://twitter.com/svpkorba"
        },
        navigation: {
          brand: {
            name: "St. Vincent Pallotti School",
            shortName: "SVPK"
          },
          menu: [
            {
              id: "home",
              title: "Home",
              slug: "",
              type: "page",
              showInNavigation: false,
              showInLandingPage: true,
              order: 0
            },
            {
              id: "about",
              title: "About Us",
              slug: "about",
              type: "section",
              showInNavigation: true,
              showInLandingPage: true,
              order: 1
            },
            {
              id: "academics",
              title: "Academics",
              slug: "academics",
              type: "page",
              showInNavigation: true,
              showInLandingPage: false,
              order: 2
            }
          ]
        }
      },
      sections: [],
      about: {
        title: "About Us",
        content: "St. Vincent Pallotti School located in Podibahar, Ravi Shankar Shukla Nagar, Korba is a Co-educational Senior Secondary School affiliated to the Central Board of Secondary Education (CBSE), New Delhi on Provisional basis since 2007. It is one of the member institutes of Pallotti Group of Institutions. The school is equipped with well furnished class rooms, library, laboratories, computer labs, music room, play ground and all essential facilities. We are committed to providing a transformative educational experience that prepares students for success in college and beyond.",
        highlights: [
          "CBSE Affiliated",
          "Co-educational Institution",
          "Modern Infrastructure",
          "Experienced Faculty"
        ]
      },
      news: {
        items: [
          {
            id: "1",
            type: "announcement",
            title: "Environmental Day Celebration 2025",
            description: "Earth is our home and we must work hard to keep it protected and green. Wishing a very Happy World Environment Day to everyone.",
            date: "2025-07-25",
            time: "10:30 AM"
          },
          {
            id: "2",
            type: "event",
            title: "New Session Commences",
            description: "New Academic Session for 2025-26 will commence from April 1st, 2025. All students are requested to report on time.",
            date: "2025-07-20",
            time: "2:15 PM"
          }
        ],
        filters: ["All", "Academics", "Events", "Announcements"]
      },
      principal: {
        name: "Dr. John Doe",
        designation: "Principal",
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
        message: "It is my pleasure and privilege to serve as the Principal of St. Vincent Pallotti School, not only because teaching is my passion but also because I enjoy the company of my dear students and our talented, zealous teachers. We believe that each and every student has a gift to share with the world, and we work hard to unlock their highest potential.",
        qualification: "M.Ed, Ph.D"
      },
      courses: [
        {
          id: "1",
          title: "Mathematics",
          description: "Develop strong analytical and problem-solving skills.",
          image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=300&fit=crop"
        },
        {
          id: "2",
          title: "Science",
          description: "Discover the wonders of the natural world through hands-on experiments.",
          image: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400&h=300&fit=crop"
        },
        {
          id: "3",
          title: "Physics",
          description: "Explore the fundamental principles that govern our universe.",
          image: "https://images.unsplash.com/photo-1636953056323-9c09fdd74fa6?w=400&h=300&fit=crop"
        },
        {
          id: "4",
          title: "English",
          description: "Enhance your communication and critical thinking abilities.",
          image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop"
        },
        {
          id: "5",
          title: "Arts",
          description: "Express your creativity and artistic talents.",
          image: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=300&fit=crop"
        }
      ],
      events: [
        {
          id: "1",
          title: "Cultural Activity",
          description: "Join us for a vibrant celebration of diverse cultures through music, dance, and art.",
          image: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=400&h=300&fit=crop",
          date: "2025-08-15",
          category: "cultural"
        },
        {
          id: "2",
          title: "Science Olympiad",
          description: "Witness the brilliance of our students at the annual Science Olympiad competition.",
          image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop",
          date: "2025-09-20",
          category: "academic"
        },
        {
          id: "3",
          title: "Sports & Games",
          description: "Celebrating excellence in athletics and promoting healthy competition among students.",
          image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop",
          date: "2025-10-05",
          category: "sports"
        }
      ],
      gallery: {
        images: [
          {
            id: "1",
            url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=300&h=300&fit=crop",
            caption: "Students in classroom"
          },
          {
            id: "2",
            url: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=300&h=300&fit=crop",
            caption: "Science lab activities"
          },
          {
            id: "3",
            url: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=300&h=300&fit=crop",
            caption: "School building"
          },
          {
            id: "4",
            url: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=300&h=300&fit=crop",
            caption: "Library"
          },
          {
            id: "5",
            url: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=300&h=300&fit=crop",
            caption: "Campus view"
          },
          {
            id: "6",
            url: "https://images.unsplash.com/photo-1562774053-701939374585?w=300&h=300&fit=crop",
            caption: "Sports activities"
          }
        ],
        categories: ["All", "Academic", "Sports", "Cultural", "Infrastructure"]
      }
    }
  }
}