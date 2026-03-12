import { useState, useEffect, useCallback } from 'react'
import type { NavigationMenuItem } from '../../../services/api/navigationMenuService'
import type { ContentFormData } from './types'
import type { LandingPageWidth, Section } from '../../../services/api/sectionsApi'
import type { Page } from '../../../services/api/pagesApi'
import type { FileAttachment } from '../MultiFileUpload'
import { pagesApi } from '../../../services/api/pagesApi'
import { attachmentsApi } from '../../../services/api/attachmentsApi'
import { sectionsApi } from '../../../services/api/sectionsApi'

interface UseContentFormProps {
  menu: NavigationMenuItem | null
}

export function useContentForm({ menu }: UseContentFormProps) {
  const [saving, setSaving] = useState(false)
  const [pageData, setPageData] = useState<Page | null>(null)
  const [sectionData, setSectionData] = useState<Section | null>(null)
  const [loadingPage, setLoadingPage] = useState(false)

  const [formData, setFormData] = useState<ContentFormData>({
    title: menu?.title || '',
    slug: menu?.slug || '',
    menuType: menu?.is_external ? 'external' : 'page',
    parent: menu?.parent || '',
    href: menu?.href || '',
    externalUrl: menu?.external_url || '',
    openInNewTab: menu?.open_in_new_tab || false,
    showInNavigation: menu?.show_in_navigation ?? true,
    showInFooter: menu?.show_in_footer ?? false,
    displayOrder: menu?.display_order || 0,
    description: '',
    is_published: true,
    meta_title: '',
    meta_description: '',
    sectionType: 'custom' as Section['section_type'],
    showInLandingPage: false,
    landingPageOrder: 0,
    landingPageWidth: 'full' as LandingPageWidth
  })

  // Cover image state
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null)
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null)

  // Attachments state
  const [attachments, setAttachments] = useState<FileAttachment[]>([])
  const [deletedAttachmentIds, setDeletedAttachmentIds] = useState<string[]>([])

  useEffect(() => {
    const loadPageData = async () => {
      // Reset state when menu changes
      setPageData(null)
      setSectionData(null)
      setCoverImageFile(null)
      setCoverImagePreview(null)
      setAttachments([])
      setDeletedAttachmentIds([])

      if (menu && !menu.is_external && menu.href) {
        setLoadingPage(true)
        try {
          const slug = menu.href.startsWith('/') ? menu.href.slice(1) : menu.href
          if (slug) {
            let page: Page | null = null
            let actualSlug = slug

            try {
              page = await pagesApi.getPage(slug)
              actualSlug = slug
            } catch {
              const hyphenSlug = slug.replace(/\//g, '-')
              if (hyphenSlug !== slug) {
                try {
                  page = await pagesApi.getPage(hyphenSlug)
                  actualSlug = hyphenSlug
                } catch {
                  // Page doesn't exist with either format
                }
              }
            }

            if (page) {
              const pageResult = page
              setPageData(pageResult)
              setFormData(prev => ({
                ...prev,
                description: pageResult.description || '',
                is_published: pageResult.is_published,
                meta_title: pageResult.meta_title || '',
                meta_description: pageResult.meta_description || ''
              }))
              if (pageResult.hero_image) {
                setCoverImagePreview(pageResult.hero_image)
              }

              // Load existing attachments
              try {
                const existingAttachments = await attachmentsApi.getAttachments(actualSlug)
                setAttachments(existingAttachments.map(att => ({
                  id: att.id,
                  url: att.file,
                  name: att.title,
                  title: att.title,
                  description: att.description,
                  type: att.file_type,
                  size: att.file_size,
                  isNew: false,
                  created_at: att.created_at
                })))
              } catch {
                console.log('No attachments found for page')
              }

              // Load section data for landing page settings
              try {
                const section = await sectionsApi.getSectionByPageId(pageResult.id)
                if (section) {
                  setSectionData(section)
                  setFormData(prev => ({
                    ...prev,
                    sectionType: section.section_type,
                    showInLandingPage: section.show_in_landing_page,
                    landingPageOrder: section.landing_page_order,
                    landingPageWidth: section.landing_page_width || 'full'
                  }))
                }
              } catch {
                console.log('No section found for page')
              }
            }
          }
        } catch {
          console.log('Page not found, will create new')
        } finally {
          setLoadingPage(false)
        }
      }
    }
    loadPageData()
  }, [menu])

  const generateSlug = useCallback((title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }, [])

  const handleTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value
    const slug = generateSlug(title)
    setFormData(prev => ({
      ...prev,
      title,
      slug: menu ? prev.slug : slug,
      href: menu ? prev.href : `/${slug}`
    }))
  }, [menu, generateSlug])

  const handleCoverImageChange = useCallback((file: File) => {
    setCoverImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setCoverImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }, [])

  const handleCoverImageRemove = useCallback(() => {
    setCoverImageFile(null)
    setCoverImagePreview(null)
  }, [])

  const handleAttachmentsChange = useCallback((newAttachments: FileAttachment[]) => {
    setAttachments(prevAttachments => {
      const currentIds = new Set(newAttachments.map(a => a.id))
      const removedExisting = prevAttachments.filter(a => !a.isNew && !currentIds.has(a.id))
      if (removedExisting.length > 0) {
        setDeletedAttachmentIds(prev => [...prev, ...removedExisting.map(a => a.id)])
      }
      return newAttachments
    })
  }, [])

  return {
    formData,
    setFormData,
    pageData,
    sectionData,
    coverImageFile,
    coverImagePreview,
    attachments,
    deletedAttachmentIds,
    loadingPage,
    saving,
    setSaving,
    handleTitleChange,
    handleCoverImageChange,
    handleCoverImageRemove,
    handleAttachmentsChange,
  }
}
