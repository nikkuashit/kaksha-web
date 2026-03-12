export interface SchoolConfig {
  slug: string
  name: string
  logo?: string
  tagline?: string
  contact: ContactInfo
  socialLinks?: SocialLinks
  theme?: ThemeConfig
  navigation: NavigationConfig
}

export interface NavigationConfig {
  brand: {
    name: string
    shortName: string
    logo?: string
  }
  menu: MenuItem[]
}

export interface MenuItem {
  id: string
  title: string
  slug: string
  href?: string
  type: 'page' | 'section' | 'dropdown'
  showInNavigation: boolean
  showInLandingPage: boolean
  order: number
  icon?: string
  description?: string
  isExternal?: boolean
  externalUrl?: string
  submenu?: MenuItem[]
}

export interface SectionAttachment {
  id: string
  title: string
  description?: string
  file: string
  file_size: number
  file_type: string
  category: string
}

export type LandingPageWidth = 'full' | 'half' | 'third' | 'two-thirds' | 'quarter' | 'three-quarters'

export interface PageSection {
  id: string
  menuItemId: string
  type: 'hero' | 'about' | 'news' | 'principal' | 'courses' | 'events' | 'gallery' | 'contact' | 'custom' | 'text' | 'cards' | 'features'
  title: string
  displayTitle?: string
  subtitle?: string
  content: any // This will hold the section-specific data
  showInLandingPage: boolean
  order: number
  enabled: boolean
  heroImage?: string | null
  pageSlug?: string | null
  attachments?: SectionAttachment[]
  width?: LandingPageWidth
  settings?: {
    layout?: 'default' | 'grid' | 'carousel' | 'list'
    columns?: number
    showTitle?: boolean
    backgroundImage?: string
    backgroundColor?: string
  }
}

export interface ContactInfo {
  address: string
  phone: string
  email: string
  website?: string
}

export interface SocialLinks {
  facebook?: string
  twitter?: string
  instagram?: string
  youtube?: string
  linkedin?: string
}

export interface ThemeConfig {
  primaryColor?: string
  secondaryColor?: string
  accentColor?: string
}

export interface AboutSection {
  title: string
  content: string
  highlights?: string[]
  image?: string
}

export interface NewsItem {
  id: string
  type: 'announcement' | 'event' | 'academic' | 'achievement'
  title: string
  description: string
  date: string
  time?: string
  image?: string
  link?: string
}

export interface Course {
  id: string
  title: string
  description: string
  image: string
  duration?: string
  level?: string
  syllabus?: string[]
}

export interface Event {
  id: string
  title: string
  description: string
  date: string
  time?: string
  location?: string
  image: string
  registrationLink?: string
  category: 'cultural' | 'sports' | 'academic' | 'other'
}

export interface GalleryImage {
  id: string
  url: string
  thumbnail?: string
  caption?: string
  category?: string
  date?: string
}

export interface PrincipalMessage {
  name: string
  designation: string
  image: string
  message: string
  qualification?: string
}

export interface PageSectionData {
  id: string
  title: string
  slug: string
  section_type: string
  content: Record<string, unknown>
  display_order: number
  is_visible: boolean
}

export interface PageAttachment {
  id: string
  title: string
  description: string
  file: string
  file_size: number
  file_type: string
  category: string
  is_public: boolean
  download_count: number
  created_at: string
  updated_at: string
}

export interface PageContent {
  title: string
  heroImage: string
  description: string
  sections?: PageSectionData[]
  attachments?: PageAttachment[]
}

export interface SchoolData {
  config: SchoolConfig
  sections: PageSection[]
  // Legacy data structures for backward compatibility
  about?: AboutSection | undefined
  news?: {
    items: NewsItem[]
    filters?: string[] | undefined
  } | undefined
  principal?: PrincipalMessage
  courses?: Course[]
  events?: Event[]
  gallery?: {
    images: GalleryImage[]
    categories?: string[]
  }
}