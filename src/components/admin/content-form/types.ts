import type { Section, LandingPageWidth } from '../../../services/api/sectionsApi'
import type { Page } from '../../../services/api/pagesApi'
import type { NavigationMenuItem } from '../../../services/api/navigationMenuService'
import type { FileAttachment } from '../MultiFileUpload'

export interface ContentFormData {
  title: string
  slug: string
  menuType: 'page' | 'external'
  parent: string
  href: string
  externalUrl: string
  openInNewTab: boolean
  showInNavigation: boolean
  showInFooter: boolean
  displayOrder: number
  description: string
  is_published: boolean
  meta_title: string
  meta_description: string
  // Landing page settings
  sectionType: Section['section_type']
  showInLandingPage: boolean
  landingPageOrder: number
  landingPageWidth: LandingPageWidth
}

export interface ContentFormState {
  formData: ContentFormData
  pageData: Page | null
  sectionData: Section | null
  coverImageFile: File | null
  coverImagePreview: string | null
  attachments: FileAttachment[]
  deletedAttachmentIds: string[]
  loadingPage: boolean
  saving: boolean
}

export interface ContentFormActions {
  setFormData: React.Dispatch<React.SetStateAction<ContentFormData>>
  handleTitleChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  handleCoverImageChange: (file: File) => void
  handleCoverImageRemove: () => void
  handleAttachmentsChange: (attachments: FileAttachment[]) => void
}

export interface TabProps {
  formData: ContentFormData
  setFormData: React.Dispatch<React.SetStateAction<ContentFormData>>
  saving: boolean
}

export interface PageContentTabProps extends TabProps {
  coverImagePreview: string | null
  attachments: FileAttachment[]
  onCoverImageChange: (file: File) => void
  onCoverImageRemove: () => void
  onAttachmentsChange: (attachments: FileAttachment[]) => void
}

export interface NavigationTabProps extends TabProps {
  parentOptions: NavigationMenuItem[]
}

export const SECTION_TYPES = [
  { value: 'about', label: 'About' },
  { value: 'features', label: 'Features' },
  { value: 'gallery', label: 'Gallery' },
  { value: 'news', label: 'News' },
  { value: 'events', label: 'Events' },
  { value: 'contact', label: 'Contact' },
  { value: 'principal', label: 'Principal Message' },
  { value: 'courses', label: 'Courses' },
  { value: 'custom', label: 'Custom' },
] as const

export const WIDTH_OPTIONS: { value: LandingPageWidth; label: string; description: string }[] = [
  { value: 'full', label: 'Full Width', description: 'Section spans the entire width' },
  { value: 'three-quarters', label: 'Three Quarters (3/4)', description: 'Section takes 3/4 of the width' },
  { value: 'two-thirds', label: 'Two Thirds (2/3)', description: 'Section takes 2/3 of the width' },
  { value: 'half', label: 'Half (1/2)', description: 'Two sections side by side' },
  { value: 'third', label: 'One Third (1/3)', description: 'Section takes 1/3 of the width' },
  { value: 'quarter', label: 'Quarter (1/4)', description: 'Section takes 1/4 of the width' },
]
